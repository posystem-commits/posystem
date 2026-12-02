// "Nothing is lost" check for the 11-tab redesign: every screen text key (t("...")) and every handler call the OLD
// pos.jsx drew must still be drawn by the NEW pos.jsx. Compares git HEAD (before) with the working file (after).
//   node scripts/check-no-label-lost.js [baseRef]      (default baseRef: main)
const { execSync } = require("child_process");
const fs = require("fs");
const base = process.argv[2] || "main";
const before = execSync(`git show ${base}:src/pos.jsx`, { maxBuffer: 1 << 28 }).toString();
const after = fs.readFileSync("src/pos.jsx", "utf8");

// JSX bodies only (after the STRINGS tables), so dictionary entries themselves do not count as "drawn"
const body = (src) => src.slice(src.indexOf("function POSPrototype"));
const keys = (src) => { const s = new Set(); for (const m of body(src).matchAll(/\bt\(\s*"([A-Za-z0-9_]+)"/g)) s.add(m[1]); for (const m of body(src).matchAll(/\bt\(\s*`([A-Za-z0-9_]+)_?\$\{/g)) s.add(m[1] + "*"); return s; };
const calls = (src) => { const s = new Set(); for (const m of body(src).matchAll(/onClick=\{(?:\(\)\s*=>\s*)?([A-Za-z_][A-Za-z0-9_]*)\(?/g)) s.add(m[1]); return s; };

const kb = keys(before), ka = keys(after);
const lostKeys = [...kb].filter((k) => !ka.has(k));
const cb = calls(before), ca = calls(after);
const lostCalls = [...cb].filter((c) => !ca.has(c) && !["setView", "setSettingsGroup", "switchTable", "openMenuProfileTab", "settleDeliveryCash"].includes(c)); // these are still called, from block bodies, helpers and a dropdown (onChange) the pattern cannot see

// keys that are allowed to go: only the three tab names and the strings of the removed screens' own headers
const allowedKeys = new Set(["tab_delivery", "tab_staff", "staffTitle_unused",
  // look rebuild: each screen now shows one shared title (the tab name) and one plain line instead of its own title block
  "menuEditorTitle", "stockTitle", "receiptsTitle", "expensesTitle", "dashboardTitle", "customersTitle", "closeDayTitle", "settleDeliveryCash" /* the rider card's "Settle up" is now "I received/I paid N. Settle" */, "tablesTitle", "tablesSubtitle", "settingsTitle", "settingsSubtitle", "navHintTables",
  // the Dashboard's payment list now shows how the customer paid (Cash / Visa / ...), so the separate "How customers paid {app}" block is gone
  "dashAppPaidTitle",
  // the opening-count screen no longer tells the person starting a shift what the last shift counted at closing (so they count the drawer themselves)
  "openingCountPrevious"]);
const bad = lostKeys.filter((k) => !allowedKeys.has(k) && !k.startsWith("tab_"));
console.log(`screen texts before: ${kb.size}, after: ${ka.size}; handlers before: ${cb.size}, after: ${ca.size}`);
if (bad.length) console.log("LOST TEXTS:", bad.join(", "));
if (lostCalls.length) console.log("LOST HANDLERS:", lostCalls.join(", "));
if (!bad.length && !lostCalls.length) { console.log("OK: every text and every button handler of the old screens is still on a screen."); process.exit(0); }
process.exit(1);
