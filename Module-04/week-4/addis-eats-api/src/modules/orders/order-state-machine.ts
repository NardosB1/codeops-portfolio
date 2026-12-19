import { Role } from '../../common/interfaces/auth.types';
import { OrderStatus } from './entities/order.entity';

export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  [OrderStatus.PENDING]: [OrderStatus.ACCEPTED, OrderStatus.CANCELLED],
  [OrderStatus.ACCEPTED]: [OrderStatus.PREPARING, OrderStatus.CANCELLED],
  [OrderStatus.PREPARING]: [OrderStatus.READY_FOR_PICKUP, OrderStatus.CANCELLED],
  [OrderStatus.READY_FOR_PICKUP]: [OrderStatus.PICKED_UP],
  [OrderStatus.PICKED_UP]: [OrderStatus.DELIVERED],
  [OrderStatus.DELIVERED]: [],
  [OrderStatus.CANCELLED]: [],
};

export const STATUS_ALLOWED_ROLES: Record<OrderStatus, Role[]> = {
  [OrderStatus.PENDING]: [Role.CUSTOMER, Role.ADMIN],
  [OrderStatus.ACCEPTED]: [Role.VENDOR, Role.ADMIN],
  [OrderStatus.PREPARING]: [Role.VENDOR, Role.ADMIN],
  [OrderStatus.READY_FOR_PICKUP]: [Role.VENDOR, Role.ADMIN],
  [OrderStatus.PICKED_UP]: [Role.COURIER, Role.ADMIN],
  [OrderStatus.DELIVERED]: [Role.COURIER, Role.ADMIN],
  [OrderStatus.CANCELLED]: [Role.CUSTOMER, Role.VENDOR, Role.ADMIN],
};

export function isValidTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_TRANSITIONS[from].includes(to);
}