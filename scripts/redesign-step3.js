// Follow-up edits on top of steps 1 and 2 (run in order: step1, step2-strings, step3).
const fs = require("fs");
const CR = String.fromCharCode(13), LF = String.fromCharCode(10), CRLF = CR + LF;
const raw = fs.readFileSync("src/pos.jsx", "utf8"), crlf = raw.includes(CRLF);
let s = raw.split(CRLF).join(LF);
const sub = (a, b) => { if (s.indexOf(a) < 0) throw new Error("missing " + a.slice(0, 70)); s = s.replace(a, () => b); };

// The delivery employee report is also visible on a view-only device (it used to live on the Delivery tab, which was).
{
  const i = s.indexOf('{view === "shift" && viewingOnly && (');
  const j = s.indexOf("onClick={exitViewingMode}", i);
  const k = s.indexOf("\n", j);
  s = s.slice(0, k + 1) + '          <div style={{ marginTop: 28 }}>{slotRiderReport}</div>\n' + s.slice(k + 1);
}

// A group a package has nothing in (Online ordering without the online-ordering link) is not offered; if the open one
// disappears the hub falls back to Language.
sub('const SETTINGS_GROUPS = ["language", "restaurant", "team", "sales", "cash", "print", "online"];', 'const SETTINGS_GROUPS = ["language", "restaurant", "team", "sales", "cash", "print", "online"].filter((g) => g !== "online" || hasFeature("onlineOrderingLink"));\n  const settingsGroupNow = SETTINGS_GROUPS.includes(settingsGroup) ? settingsGroup : "language";');
sub("if (!q) return settingsGroup === group;", "if (!q) return settingsGroupNow === group;");
sub('maxWidth: settingsGroup === "online" && !settingsQuery.trim() ? 1100 : 760', 'maxWidth: settingsGroupNow === "online" && !settingsQuery.trim() ? 1100 : 760');
sub("aria-pressed={settingsGroup === g}", "aria-pressed={settingsGroupNow === g}");
s = s.split('border: `1px solid ${settingsGroup === g ? theme.secondary : "var(--border)"}`, background: settingsGroup === g ? "rgba(176,141,87,0.18)" : "transparent", color: settingsGroup === g ? theme.secondaryLight : "var(--text-muted)", fontSize: 12.5, fontWeight: settingsGroup === g ? 600 : 400').join('border: `1px solid ${settingsGroupNow === g ? theme.secondary : "var(--border)"}`, background: settingsGroupNow === g ? "rgba(176,141,87,0.18)" : "transparent", color: settingsGroupNow === g ? theme.secondaryLight : "var(--text-muted)", fontSize: 12.5, fontWeight: settingsGroupNow === g ? 600 : 400');

// PIN locks a manager set on the old Staff / Delivery tabs now protect where those functions moved (Dashboard / Settings).
// That is never looser than before; the lock list on screen shows and clears them through the new tab.
sub("  const togglePinGatedTab = (key) => {\n    const next = pinGatedTabs.includes(key) ? pinGatedTabs.filter((k) => k !== key) : [...pinGatedTabs, key];",
  "  const gatedTabsNow = useMemo(() => {\n    const g = new Set(pinGatedTabs);\n    if (g.has(\"staff\")) { g.add(\"dashboard\"); g.add(\"settings\"); } // the roster moved to Settings, the leaderboard and shifts to the Dashboard\n    if (g.has(\"delivery\")) g.add(\"settings\");\n    return [...g];\n  }, [pinGatedTabs]);\n  const togglePinGatedTab = (key) => {\n    const base = gatedTabsNow.filter((k) => k !== \"staff\" && k !== \"delivery\"); // old Staff / Delivery locks are carried over as explicit Dashboard / Settings locks\n    const next = base.includes(key) ? base.filter((k) => k !== key) : [...base, key];");
