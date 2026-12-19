import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { AuthenticatedUser, Role } from "../../common/interfaces/auth.types";
import { RestaurantsService } from "../restaurants/restaurants.service";
import { UsersService } from "../users/users.service";
import { CreateOrderDto } from "./dto/create-order.dto";
import {
  OrderEntity,
  OrderItemEntity,
  OrderStatus,
} from "./entities/order.entity";
import { isValidTransition, STATUS_ALLOWED_ROLES } from "./order-state-machine";
import {
  ORDER_REPOSITORY,
  OrderRepository,
} from "./repositories/order.repository.interface";
import { JobType } from "../jobs/entities/job-record.entity";
import { JobsService } from "../jobs/jobs.service";
import { OrdersGateway } from "../realtime/orders.gateway";

@Injectable()
export class OrdersService {
  constructor(
    @Inject(ORDER_REPOSITORY) private readonly orderRepo: OrderRepository,
    private readonly restaurantsService: RestaurantsService,
    private readonly usersService: UsersService,
    private readonly ordersGateway: OrdersGateway,
    private readonly jobsService: JobsService,
  ) {}

  async create(
    dto: CreateOrderDto,
    idempotencyKey: string,
    actor: AuthenticatedUser,
  ): Promise<OrderEntity> {
    const cleanKey = idempotencyKey.trim();
    if (!cleanKey) {
      throw new BadRequestException("Idempotency-Key header is required");
    }

    // 1. Idempotency check scoped to the caller
    const existing = await this.orderRepo.findByIdempotencyKey(
      actor.sub,
      cleanKey,
    );
    if (existing) {
      return existing;
    }

    // 2. Verify restaurant exists and is currently open
    const restaurant = await this.restaurantsService.findById(dto.restaurantId);
    if (!restaurant.isOpen) {
      throw new ConflictException("Restaurant is currently closed");
    }

    // 3. Resolve menu items & compute total server-side (never trust client totals)
    const resolvedItems: OrderItemEntity[] = [];
    let totalCents = 0;

    for (const reqItem of dto.items) {
      const menuItem = await this.restaurantsService.findMenuItemById(
        reqItem.menuItemId,
      );
      if (!menuItem || menuItem.restaurantId !== dto.restaurantId) {
        throw new NotFoundException(
          `Menu item ${reqItem.menuItemId} not found in this restaurant`,
        );
      }
      if (!menuItem.isAvailable) {
        throw new ConflictException(
          `Menu item "${menuItem.name}" is currently unavailable`,
        );
      }

      resolvedItems.push({
        menuItemId: menuItem.id,
        name: menuItem.name,
        quantity: reqItem.quantity,
        unitPriceCents: menuItem.priceCents,
      });
      totalCents += menuItem.priceCents * reqItem.quantity;
    }

    const now = new Date();
    const order: OrderEntity = {
      id: randomUUID(),
      customerId: actor.sub,
      restaurantId: dto.restaurantId,
      courierId: null,
      status: OrderStatus.PENDING,
      items: resolvedItems,
      totalCents,
      deliveryAddress: dto.deliveryAddress.trim(),
      idempotencyKey: cleanKey,
      createdAt: now,
      updatedAt: now,
    };

    const saved = await this.orderRepo.save(order);
    this.jobsService.enqueue(
      JobType.ORDER_NOTIFICATION,
      actor.sub,
      async () => ({
        orderId: saved.id,
        message: "Order confirmation queued for delivery",
      }),
    );
    return saved;
  }

  async findById(id: string, actor: AuthenticatedUser): Promise<OrderEntity> {
    const order = await this.orderRepo.findById(id);
    if (!order) {
      throw new NotFoundException(`Order ${id} not found`);
    }

    await this.assertCanViewOrder(order, actor);
    return order;
  }

  async findMyOrders(actor: AuthenticatedUser): Promise<OrderEntity[]> {
    if (actor.roles.includes(Role.ADMIN)) {
      return this.orderRepo.findAll();
    }
    if (actor.roles.includes(Role.COURIER)) {
      return this.orderRepo.findByCourierId(actor.sub);
    }
    if (actor.roles.includes(Role.VENDOR)) {
      const page = await this.restaurantsService.findAll({
        sort: "name",
        limit: 50,
        offset: 0,
      });
      const ownedIds = page.items
        .filter((r) => r.ownerId === actor.sub)
        .map((r) => r.id);
      return this.orderRepo.findByRestaurantIds(ownedIds);
    }
    return this.orderRepo.findByCustomerId(actor.sub);
  }

