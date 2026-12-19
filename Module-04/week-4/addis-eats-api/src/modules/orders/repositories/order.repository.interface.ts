import { OrderEntity } from '../entities/order.entity';

export const ORDER_REPOSITORY = 'ORDER_REPOSITORY';

export interface OrderRepository {
  save(order: OrderEntity): Promise<OrderEntity>;
  findById(id: string): Promise<OrderEntity | null>;
  findByIdempotencyKey(
    customerId: string,
    idempotencyKey: string,
  ): Promise<OrderEntity | null>;
  findByCustomerId(customerId: string): Promise<OrderEntity[]>;
  findByRestaurantIds(restaurantIds: string[]): Promise<OrderEntity[]>;
  findByCourierId(courierId: string): Promise<OrderEntity[]>;
  findAll(): Promise<OrderEntity[]>;
}