s = s.split('hasFeature("tabAccessControl") && pinGatedTabs.includes(key) && !isManager').join('hasFeature("tabAccessControl") && gatedTabsNow.includes(key) && !isManager');
sub('hasFeature("tabAccessControl") && pinGatedTabs.includes(view) && !isManager && !unlockedTabs.has(view)) setView("order");\n  }, [view, isManager, pinGatedTabs, unlockedTabs', 'hasFeature("tabAccessControl") && gatedTabsNow.includes(view) && !isManager && !unlockedTabs.has(view)) setView("order");\n  }, [view, isManager, gatedTabsNow, unlockedTabs');
sub("{GATEABLE_TABS.map((key, i) => {\n                      const gated = pinGatedTabs.includes(key);", '{GATEABLE_TABS.filter((k) => k !== "delivery" && k !== "staff").map((key, i) => {\n                      const gated = gatedTabsNow.includes(key);');

// The on-screen QR (with its link and Print / Download for one table) stays available: tick one table and press "QR code".
sub('{t("qrDownloadSelected")}</button>', '{t("qrDownloadSelected")}</button>\n                  {qrSelectedIds.length === 1 && <button onClick={() => setQrTableId(qrSelectedIds[0])} style={{ padding: "9px 16px", borderRadius: 7, border: "1px solid var(--border)", background: "transparent", color: "var(--text-muted)", fontSize: 13, cursor: "pointer" }}>{t("qrCode")}</button>}');

// On a tablet the top bar (tabs + language) was wider than the screen, so every tab scrolled sideways. Let it use the
// screen width on mobile AND tablet; the tab strip inside already scrolls on its own.
sub('gap: isMobile ? 10 : 20, flexWrap: "wrap", width: isMobile ? "100%" : undefined }}>', 'gap: isMobile ? 10 : 20, flexWrap: "wrap", width: isCompact ? "100%" : undefined }}>');

// Dashboard delivery report: when one single day is shown, the Total row would only repeat that day, so it is left out
// (on screen and on paper).
sub("  const dlvRepShown = ", "  const dlvRepOneDay = dashboardFirstDay === dashboardLastDay; // a single day needs no Total: it would only repeat the day\n  const dlvRepShown = ");
sub('${block(t("dlvRepTotal"), a, true)}', '${dlvRepOneDay ? "" : block(t("dlvRepTotal"), a, true)}');
sub('                            <tr style={{ borderTop: "1px solid var(--border)", fontWeight: 700 }}>\n                              <td style={{ padding: "8px 10px", fontSize: 12.5 }}>{t("dlvRepTotal")}</td>\n                              {numCells(a)}\n                            </tr>', '                            {!dlvRepOneDay && (\n                            <tr style={{ borderTop: "1px solid var(--border)", fontWeight: 700 }}>\n                              <td style={{ padding: "8px 10px", fontSize: 12.5 }}>{t("dlvRepTotal")}</td>\n                              {numCells(a)}\n                            </tr>\n                            )}');

// Data the Staff tab loaded while it was open (shift months, the 30-day leaderboard, the Day check) is now needed while the
// Dashboard shows its Employees or Shifts section.
sub('  useEffect(() => {\n    if (view !== "staff") return;\n    const keys = new Set();', '  const staffSectionOpen = view === "dashboard" && (dashSection === "employees" || dashSection === "shifts" || (dashSection === null && !hasFeature("dashboard") && hasFeature("staff")));\n  useEffect(() => {\n    if (!staffSectionOpen) return;\n    const keys = new Set();');
sub("  }, [view, shiftLog]);", "  }, [staffSectionOpen, shiftLog]);");
sub('  useEffect(() => {\n    if (view !== "staff") return;\n    // The leaderboard adds up', '  useEffect(() => {\n    if (!staffSectionOpen) return;\n    // The leaderboard adds up');
sub("    storageMonthKeysFor(monthKeysInRange(since.slice(0, 7), today.slice(0, 7))).forEach((k) => ensureMonthLoaded(k));\n  }, [view]);", "    storageMonthKeysFor(monthKeysInRange(since.slice(0, 7), today.slice(0, 7))).forEach((k) => ensureMonthLoaded(k));\n  }, [staffSectionOpen]);");
sub('    if (view !== "staff" || !isManager) return;', "    if (!staffSectionOpen || !isManager) return;");
sub("  }, [view, dayCheckDate, isManager]);", "  }, [staffSectionOpen, dayCheckDate, isManager]);");

// The line "pick a day, a month, or a custom range below" only belongs to the Sales section.
sub('{t("dashboardSubtitle")}</div>', '{dashSec === "sales" ? t("dashboardSubtitle") : ""}</div>');

