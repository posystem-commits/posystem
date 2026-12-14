// What a package can switch on or off. Each entry is one SELLABLE MODULE: turning it off removes the whole module
// cleanly and the rest of the system keeps working. Anything the terminal cannot work without (order taking, the menu
// editor, receipts, staff sign-in, shifts and clocking out, discounts, VAT & service charge, settings) is NOT in this list —
// every package always has it.
//
// `requires` = all of these modules must be on; `requiresAny` = at least one of them. A module whose requirement is off is
// switched off too (see normalizeMatrix), so no package can end up with a half-working combination.
export const FEATURE_KEYS = [
  { key: "stockRecipes", label: "Stock & recipes", detail: "Ingredient stock, low-stock levels, stock taken per order from the recipe, stock print, “remove an ingredient” on an order line." },
  { key: "stockImport", label: "Stock import from Excel", detail: "Import ingredients and stock levels from an Excel file.", requires: ["stockRecipes"] },
  { key: "dineIn", label: "Dine-in tables", detail: "Tables, split bill, open tabs (pay later), waiter assignment." },
  { key: "delivery", label: "Delivery orders", detail: "Taking delivery orders: delivery zones and fees, delivery notes, Google Maps link." },
  { key: "deliveryAgents", label: "Delivery agents & rider settlement", detail: "Delivery agent roster, assigning orders to agents, rider cash settling and reminders, rider report.", requires: ["delivery"] },
  { key: "onlineOrdering", label: "Online ordering", detail: "Public ordering link, website designer, online order inbox, WhatsApp order updates." },
  { key: "customerDirectory", label: "Customer directory", detail: "Customers tab, search by phone or name, saved addresses." },
  { key: "salesReports", label: "Sales & profit reports", detail: "Dashboard (sales, profit, top sellers, payment mix, order sources) together with Expenses." },
  { key: "cashControl", label: "Cash control", detail: "Close the day, cash handover gaps, PIN-locked tabs.", },
  { key: "teamPerformance", label: "Team performance", detail: "Per-waiter and per-rider sales reports.", requiresAny: ["dineIn", "deliveryAgents"] },
  { key: "deliveryApps", label: "Delivery-app price lists", detail: "Separate menus with their own prices (Talabat, Elmenus…) and the app payment methods." },
  { key: "callCenterLink", label: "Call center", detail: "Call center ordering link, agents with PINs, customer lookup.", requires: ["delivery", "onlineOrdering"] },
  { key: "tableQr", label: "Table QR ordering", detail: "Customers order from their table by QR code.", requires: ["dineIn"] },
  { key: "menuScan", label: "AI menu photo scan", detail: "Read a photo of a printed menu and add its items." },
  { key: "helpChat", label: "In-app help assistant", detail: "Chat assistant that answers questions about using the system." },
];

export const PACKAGES = ["basic", "standard", "premium"];

// Used only to seed a package's rows the first time a key is read with nothing stored for it — after that, whatever is
// stored in package_features wins. Change the split freely at /admin/packages.
export const SEED_DEFAULTS = {
  basic: [],
  standard: ["stockRecipes", "stockImport", "dineIn", "delivery", "onlineOrdering", "customerDirectory", "menuScan", "helpChat"],
  premium: FEATURE_KEYS.map((f) => f.key),
};

// Switches off every module whose requirements are not met (repeats until nothing changes).
export function normalizeMatrix(flags) {
  const out = { ...flags };
  let changed = true;
  while (changed) {
    changed = false;
    for (const f of FEATURE_KEYS) {
      if (!out[f.key]) continue;
      const allOk = (f.requires || []).every((k) => out[k]);
      const anyOk = !f.requiresAny || f.requiresAny.some((k) => out[k]);
      if (!allOk || !anyOk) {
        out[f.key] = false;
        changed = true;
      }
    }
  }
  return out;
}

// The terminal asks about its parts by these (older) names. Everything the terminal cannot work without is always true;
// the rest follows the module it belongs to. Both the module keys and these names are sent, so a terminal that was
// opened before an update keeps working.
export function terminalFlags(m) {
  const on = (k) => !!m[k];
  return {
    ...m,
    // always included
    menu: true, receipts: true, staff: true, shift: true, discounts: true, vatService: true,
    // modules
    stock: on("stockRecipes"),
    tables: on("dineIn"),
    splitBill: on("dineIn"),
    tableQrOrdering: on("dineIn") && on("tableQr"),
    deliveryZones: on("delivery"),
    googleMapsDirections: on("delivery"),
    onlineOrderingLink: on("onlineOrdering"),
    whatsappUpdates: on("onlineOrdering"),
    customers: on("customerDirectory"),
    dashboard: on("salesReports"),
    expenses: on("salesReports"),
    closeDay: on("cashControl"),
    tabAccessControl: on("cashControl"),
    // older terminals: roster and assigning come with tables (waiters) or delivery agents (riders)
    teamTracking: on("dineIn") || on("deliveryAgents"),
    priceLists: on("deliveryApps"),
    callCenter: on("callCenterLink"),
  };
}

