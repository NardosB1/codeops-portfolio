const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { ConsoleMailerService, BrokenMailerService } = require('../src/mail/mailer');
const { NotificationsService } = require('../src/notifications/notifications-service');
const { OrderService } = require('../src/orders/order-service');
const { renderOrderConfirmed } = require('../src/templates/order-confirmed');
const { formatEtb, maskEmail } = require('../src/utils');

function sampleOrder() {
  return { id:'A123', owner:{name:'Bard',email:'bard@example.com'}, restaurantName:'Yod Abyssinia',
    deliveryArea:'Bole', lines:[{name:'Doro Wat',quantity:2,priceSantim:12000},{name:'Injera',quantity:1,priceSantim:3000}],
    totalSantim:27000, status:'PLACED' };
}

test('formats ETB from integer santim', () => assert.match(formatEtb(24000), /240\.00/));
test('masks recipient addresses', () => assert.equal(maskEmail('bard@example.com'), 'bar***@example.com'));
test('HTML escapes user-controlled values and text includes the same facts', () => {
  const order = sampleOrder(); order.owner.name = '<Bard>'; order.restaurantName = 'A&B';
  const message = renderOrderConfirmed(order, 'http://localhost:3000');
  assert.match(message.html, /&lt;Bard&gt;/);
  assert.doesNotMatch(message.html, /<Bard>/);
  for (const fact of ['A&B', '27', 'Bole', 'A123', 'Track this order']) assert.ok(message.text.includes(fact));
  assert.equal((message.html.match(/href=/g) || []).length, 1);
});
test('console mailer writes HTML to its output folder', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'day65-'));
  const mailer = new ConsoleMailerService(dir);
  await mailer.send({to:'bard@example.com',subject:'Receipt',html:'<h1>Hi</h1>',text:'Hi'});
  const files = await fs.readdir(dir);
  assert.equal(files.length, 1);
  assert.equal(await fs.readFile(path.join(dir, files[0]), 'utf8'), '<h1>Hi</h1>');
  await fs.rm(dir, {recursive:true,force:true});
});
test('duplicate orderPlaced calls send once, including simultaneous calls', async () => {
  let count = 0;
  const mailer = { async send() { count++; await new Promise(r => setTimeout(r, 10)); } };
  const service = new NotificationsService({mailer,appUrl:'http://localhost:3000',logger:{error(){}}});
  const order = sampleOrder();
  service.orderPlaced(order); service.orderPlaced(order); await service.drain();
  service.orderPlaced(order); await service.drain();
  assert.equal(count, 1);
});
test('broken mailer is caught and does not reject notification call', async () => {
  const errors = [];
  const service = new NotificationsService({mailer:new BrokenMailerService(),appUrl:'http://localhost:3000',logger:{error:m=>errors.push(m)}});
  service.orderPlaced(sampleOrder());
  await service.drain();
  assert.equal(errors.length, 1);
  assert.match(errors[0], /confirmation failed/);
});
test('status key allows one send per transition, not per order', async () => {
  const keys = [];
  const service = new NotificationsService({mailer:{async send(m){keys.push(m.idempotencyKey);}},appUrl:'http://localhost:3000',logger:{error(){}}});
  const order = sampleOrder();
  service.orderStatusChanged(order,'PREPARING');
  service.orderStatusChanged(order,'PREPARING');
  service.orderStatusChanged(order,'ON_THE_WAY');
  await service.drain();
  assert.deepEqual(keys.sort(), ['order-status:A123:ON_THE_WAY','order-status:A123:PREPARING'].sort());
});
test('order recipient is taken from owner and order creation does not await mail', async () => {
  let recipient;
  const notifications = { orderPlaced(order){ recipient = order.owner.email; } };
  const service = new OrderService({notifications});
  const order = service.createOrder({owner:{name:'Bard',email:'owner@example.com'}, email:'attacker@example.com', restaurantName:'Cafe', deliveryArea:'Bole', lines:[{name:'Tea',quantity:1,priceSantim:1000}]});
  assert.equal(recipient, 'owner@example.com');
  assert.equal(order.totalSantim, 1000);
});
test('invalid line values are rejected', () => {
  const service = new OrderService({notifications:{orderPlaced(){}}});
  assert.throws(() => service.createOrder({owner:{name:'Bard',email:'b@example.com'},restaurantName:'Cafe',deliveryArea:'Bole',lines:[{name:'Tea',quantity:0,priceSantim:100}]}), /Each line/);
});