// The help chat must describe the new layout (it answers "where is ...?").
sub("- **Delivery**: also shows a separate call center ordering link", "- **Delivery** (no longer a tab; its contents moved: the online-ordering link, the call center link and the website builder are in **Settings › Online ordering**; delivery zones, fees and the agent's share of the fee are in **Settings › Sales & payments**; the \"Delivery employee report\" is at the bottom of the **Shift** tab): also shows a separate call center ordering link");
sub("- **Staff**: manage the employee roster (name + 4-digit PIN).", "- **Staff** (no longer a tab; the employee roster is managed in **Settings › Team & access**, and the leaderboard, team performance, \"Open shifts right now\", \"Day check\" and shift history are in the **Dashboard** under Employees and Shifts): manage the employee roster (name + 4-digit PIN).");
sub("- **Website** (manager-only; comes with the Online ordering link feature):", "- **Website** (no longer a tab: it is in **Settings › Online ordering**; manager-only; comes with the Online ordering link feature):");
sub("- **Tables**: set how many tables the restaurant has, rename any of them,", "- **Tables**: (the number of tables and the table QR codes now live in **Settings › Restaurant**; there you tick which tables to print and each prints on its own page) set how many tables the restaurant has, rename any of them,");
sub("- **Dashboard** (manager-only): a \"Show\" row", "- **Dashboard** (manager-only) has three sections — **Sales** (everything described next), **Employees** (the revenue leaderboard and team performance) and **Shifts** (open shifts right now, day check, shift history). Sales: a \"Show\" row");
sub("- **Settings**: a \"Print automatically after saving an order\" choice", "- **Settings** is a hub with a search box and seven groups — Language; Restaurant (name, logo, location, phone, colours, theme, number of tables, table QR codes); Team & access (employees, waiters and delivery staff, tab locks); Sales & payments (taxes and service charge, payment methods, delivery zones and fees, the agent's share); Shift & cash (shift hours, cash drawer); Printing & kitchen (automatic printing, kitchen printing, new-order sound); Online ordering (online link, call center link, website). Inside it: a \"Print automatically after saving an order\" choice");
sub("- **Close the day** (open to every employee,", "- **Close the day** (the tab is named Closing; open to every employee,");

// Screen fit found in testing (also in the live app): on a phone / tablet the Order menu column was 100% wide PLUS its padding
// (content-box), so the Order page scrolled sideways by 29 px on a phone and 40 px on a tablet; and a Stock row's buttons
// (− + Restock Delete) did not wrap on a narrow phone and pushed the page 11 px wider.
sub('<div style={{ flex: 1, width: isCompact ? "100%" : undefined, padding: isMobile ? "16px 14px" : isTablet ? "20px 20px" : "28px 32px" }}>', '<div style={{ flex: 1, width: isCompact ? "100%" : undefined, boxSizing: "border-box", padding: isMobile ? "16px 14px" : isTablet ? "20px 20px" : "28px 32px" }}>');
sub('                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>\n                    {isManager && (\n                      <button onClick={() => updateIngredientStock(ing.id, -1)}', '                  <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>\n                    {isManager && (\n                      <button onClick={() => updateIngredientStock(ing.id, -1)}');

// Bug found in testing (it is in the live app since commit cc5c365): the rider's cash handed in at settle-up was taken out of
// "cash sales" but never added back, while the rider's fee share was still subtracted — so the expected cash in the drawer was
// short by the cash the rider handed in. Expected = opening + cash sales + what riders handed in (cash − their share) + app cash − refunds − expenses.
sub("const expectedCash = openingFloatNum + shiftCashSalesTotal + shiftAppCashTotal - shiftCashRefundsTotal - shiftCashExpensesTotal - shiftRiderPayTotal;", "const expectedCash = openingFloatNum + shiftCashSalesTotal + shiftRiderCashTotal + shiftAppCashTotal - shiftCashRefundsTotal - shiftCashExpensesTotal - shiftRiderPayTotal;");

fs.writeFileSync("src/pos.jsx", crlf ? s.split(LF).join(CRLF) : s);
console.log("step 3 applied");
