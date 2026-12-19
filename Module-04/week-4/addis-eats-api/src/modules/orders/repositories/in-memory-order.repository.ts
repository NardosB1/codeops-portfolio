import { Injectable } from '@nestjs/common';
import { OrderEntity } from '../entities/order.entity';
import { OrderRepository } from './order.repository.interface';

@Injectable()
export class InMemoryOrderRepository implements OrderRepository {
  private readonly orders = new Map<string, OrderEntity>();

  async save(order: OrderEntity): Promise<OrderEntity> {
    this.orders.set(order.id, order);
    return order;
  }

  async findById(id: string): Promise<OrderEntity | null> {
    return this.orders.get(id) ?? null;
  }

  async findByIdempotencyKey(
    customerId: string,
    idempotencyKey: string,
  ): Promise<OrderEntity | null> {
    for (const order of this.orders.values()) {
      if (
        order.customerId === customerId &&
        order.idempotencyKey === idempotencyKey
      ) {
        return order;
      }
    }
    return null;
  }

  async findByCustomerId(customerId: string): Promise<OrderEntity[]> {
    return Array.from(this.orders.values()).filter(
      (o) => o.customerId === customerId,
    );
  }

  async findByRestaurantIds(restaurantIds: string[]): Promise<OrderEntity[]> {
    const idSet = new Set(restaurantIds);
    return Array.from(this.orders.values()).filter((o) =>
      idSet.has(o.restaurantId),
    );
  }

  async findByCourierId(courierId: string): Promise<OrderEntity[]> {
    return Array.from(this.orders.values()).filter(
      (o) => o.courierId === courierId,
    );
  }

  async findAll(): Promise<OrderEntity[]> {
    return Array.from(this.orders.values());
  }
}