  async assignCourier(
    orderId: string,
    courierId: string,
    actor: AuthenticatedUser,
  ): Promise<OrderEntity> {
    const order = await this.orderRepo.findById(orderId);
    if (!order) {
      throw new NotFoundException(`Order ${orderId} not found`);
    }

    const restaurant = await this.restaurantsService.findById(
      order.restaurantId,
    );
    const isAdmin = actor.roles.includes(Role.ADMIN);
    if (!isAdmin && restaurant.ownerId !== actor.sub) {
      throw new ForbiddenException(
        "Only the restaurant owner or admin can assign a courier",
      );
    }

    if (
      order.status === OrderStatus.DELIVERED ||
      order.status === OrderStatus.CANCELLED
    ) {
      throw new ConflictException(
        `Cannot assign a courier to a ${order.status} order`,
      );
    }

    const courier = await this.usersService.findById(courierId);
    if (!courier || !courier.roles.includes(Role.COURIER)) {
      throw new BadRequestException("Target user is not a valid courier");
    }

    order.courierId = courierId;
    order.updatedAt = new Date();
    const saved = await this.orderRepo.save(order);
    this.ordersGateway.emitCourierAssigned(saved);
    return saved;
  }

  async updateStatus(
    orderId: string,
    nextStatus: OrderStatus,
    actor: AuthenticatedUser,
  ): Promise<OrderEntity> {
    const order = await this.orderRepo.findById(orderId);
    if (!order) {
      throw new NotFoundException(`Order ${orderId} not found`);
    }

    // 1. Validate state machine transition first -> 409 Conflict
    if (!isValidTransition(order.status, nextStatus)) {
      throw new ConflictException(
        `Invalid order transition from ${order.status} to ${nextStatus}`,
      );
    }

    // 2. Verify role authorization for target state -> 403 Forbidden
    const allowedRoles = STATUS_ALLOWED_ROLES[nextStatus];
    const hasAllowedRole = actor.roles.some((r) => allowedRoles.includes(r));
    if (!hasAllowedRole) {
      throw new ForbiddenException(
        `Role not permitted to transition order to ${nextStatus}`,
      );
    }

    // 3. Enforce resource ownership (customer / vendor owner / assigned courier)
    await this.assertCanTransitionOrder(order, nextStatus, actor);

    if (
      (nextStatus === OrderStatus.PICKED_UP ||
        nextStatus === OrderStatus.DELIVERED) &&
      !order.courierId
    ) {
      throw new ConflictException(
        "Order must have an assigned courier before pickup",
      );
    }

    order.status = nextStatus;
    order.updatedAt = new Date();
    const saved = await this.orderRepo.save(order);
    this.ordersGateway.emitOrderStatusChanged(saved);
    if (saved.status === OrderStatus.DELIVERED) {
      this.jobsService.enqueue(
        JobType.RECEIPT_GEN,
        saved.customerId,
        async () => ({
          orderId: saved.id,
          totalCents: saved.totalCents,
          issuedAt: new Date().toISOString(),
        }),
      );
    }
    return saved;
  }

  private async assertCanViewOrder(
    order: OrderEntity,
    actor: AuthenticatedUser,
  ): Promise<void> {
    if (actor.roles.includes(Role.ADMIN)) return;
    if (order.customerId === actor.sub) return;
    if (order.courierId === actor.sub) return;

    const restaurant = await this.restaurantsService.findById(
      order.restaurantId,
    );
    if (restaurant.ownerId === actor.sub) return;

    throw new ForbiddenException("You do not have access to this order");
  }

  private async assertCanTransitionOrder(
    order: OrderEntity,
    nextStatus: OrderStatus,
    actor: AuthenticatedUser,
  ): Promise<void> {
    if (actor.roles.includes(Role.ADMIN)) return;

    if (
      nextStatus === OrderStatus.ACCEPTED ||
      nextStatus === OrderStatus.PREPARING ||
      nextStatus === OrderStatus.READY_FOR_PICKUP
    ) {
      const restaurant = await this.restaurantsService.findById(
        order.restaurantId,
      );
      if (restaurant.ownerId !== actor.sub) {
        throw new ForbiddenException(
          "You do not own the restaurant for this order",
        );
      }
      return;
    }

    if (
      nextStatus === OrderStatus.PICKED_UP ||
      nextStatus === OrderStatus.DELIVERED
    ) {
      if (order.courierId !== actor.sub) {
        throw new ForbiddenException(
          "You are not the assigned courier for this order",
        );
      }
      return;
    }

    if (nextStatus === OrderStatus.CANCELLED) {
      const isCustomer = order.customerId === actor.sub;
      const restaurant = await this.restaurantsService.findById(
        order.restaurantId,
      );
      const isVendorOwner = restaurant.ownerId === actor.sub;
      if (!isCustomer && !isVendorOwner) {
        throw new ForbiddenException("You cannot cancel this order");
      }
    }
  }
}
