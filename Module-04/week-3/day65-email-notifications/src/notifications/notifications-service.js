const { renderOrderConfirmed } = require('../templates/order-confirmed');
const { renderOrderStatusChanged } = require('../templates/order-status-changed');

class NotificationsService {
  constructor({ mailer, appUrl, logger = console }) {
    this.mailer = mailer;
    this.appUrl = appUrl;
    this.logger = logger;
    this.sentKeys = new Set();
    this.inFlight = new Map();
  }

  orderPlaced(order) {
    const key = `order-confirmed:${order.id}`;
    const message = { ...renderOrderConfirmed(order, this.appUrl), idempotencyKey: key };
    this.#sendOnce(key, message, `confirmation failed for order ${order.id}`);
  }

  orderStatusChanged(order, newStatus) {
    const normalizedStatus = String(newStatus).trim().toUpperCase();
    if (!normalizedStatus) throw new TypeError('newStatus is required.');
    // One message per distinct transition, e.g. PLACED -> PREPARING -> ON_THE_WAY.
    const key = `order-status:${order.id}:${normalizedStatus}`;
    const message = { ...renderOrderStatusChanged(order, normalizedStatus, this.appUrl), idempotencyKey: key };
    this.#sendOnce(key, message, `status notification failed for order ${order.id}`);
  }

  #sendOnce(key, message, errorContext) {
    if (this.sentKeys.has(key) || this.inFlight.has(key)) return;
    const task = Promise.resolve()
      .then(() => this.mailer.send(message))
      .then(() => { this.sentKeys.add(key); })
      .catch(error => {
        this.logger.error(`[notifications] ${errorContext}: ${error.message}`);
      })
      .finally(() => { this.inFlight.delete(key); });
    this.inFlight.set(key, task);
    // Deliberately not returned/awaited by the HTTP request path.
  }

  // Test/demo helper: lets automated checks wait for fire-and-forget sends.
  async drain() { await Promise.all([...this.inFlight.values()]); }
}
module.exports = { NotificationsService };
