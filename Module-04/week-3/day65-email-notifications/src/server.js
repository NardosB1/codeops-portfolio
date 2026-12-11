const http = require('node:http');
const { port, appUrl, mailerMode } = require('./config');
const { ConsoleMailerService, BrokenMailerService } = require('./mail/mailer');
const { NotificationsService } = require('./notifications/notifications-service');
const { OrderService } = require('./orders/order-service');

const mailer = mailerMode === 'broken' ? new BrokenMailerService() : new ConsoleMailerService();
const notifications = new NotificationsService({ mailer, appUrl });
const orders = new OrderService({ notifications });

function sendJson(response, statusCode, data) {
  response.writeHead(statusCode, { 'content-type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(data, null, 2));
}
async function readJson(request) {
  let body = '';
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 1_000_000) throw new Error('Request body too large.');
  }
  return body ? JSON.parse(body) : {};
}

const server = http.createServer(async (request, response) => {
  try {
    if (request.method === 'GET' && request.url === '/health') {
      return sendJson(response, 200, { status: 'ok', mailerMode });
    }
    if (request.method === 'POST' && request.url === '/orders') {
      const body = await readJson(request);
      const order = orders.createOrder(body);
      return sendJson(response, 201, { message: 'Order created', order });
    }
    const statusMatch = request.method === 'PATCH' && request.url.match(/^\/orders\/([^/]+)\/status$/);
    if (statusMatch) {
      const body = await readJson(request);
      const order = orders.changeStatus(decodeURIComponent(statusMatch[1]), body.status);
      return order
        ? sendJson(response, 200, { message: 'Order status updated', order })
        : sendJson(response, 404, { error: 'Order not found' });
    }
    const orderMatch = request.method === 'GET' && request.url.match(/^\/orders\/([^/]+)$/);
    if (orderMatch) {
      const order = orders.getOrder(decodeURIComponent(orderMatch[1]));
      return order ? sendJson(response, 200, { order }) : sendJson(response, 404, { error: 'Order not found' });
    }
    return sendJson(response, 404, { error: 'Route not found' });
  } catch (error) {
    const clientError = error instanceof SyntaxError || error instanceof TypeError || error.message === 'Request body too large.';
    return sendJson(response, clientError ? 400 : 500, { error: error.message });
  }
});

server.listen(port, () => {
  console.log(`Day 65 API listening at http://localhost:${port} (mailer=${mailerMode})`);
  console.log('POST /orders | PATCH /orders/:id/status | GET /orders/:id | GET /health');
});
