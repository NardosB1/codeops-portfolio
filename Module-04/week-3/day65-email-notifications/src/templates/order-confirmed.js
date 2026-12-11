const { formatEtb } = require('../utils');
const { wrapHtml, safe } = require('./layout');

function renderOrderConfirmed(order, appUrl) {
  const lineHtml = order.lines.map(line => `<tr><td style="padding:8px 0">${line.quantity} × ${safe(line.name)}</td><td align="right" style="padding:8px 0">${formatEtb(line.priceSantim * line.quantity)}</td></tr>`).join('');
  const url = `${appUrl}/orders/${encodeURIComponent(order.id)}`;
  const html = wrapHtml(`
    <h1 style="font-size:24px">Your order is confirmed</h1>
    <p>Selam ${safe(order.owner.name)},</p>
    <p>${safe(order.restaurantName)} has your order and is preparing it now.</p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">${lineHtml}<tr><td style="padding-top:12px"><strong>Total</strong></td><td align="right" style="padding-top:12px"><strong>${formatEtb(order.totalSantim)}</strong></td></tr></table>
    <p>Delivering to ${safe(order.deliveryArea)}. Order #${safe(order.id)}.</p>
    <p><a href="${safe(url)}" style="display:inline-block;background:#087e8b;color:#ffffff;padding:12px 18px;text-decoration:none">Track this order</a></p>
  `);
  const textLines = order.lines.map(line => `${line.quantity} x ${line.name}    ${formatEtb(line.priceSantim * line.quantity)}`).join('\n');
  const text = [
    'Your order is confirmed', '', `Selam ${order.owner.name},`,
    `${order.restaurantName} has your order and is preparing it now.`, '',
    textLines, '', `Total: ${formatEtb(order.totalSantim)}`,
    `Delivering to ${order.deliveryArea}. Order #${order.id}.`, '',
    `Track this order: ${url}`
  ].join('\n');
  return {
    to: order.owner.email,
    subject: `${order.restaurantName} order confirmed — ${formatEtb(order.totalSantim)}`,
    html, text
  };
}
module.exports = { renderOrderConfirmed };
