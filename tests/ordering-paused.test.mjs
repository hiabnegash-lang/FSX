import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import { loadModule } from "./helpers/load-module.mjs";

// Online ordering is paused unless ONLINE_ORDERING is exactly "on". While paused, the server refuses orders
// before reading the cart, saving an order or opening a Stripe session.
const require = createRequire(import.meta.url);
const next = require("next/server");
const errors = loadModule(new URL("../lib/errors.ts", import.meta.url), { "next/server": next });

function ordering(value) {
  return loadModule(new URL("../lib/ordering.ts", import.meta.url), {}, {
    process: { env: value === undefined ? {} : { ONLINE_ORDERING: value } },
  });
}

function route(value) {
  const calls = [];
  const order = { id: "order-1", orderNumber: "0042", customerEmail: "a@example.invalid", taxRateBps: 825, taxCents: 0, totalCents: 1000, lines: [] };
  const { POST } = loadModule(new URL("../app/api/orders/route.ts", import.meta.url), {
    "next/server": next, "@/lib/errors": errors, "@/lib/ordering": ordering(value),
    "@/lib/account-orders": { linkOrderToSignedInCustomer: async () => {} },
    "@/lib/data": { store: { setStripeSession: async () => { calls.push("attach-session"); }, expireOrder: async () => {} } },
    "@/lib/orders": { createPendingOrder: async () => { calls.push("create-order"); return { order, earliestPickup: new Date("2026-12-16T18:00:00Z") }; } },
    "@/lib/stripe": {
      getStripe: () => ({ checkout: { sessions: { create: async () => { calls.push("create-session"); return { id: "cs", url: "https://checkout.stripe.com/x" }; } } } }),
      siteTag: () => "test", stripeConfigured: () => true,
    },
    "@/lib/validation": { createOrderSchema: {}, parseBody: async () => { calls.push("parse"); return {}; } },
  });
  return { calls, post: () => POST({ headers: new Headers() }) };
}

test("ordering is paused unless the setting is exactly on", () => {
  for (const value of [undefined, "", "off", "true", "1", "ON", "yes"]) assert.equal(ordering(value).orderingPaused(), true, `value ${value}`);
  for (const value of ["on", " on "]) assert.equal(ordering(value).orderingPaused(), false, `value ${value}`);
});

test("while paused an order is refused before anything is read, saved or sent to Stripe", async () => {
  const { calls, post } = route(undefined);
  const response = await post();
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.error.code, "ordering_paused");
  assert.match(body.error.message, /paused/);
  assert.deepEqual(calls, []);
});

test("with ordering on, checkout works as before", async () => {
  const { calls, post } = route("on");
  assert.equal((await post()).status, 201);
  assert.deepEqual(calls, ["parse", "create-order", "create-session", "attach-session"]);
});
