// The Shift tab shows ONE line for what delivery riders actually put in the drawer (cash collected minus their fee share):
//   node --no-warnings src/ledger.riderCashLine.test.mjs
import assert from "node:assert/strict";
process.env.TZ = "Africa/Cairo";
const L = await import("./ledger.js");
const t0 = "2026-11-29T10:00:00.000Z", t1 = "2026-11-29T14:00:00.000Z";
const rider = { id: "R", name: "Bal7a", role: "delivery" };
const mk = (id, total, extra) => ({ id, ticketNo: id, timestamp: t0, servedBy: { id: "A", name: "A" }, status: "completed", paid: true, paidAt: t0, total, subtotal: total, paymentMethod: "cash", items: [], ...extra });
const rs = [
  mk("1", 200, { tableId: "delivery", assignedTo: rider, deliverySettled: true, deliverySettledAt: t1, riderFeeShare: 30 }),
  mk("2", 100, { tableId: "delivery", assignedTo: rider, deliverySettled: true, deliverySettledAt: t1, riderFeeShare: 20 }),
  mk("3", 80, {}), // an ordinary cash sale
  mk("4", 500, { tableId: "delivery", assignedTo: rider }), // still with the rider: not in the drawer
];
const f = L.cashFlows(rs, [], () => true);
let n = 0; const ok = (m, fn) => { fn(); n++; console.log("ok:", m); };
ok("riderCash is only the cash riders handed in", () => assert.equal(f.riderCash, 300));
ok("cash sales plus rider cash equals all cash in", () => { assert.equal(f.cashIn - f.appCash - f.riderCash, 80); assert.equal(f.cashIn, 380); });
ok("the single line = handed in minus their share", () => assert.equal(f.riderCash - f.riderPay, 250));
ok("expected drawer is unchanged by showing it as one line", () => assert.equal(f.cashIn - f.riderPay, (f.cashIn - f.appCash - f.riderCash) + (f.riderCash - f.riderPay)));
console.log(n + " checks passed");
