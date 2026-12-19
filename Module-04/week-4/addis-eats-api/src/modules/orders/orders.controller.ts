import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiHeader,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthenticatedUser, Role } from '../../common/interfaces/auth.types';
import { AssignCourierDto } from './dto/assign-courier.dto';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { OrdersService } from './orders.service';

@ApiTags('orders')
@ApiBearerAuth()
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @Roles(Role.CUSTOMER, Role.ADMIN)
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    description: 'Unique client-generated key to prevent duplicate order creation on retries',
  })
  @ApiOperation({ summary: 'Place a new order (idempotent via Idempotency-Key header)' })
  @ApiCreatedResponse({ description: 'Order created or returned from idempotency cache' })
  @ApiConflictResponse({ description: 'Restaurant is closed or menu item is unavailable' })
  create(
    @Body() dto: CreateOrderDto,
    @Headers('idempotency-key') idempotencyKey = '',
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ordersService.create(dto, idempotencyKey, user);
  }

  @Get()
  @ApiOperation({ summary: 'List orders scoped to the authenticated user role' })
  findMyOrders(@CurrentUser() user: AuthenticatedUser) {
    return this.ordersService.findMyOrders(user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get order details (customer, vendor owner, assigned courier, or admin)' })
  @ApiForbiddenResponse({ description: 'Caller cannot view this order' })
  @ApiNotFoundResponse({ description: 'Order not found' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ordersService.findById(id, user);
  }

  @Patch(':id/courier')
  @Roles(Role.VENDOR, Role.ADMIN)
  @ApiOperation({ summary: 'Assign a courier to an active order' })
  assignCourier(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AssignCourierDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ordersService.assignCourier(id, dto.courierId, user);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Advance order status through the strict state machine' })
  @ApiConflictResponse({ description: 'Invalid state transition or missing courier' })
  @ApiForbiddenResponse({ description: 'Caller role or ownership does not allow this transition' })
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateOrderStatusDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ordersService.updateStatus(id, dto.status, user);
  }
}