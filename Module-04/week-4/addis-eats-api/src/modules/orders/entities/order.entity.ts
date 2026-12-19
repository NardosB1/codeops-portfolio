export enum OrderStatus {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
  PREPARING = 'PREPARING',
  READY_FOR_PICKUP = 'READY_FOR_PICKUP',
  PICKED_UP = 'PICKED_UP',
  DELIVERED = 'DELIVERED',
  CANCELLED = 'CANCELLED',
}

export interface OrderItemEntity {
  menuItemId: string;
  name: string;
  quantity: number;
  unitPriceCents: number; // Snapshot at order time (santim)
}

export interface OrderEntity {
  id: string;
  customerId: string;
  restaurantId: string;
  courierId: string | null;
  status: OrderStatus;
  items: OrderItemEntity[];
  totalCents: number; // Server-computed integer santim
  deliveryAddress: string;
  idempotencyKey: string;
  createdAt: Date;
  updatedAt: Date;
}