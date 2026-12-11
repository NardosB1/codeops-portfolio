# Day 65 — Email & Notifications (Node.js)

A dependency-free Node.js implementation of the CodeOps Day 65 mini-project. It demonstrates an interface-style mailer abstraction, safe local previews, HTML + plain-text transactional email, notification composition outside the HTTP controller, failure isolation, idempotency, and a second status-change notification.

## Requirements
- Node.js 18 or newer
- No npm packages required

## Run
```bash
npm start
```
The API starts at `http://localhost:3000`.

## Try it
Create an order:
```bash
curl -X POST http://localhost:3000/orders \
  -H "Content-Type: application/json" \
  -d '{"owner":{"name":"Bard","email":"bard@example.com"},"restaurantName":"Yod Abyssinia","deliveryArea":"Bole","lines":[{"name":"Doro Wat","quantity":2,"priceSantim":12000},{"name":"Injera","quantity":1,"priceSantim":3000}]}'
```
The response is `201`. Copy the returned order ID. An HTML preview is written under `tmp/mail/`; open it in a browser.

Change status (replace `ORDER_ID`):
```bash
curl -X PATCH http://localhost:3000/orders/ORDER_ID/status \
  -H "Content-Type: application/json" \
  -d '{"status":"ON_THE_WAY"}'
```

Check an order:
```bash
curl http://localhost:3000/orders/ORDER_ID
```

## Prove the outage behavior
Stop the server, then start it in broken-mailer mode:
```bash
# macOS/Linux
MAILER_MODE=broken npm start

# Windows PowerShell
$env:MAILER_MODE="broken"; npm start
```
POST the same order JSON again. The API still returns `201`; the notification error appears in the server log. The mail provider is not part of the order request's success condition.

## Run tests
```bash
npm test
```

## Important design notes
- The project is a standalone Node.js HTTP server, not a NestJS application, because no capstone repository or starter code was attached. The architecture follows the assignment's Nest-style service boundaries and can be ported into Nest providers/controllers.
- The course's TypeScript `MailerService` interface is represented by a documented JavaScript contract: implementations expose one `send()` method.
- `ConsoleMailerService` masks the address in logs and writes HTML to `./tmp/mail`. The plain-text alternative is still included in the message contract.
- `NotificationsService` builds content. `OrderService` invokes it after saving the order. The HTTP route never mentions email.
- The recipient is `order.owner.email`; a top-level request `email` field is ignored.
- `formatEtb()` accepts integer santim to avoid floating-point money errors.
- HTML user data is escaped. The message contains one link to the application.
- `order-confirmed:<id>` sends once per order. `order-status:<id>:<status>` sends once per status transition.
- The in-memory idempotency store is suitable for this learning exercise only. A production system needs durable storage and a queue/outbox; process restarts currently clear the sent-key set.
- A send failure is caught and logged, but this teaching version does not retry. The course identifies a queue (Day 68) as the production direction.
- `tmp/` is gitignored.
