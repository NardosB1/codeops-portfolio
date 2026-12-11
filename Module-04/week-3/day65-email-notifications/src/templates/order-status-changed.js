const { escapeHtml } = require('../utils');
const { wrapHtml } = require('./layout');

function renderOrderStatusChanged(order, newStatus, appUrl) {
  const url = `${appUrl}/orders/${encodeURIComponent(order.id)}`;
  const html = wrapHtml(`<h1>Order status updated</h1><p>Selam ${escapeHtml(order.owner.name)},</p><p>Your order from ${escapeHtml(order.restaurantName)} is now: <strong>${escapeHtml(newStatus)}</strong>.</p><p>Order #${escapeHtml(order.id)}.</p><p><a href="${escapeHtml(url)}">View your order</a></p>`);
  const text = [
    'Order status updated', '', `Selam ${order.owner.name},`,
    `Your order from ${order.restaurantName} is now: ${newStatus}.`,
    `Order #${order.id}.`, '', `View your order: ${url}`
  ].join('\n');
  return {
    to: order.owner.email,
    subject: `${order.restaurantName}: order ${order.id} is ${newStatus}`,
    html, text
  };
}
module.exports = { renderOrderStatusChanged };
