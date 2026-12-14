// Run: node lib/packageModules.test.mjs
import assert from "node:assert/strict";
import { FEATURE_KEYS, SEED_DEFAULTS, normalizeMatrix, terminalFlags } from "./packageModules.js";

const all = (v) => Object.fromEntries(FEATURE_KEYS.map((f) => [f.key, v]));
const seedFlags = (pkg) => Object.fromEntries(FEATURE_KEYS.map((f) => [f.key, SEED_DEFAULTS[pkg].includes(f.key)]));

// every legacy name the terminal asks about (src/pos.jsx hasFeature calls) must always be answered
const LEGACY = ["menu", "menuScan", "stock", "discounts", "splitBill", "tables", "tableQrOrdering", "onlineOrderingLink", "deliveryZones", "receipts", "whatsappUpdates", "expenses", "dashboard", "customers", "shift", "staff", "teamTracking", "tabAccessControl", "vatService", "googleMapsDirections", "helpChat", "callCenter", "priceLists", "stockImport", "closeDay", "teamPerformance", "deliveryAgents"];

// Premium: everything on, nothing the normaliser removes.
const premium = normalizeMatrix(seedFlags("premium"));
assert.deepEqual(premium, all(true), "premium keeps every module");
const pf = terminalFlags(premium);
for (const k of LEGACY) assert.equal(pf[k], true, `premium terminal flag ${k}`);

// Basic: no module, but everything the terminal cannot work without stays on.
const basic = terminalFlags(normalizeMatrix(seedFlags("basic")));
for (const k of ["menu", "receipts", "staff", "shift", "discounts", "vatService"]) assert.equal(basic[k], true, `basic always has ${k}`);
for (const k of ["menuScan", "stockImport", "helpChat", "stock", "tables", "splitBill", "tableQrOrdering", "deliveryZones", "googleMapsDirections", "onlineOrderingLink", "whatsappUpdates", "customers", "dashboard", "expenses", "closeDay", "tabAccessControl", "teamTracking", "teamPerformance", "priceLists", "callCenter"]) assert.equal(basic[k], false, `basic has no ${k}`);

// Standard: the working-restaurant modules, none of the owner's-control ones.
const std = terminalFlags(normalizeMatrix(seedFlags("standard")));
for (const k of ["stock", "tables", "splitBill", "deliveryZones", "onlineOrderingLink", "customers", "teamTracking", "menuScan", "stockImport", "helpChat"]) assert.equal(std[k], true, `standard has ${k}`);
for (const k of ["dashboard", "expenses", "closeDay", "tabAccessControl", "teamPerformance", "priceLists", "callCenter", "tableQrOrdering"]) assert.equal(std[k], false, `standard has no ${k}`);

// Dependencies switch dependents off.
let m = normalizeMatrix({ ...all(false), callCenterLink: true, delivery: true });
assert.equal(m.callCenterLink, false, "call center needs delivery AND online ordering");
m = normalizeMatrix({ ...all(false), callCenterLink: true, delivery: true, onlineOrdering: true });
assert.equal(m.callCenterLink, true);
m = normalizeMatrix({ ...all(false), tableQr: true });
assert.equal(m.tableQr, false, "table QR needs dine-in");
m = normalizeMatrix({ ...all(false), teamPerformance: true });
assert.equal(m.teamPerformance, false, "team performance needs tables or delivery");
m = normalizeMatrix({ ...all(false), teamPerformance: true, delivery: true });
assert.equal(m.teamPerformance, false, "delivery orders alone are not enough for team performance");
m = normalizeMatrix({ ...all(false), teamPerformance: true, delivery: true, deliveryAgents: true });
assert.equal(m.teamPerformance, true);
m = normalizeMatrix({ ...all(false), deliveryAgents: true });
assert.equal(m.deliveryAgents, false, "delivery agents need delivery orders");

// Excel import needs Stock & recipes; the AI scan and help assistant stand alone.
m = normalizeMatrix({ ...all(false), stockImport: true });
assert.equal(m.stockImport, false, "stock import needs stock & recipes");
m = normalizeMatrix({ ...all(false), menuScan: true, helpChat: true });
assert.equal(m.menuScan && m.helpChat, true);

// Delivery orders without agents: orders and zones work, no roster / assigning / rider settling.
const dOnly = terminalFlags(normalizeMatrix({ ...all(false), delivery: true }));
assert.equal(dOnly.deliveryZones, true);
assert.equal(dOnly.googleMapsDirections, true);
assert.equal(dOnly.teamTracking, false);
const dAgents = terminalFlags(normalizeMatrix({ ...all(false), delivery: true, deliveryAgents: true }));
assert.equal(dAgents.teamTracking, true);
assert.equal(dAgents.deliveryAgents, true);

// Roster / rider settling follow tables or delivery; table QR needs both dine-in and its own switch.
assert.equal(terminalFlags(normalizeMatrix({ ...all(false), dineIn: true })).teamTracking, true);
assert.equal(terminalFlags(normalizeMatrix({ ...all(false), dineIn: true })).tableQrOrdering, false);
assert.equal(terminalFlags(normalizeMatrix({ ...all(false), dineIn: true, tableQr: true })).tableQrOrdering, true);

console.log("package modules: all checks passed");
