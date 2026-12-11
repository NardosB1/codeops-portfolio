const { randomUUID } = require('node:crypto');

class OrderService {
  constructor({ notifications }) {
    this.notifications = notifications;
    this.orders = new Map();
  }

  createOrder(input) {
    validateOrderInput(input);
    const order = {
      id: randomUUID().slice(0, 8),
      owner: { ...input.owner }, // Recipient comes from the persisted order owner, not request-level dto.email.
      restaurantName: input.restaurantName,
      lines: input.lines.map(line => ({ ...line })),
      deliveryArea: input.deliveryArea,
      totalSantim: input.lines.reduce((sum, line) => sum + line.priceSantim * line.quantity, 0),
      status: 'PLACED',
      createdAt: new Date().toISOString()
    };
    this.orders.set(order.id, order);
    this.notifications.orderPlaced(order); // no await: email is not a dependency of order creation.
    return order;
  }

  changeStatus(orderId, nextStatus) {
    const order = this.orders.get(orderId);
    if (!order) return null;
    const status = String(nextStatus || '').trim().toUpperCase();
    if (!['PREPARING', 'ON_THE_WAY', 'DELIVERED', 'CANCELLED'].includes(status)) {
      throw new TypeError('Status must be PREPARING, ON_THE_WAY, DELIVERED, or CANCELLED.');
    }
    if (order.status === status) return order;
    order.status = status;
    this.notifications.orderStatusChanged(order, status);
    return order;
  }

  getOrder(orderId) { return this.orders.get(orderId) || null; }
}

function validateOrderInput(input) {
  if (!input || typeof input !== 'object') throw new TypeError('Order body must be an object.');
  const owner = input.owner;
  if (!owner || !owner.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(owner.email || '')) {
    throw new TypeError('A valid order owner name and email are required.');
  }
  if (!input.restaurantName || !input.deliveryArea) throw new TypeError('restaurantName and deliveryArea are required.');
  if (!Array.isArray(input.lines) || input.lines.length === 0) throw new TypeError('At least one order line is required.');
  for (const line of input.lines) {
    if (!line.name || !Number.isSafeInteger(line.quantity) || line.quantity < 1 ||
        !Number.isSafeInteger(line.priceSantim) || line.priceSantim < 0) {
      throw new TypeError('Each line needs a name, positive integer quantity, and non-negative integer priceSantim.');
    }
  }
}
module.exports = { OrderService };
