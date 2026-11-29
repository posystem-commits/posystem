// One-off, repeatable refactor for the 11-tab redesign. Run on a CLEAN copy of src/pos.jsx:
//   node scripts/redesign-step1.js
// It never touches data. It (1) lifts the Delivery / Staff / Website / Tables setup blocks into named JSX "slots",
// (2) rebuilds Settings as a grouped hub with search, (3) gives the Dashboard Sales / Employees / Shifts sections,
// (4) adds the delivery employee report to the Shift tab, (5) removes the Delivery, Staff and Website tabs and
// sends anyone who lands on them to their new home. Every anchor is checked first; a mismatch stops the script.
const fs = require("fs");
const file = "src/pos.jsx";
const CR = String.fromCharCode(13), LF = String.fromCharCode(10), CRLF = CR + LF;
const raw = fs.readFileSync(file, "utf8"), crlf = raw.includes(CRLF);
const L = raw.split(CRLF).join(LF).split(LF);
const at = (n) => L[n - 1];
const expect = (n, re, what) => { if (!re.test(at(n) || "")) throw new Error(`anchor ${what} @${n}: ${(at(n) || "").slice(0, 80)}`); };

// ---- anchors (1-based line numbers of the clean file) ----
expect(9311, /^  return \($/, "main return");
expect(12363, /\{view === "delivery" && \(/, "delivery view"); expect(12566, /^      \)\}$/, "delivery end");
expect(12365, /hasFeature\("onlineOrderingLink"\) && \(/, "store link"); expect(12377, /^          \)\}$/, "store link end");
expect(12379, /hasFeature\("onlineOrderingLink"\) && \(/, "cc link"); expect(12391, /^          \)\}$/, "cc link end");
expect(12393, /hasFeature\("deliveryZones"\) && \(/, "zones"); expect(12487, /^          \)\}$/, "zones end");
expect(12489, /hasFeature\("teamTracking"\) && \(/, "rider report"); expect(12564, /^          \)\}$/, "rider report end");
expect(12708, /\{view === "staff" && \(/, "staff view"); expect(13056, /^      \)\}$/, "staff end");
expect(12715, /^          <div style=\{\{ display: "flex", gap: 8, marginBottom: 24/, "add employee"); expect(12728, /^          <\/div>$/, "add employee end");
expect(12730, /\{!employeesLoaded \? \(/, "employees list"); expect(12781, /^          \)\}$/, "employees list end");
expect(12783, /leaderboardTitle/, "leaderboard"); expect(12803, /^          \)\}$/, "leaderboard end");
expect(12807, /^              <div style=\{\{ marginBottom: 20 \}\}>$/, "roster"); expect(12843, /^              <\/div>$/, "roster end");
expect(12845, /^              <div style=\{\{ marginBottom: 20 \}\}>$/, "performance"); expect(12888, /^              <\/div>$/, "performance end");
expect(12892, /\{isManager && \($/, "open shifts"); expect(12923, /^          \)\}$/, "open shifts end");
expect(12925, /\{isManager && \(\(\) => \{/, "day check"); expect(13007, /^          \}\)\(\)\}$/, "day check end");
expect(13009, /shiftHistoryTitle/, "shift history"); expect(13054, /^          \)\}$/, "shift history end");
expect(13606, /\{view === "website" && \(/, "website view"); expect(13628, /^      \)\}$/, "website end"); expect(13629, /^$/, "blank after website"); expect(12567, /^$/, "blank after delivery"); expect(13057, /^$/, "blank after staff");
expect(13608, /<WebsiteSettingsPanel/, "website panel"); expect(13626, /^          \/>$/, "website panel end");
expect(12261, /display: "flex", alignItems: "center", gap: 10, marginBottom: 22/, "table count"); expect(12272, /^              <\/div>$/, "table count end");
expect(12345, /hasFeature\("tableQrOrdering"\) && \(/, "tables qr button"); expect(12352, /^                        \)\}$/, "tables qr button end");
expect(13630, /\{view === "settings" && \(/, "settings view"); expect(14030, /^      \)\}$/, "settings end");
expect(13641, /^              <div>$/, "set name"); expect(13644, /^              <\/div>$/, "set name end");
expect(13646, /^              <div>$/, "set logo"); expect(13667, /^              <\/div>$/, "set logo end");
expect(13669, /googleMapsDirections/, "set location"); expect(13675, /^              \)\}$/, "set location end");
expect(13677, /^              <div>$/, "set phone"); expect(13681, /^              <\/div>$/, "set phone end");
expect(13683, /display: "flex", gap: 20, flexWrap: "wrap"/, "set colours"); expect(13700, /^              <\/div>$/, "set colours end");
expect(13702, /^              <div>$/, "set theme"); expect(13719, /^              <\/div>$/, "set theme end");
expect(13721, /^              <div>$/, "set sound"); expect(13739, /^              <\/div>$/, "set sound end");
expect(13741, /^              <div>$/, "set autoprint"); expect(13757, /^              <\/div>$/, "set autoprint end");
expect(13759, /^              <div>$/, "set drawer"); expect(13788, /^              <\/div>$/, "set drawer end");
expect(13790, /^              <div>$/, "set kitchen"); expect(13828, /^              <\/div>$/, "set kitchen end");
expect(13830, /^              <div>$/, "set shift hours"); expect(13843, /^              <\/div>$/, "set shift hours end");
expect(13845, /hasFeature\("vatService"\) && \(/, "set taxes"); expect(13885, /^              \)\}$/, "set taxes end");
expect(13887, /\{isManager && \($/, "set payments"); expect(13963, /^              \)\}$/, "set payments end");
expect(13965, /tabAccessControl/, "set tab access"); expect(14016, /^              \)\}$/, "set tab access end");
expect(14018, /^              <div>$/, "set preview"); expect(14026, /^              <\/div>$/, "set preview end");
expect(11185, /display: "flex", alignItems: "center", gap: 10, marginBottom: 24/, "dash controls"); expect(11500, /^          \)\}$/, "dash content end");
expect(12241, /display: "flex", gap: 10/, "shift print buttons");
expect(9346, /\["order", "menu", "stock", "tables", "delivery", "website"/, "tab list");

const take = (a, b) => L.slice(a - 1, b).join("\n");
const slot = (name, a, b) => `  const ${name} = (\n<>\n${take(a, b)}\n</>\n  );`;

const slots = [
  slot("slotStoreLink", 12365, 12377), slot("slotCallCenterLink", 12379, 12391), slot("slotZonesShare", 12393, 12487), slot("slotRiderReport", 12489, 12564),
  slot("slotEmployeeAdd", 12715, 12728), slot("slotEmployeeList", 12730, 12781), slot("slotLeaderboard", 12783, 12803),
  `  const slotRoster = hasFeature("teamTracking") && isManager ? (\n<>\n${take(12807, 12843)}\n</>\n  ) : null;`,
  `  const slotPerformance = hasFeature("teamTracking") && isManager ? (\n<>\n${take(12845, 12888)}\n</>\n  ) : null;`,
  slot("slotOpenShifts", 12892, 12923), slot("slotDayCheck", 12925, 13007), slot("slotShiftHistory", 13009, 13054),
  `  const slotWebsite = (\n${take(13608, 13626)}\n  );`,
  slot("slotTableCount", 12261, 12272),
].join("\n\n");

// ---- helpers inserted with the slots ----
const helpers = `
  // ===== Redesign: Settings hub, Dashboard sections =====
  const SETTINGS_GROUPS = ["language", "restaurant", "team", "sales", "cash", "print", "online"];
  const showSet = (group, hay) => {
    const q = settingsQuery.trim().toLowerCase();
    if (!q) return settingsGroup === group;
    const text = String(hay || "").toLowerCase();
    return q.split(/\\s+/).every((w) => text.includes(w));
  };
  const dashSections = [hasFeature("dashboard") && "sales", hasFeature("staff") && "employees", hasFeature("staff") && "shifts"].filter(Boolean);
  const dashSec = dashSections.includes(dashSection) ? dashSection : dashSections[0] || "sales";
  const qrSelectedIds = tableIds.filter((id) => qrPick[id]);
  const printQrFlyers = (ids) => {
    if (ids.length === 0) return;
    printViaHiddenFrame(t("qrBatchTitle"), ids.map((id, i) => \`<div\${i ? ' style="page-break-before:always;"' : ""}>\${buildQrFlyerBodyHtml(id)}</div>\`).join(""), isRtl);
  };
  const downloadQrFlyers = (ids) => {
    if (ids.length === 0) return;
    downloadReceiptFile(t("qrBatchTitle"), ids.map((id, i) => \`<div\${i ? ' style="page-break-before:always;"' : ""}>\${buildQrFlyerBodyHtml(id)}</div>\`).join(""), isRtl);
  };
`;

// ---- the new Settings view ----
const sg = (key, hay, body) => `              {showSet("${key}", ${hay}) && (\n<>\n${body}\n</>\n              )}`;
const lab = (...keys) => keys.map((k) => `t("${k}")`).join(' + " " + ');
const wrapDiv = (a, b, group, hay) => `              {showSet("${group}", ${hay}) && (\n${take(a, b)}\n              )}`;
const retag = (a, b, group, hay) => {
  // the first line of these blocks already is "{COND && (" — put the group test in front of COND
  const first = at(a).replace(/^(\s*)\{/, `$1{showSet("${group}", ${hay}) && `);
  return [first, ...L.slice(a, b)].join("\n");
};
const settingsBody = [
  // language
  `              {showSet("language", "language english arabic switch direction " + t("settingsGroup_language")) && (
              <div>
                <div style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.5 }}>{t("settingsGroup_language")}</div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {[["en", "English"], ["ar", "العربية"]].map(([code, label]) => (
                    <button key={code} onClick={() => toggleLang(code)} style={{ padding: "8px 16px", borderRadius: 7, border: \`1px solid \${lang === code ? theme.secondary : "var(--border)"}\`, background: lang === code ? "rgba(176,141,87,0.18)" : "transparent", color: lang === code ? theme.secondaryLight : "var(--text-muted)", fontSize: 12.5, fontWeight: 500, cursor: "pointer" }}>{label}</button>
                  ))}
                </div>
                <div style={{ fontSize: 11, color: "var(--text-faint)", marginTop: 6 }}>{t("settingsLanguageHint")}</div>
              </div>
              )}`,
  // restaurant
  wrapDiv(13641, 13644, "restaurant", `"restaurant name brand " + ${lab("restaurantNameLabel")}`),
  wrapDiv(13646, 13667, "restaurant", `"logo picture brand " + ${lab("logoLabel")}`),
  retag(13669, 13675, "restaurant", `"location address map directions " + ${lab("locationLabel")}`),
  wrapDiv(13677, 13681, "restaurant", `"phone number call " + ${lab("phoneNumberLabel")}`),
  wrapDiv(13683, 13700, "restaurant", `"colour color primary secondary brand " + ${lab("primaryColorLabel", "secondaryColorLabel")}`),
  wrapDiv(13702, 13719, "restaurant", `"theme dark light " + ${lab("themeLabel")}`),
  sg("restaurant", `"tables number of tables count floor " + ${lab("numberOfTablesLabel")}`, `              {hasFeature("tables") && (\n              <div>\n                <div style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.5 }}>{t("settingsTablesTitle")}</div>\n                {slotTableCount}\n              </div>\n              )}`),
  sg("restaurant", `"qr code table menu print scan " + ${lab("settingsQrTitle")}`, `              {hasFeature("tables") && hasFeature("tableQrOrdering") && (
              <div>
                <div style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.5 }}>{t("settingsQrTitle")}</div>
                <div style={{ fontSize: 12.5, color: "var(--text-muted)", marginBottom: 10 }}>{t("settingsQrHint")}</div>
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 10 }}>
                  <button onClick={() => setQrPick(Object.fromEntries(tableIds.map((id) => [id, true])))} style={{ fontSize: 11.5, padding: "6px 10px", borderRadius: 6, border: "1px solid var(--border)", background: "transparent", color: "var(--text-muted)", cursor: "pointer" }}>{t("qrSelectAll")}</button>
                  <button onClick={() => setQrPick({})} style={{ fontSize: 11.5, padding: "6px 10px", borderRadius: 6, border: "1px solid var(--border)", background: "transparent", color: "var(--text-muted)", cursor: "pointer" }}>{t("qrClear")}</button>
                  <span style={{ fontSize: 12, color: "var(--text-faint)" }}>{t("qrSelectedCount", { n: qrSelectedIds.length })}</span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(110px, 1fr))", gap: 8, marginBottom: 12 }}>
                  {tableIds.map((id) => (
                    <button key={id} aria-pressed={!!qrPick[id]} onClick={() => setQrPick((p) => ({ ...p, [id]: !p[id] }))} style={{ padding: "10px 8px", borderRadius: 10, border: \`2px solid \${qrPick[id] ? theme.secondary : "var(--border)"}\`, background: qrPick[id] ? "rgba(176,141,87,0.18)" : "var(--surface)", color: "var(--text-primary)", fontSize: 13, cursor: "pointer" }}>{qrPick[id] ? "✓ " : ""}{tableLabel(id)}</button>
                  ))}
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button disabled={qrSelectedIds.length === 0} onClick={() => printQrFlyers(qrSelectedIds)} style={{ padding: "9px 16px", borderRadius: 7, border: "none", background: theme.primary, color: "#FBF8F2", fontSize: 13, fontWeight: 600, cursor: qrSelectedIds.length === 0 ? "default" : "pointer", opacity: qrSelectedIds.length === 0 ? 0.45 : 1 }}>{t("qrPrintSelected")}</button>
                  <button disabled={qrSelectedIds.length === 0} onClick={() => downloadQrFlyers(qrSelectedIds)} style={{ padding: "9px 16px", borderRadius: 7, border: "1px solid var(--border)", background: "transparent", color: "var(--text-muted)", fontSize: 13, cursor: qrSelectedIds.length === 0 ? "default" : "pointer", opacity: qrSelectedIds.length === 0 ? 0.45 : 1 }}>{t("qrDownloadSelected")}</button>
                </div>
              </div>
              )}`),
  wrapDiv(14018, 14026, "restaurant", `"preview " + ${lab("previewLabel")}`),
  // team & access
  sg("team", `"employees staff pin password role manager add " + ${lab("staffTitle")}`, `              {hasFeature("staff") && (\n              <div>\n                <div style={{ fontFamily: "Fraunces, serif", fontSize: 16, fontWeight: 600, marginBottom: 4 }}>{t("staffTitle")}</div>\n                <div style={{ fontSize: 12.5, color: "var(--text-muted)", marginBottom: 12 }}>{t("staffSubtitle")}</div>\n                {slotEmployeeAdd}\n                {slotEmployeeList}\n              </div>\n              )}`),
  sg("team", `"waiter delivery rider driver roster " + ${lab("teamRosterTitle")}`, `              {slotRoster}`),
  retag(13965, 14016, "team", `"tab lock pin access protect " + ${lab("tabAccessTitle")}`),
  // sales & payments
  retag(13845, 13885, "sales", `"tax vat service charge " + ${lab("taxesTitle")}`),
  retag(13887, 13963, "sales", `"payment cash visa card instapay wallet talabat elmenus method " + ${lab("paymentSettingsTitle")}`),
  sg("sales", `"delivery zones areas fees agent share rider " + ${lab("deliveryZonesTitle", "deliveryAgentShareTitle")}`, `              {slotZonesShare}`),
  // shift & cash
  wrapDiv(13830, 13843, "cash", `"shift hours day start end " + ${lab("shiftHoursTitle")}`),
  wrapDiv(13759, 13788, "cash", `"cash drawer open f10 helper " + ${lab("drawerTitle")}`),
  // printing & kitchen
  wrapDiv(13741, 13757, "print", `"print automatically receipt kitchen ticket " + ${lab("autoPrintTitle")}`),
  wrapDiv(13790, 13828, "print", `"kitchen ticket printer station " + ${lab("kitchenWhereTitle")}`),
  wrapDiv(13721, 13739, "print", `"sound new order bell " + ${lab("soundSettingTitle")}`),
  // online ordering
  sg("online", `"online ordering link store qr " + ${lab("storeLinkTitle")}`, `              {slotStoreLink}`),
  sg("online", `"call center centre link " + ${lab("callCenterLinkTitle")}`, `              {slotCallCenterLink}`),
  sg("online", `"website builder look preset cover photo gallery tagline about announcement banner publish address slug instagram facebook tiktok social " + ${lab("tab_website")}`, `              {hasFeature("onlineOrderingLink") && isManager && (\n              <div>\n                <div style={{ fontFamily: "Fraunces, serif", fontSize: 20, fontWeight: 600, marginBottom: 10 }}>{t("tab_website")}</div>\n                {slotWebsite}\n              </div>\n              )}`),
].join("\n\n");

const newSettings = `      {view === "settings" && (
        <div style={{ padding: isMobile ? "16px 14px" : isTablet ? "20px 20px" : "28px 32px", maxWidth: settingsGroup === "online" && !settingsQuery.trim() ? 1100 : 760 }}>
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontFamily: "Fraunces, serif", fontSize: 20, fontWeight: 600, marginBottom: 4 }}>{t("settingsTitle")}</div>
            <div style={{ fontSize: 13, color: "var(--text-muted)" }}>{t("settingsSubtitle")}</div>
          </div>
          <input type="text" value={settingsQuery} onChange={(e) => setSettingsQuery(e.target.value)} placeholder={t("settingsSearchPlaceholder")} aria-label={t("settingsSearchPlaceholder")} className="field" style={{ width: "100%", boxSizing: "border-box", marginBottom: 12 }} />
          {!settingsQuery.trim() && (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 20 }}>
              {SETTINGS_GROUPS.map((g) => (
                <button key={g} onClick={() => setSettingsGroup(g)} aria-pressed={settingsGroup === g} style={{ padding: "7px 14px", borderRadius: 999, border: \`1px solid \${settingsGroup === g ? theme.secondary : "var(--border)"}\`, background: settingsGroup === g ? "rgba(176,141,87,0.18)" : "transparent", color: settingsGroup === g ? theme.secondaryLight : "var(--text-muted)", fontSize: 12.5, fontWeight: settingsGroup === g ? 600 : 400, cursor: "pointer" }}>{t(\`settingsGroup_\${g}\`)}</button>
              ))}
            </div>
          )}

          {!brandingLoaded ? (
            <div style={{ fontSize: 13, color: "var(--text-faint)" }}>{t("loading")}</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
${settingsBody}
            </div>
          )}
        </div>
      )}`;

// ---- the new Dashboard wrapper ----
const dashPills = `          {dashSections.length > 1 && (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 18 }}>
              {dashSections.map((s) => (
                <button key={s} onClick={() => setDashSection(s)} aria-pressed={dashSec === s} style={{ padding: "7px 16px", borderRadius: 999, border: \`1px solid \${dashSec === s ? theme.secondary : "var(--border)"}\`, background: dashSec === s ? "rgba(176,141,87,0.18)" : "transparent", color: dashSec === s ? theme.secondaryLight : "var(--text-muted)", fontSize: 12.5, fontWeight: dashSec === s ? 600 : 400, cursor: "pointer" }}>{t(\`dashSec_\${s}\`)}</button>
              ))}
            </div>
          )}
`;
const dashEmployees = `          {dashSec === "employees" && hasFeature("staff") && (\n            <>\n              {slotLeaderboard}\n              {slotPerformance}\n            </>\n          )}\n`;
const dashShifts = `          {dashSec === "shifts" && hasFeature("staff") && (\n            <>\n              {slotOpenShifts}\n              {slotDayCheck}\n              {slotShiftHistory}\n            </>\n          )}\n`;

// ---- assemble the new file bottom-up so line numbers stay valid ----
const ops = [];
const replace = (a, b, text) => ops.push({ a, b, text });
// views removed: delivery (12363-12566 + blank), staff (12708-13056), website (13606-13629)
replace(12363, 12567, "");              // delivery view and the blank line after it
replace(12708, 13057, "");              // staff view and the blank line after it
replace(13606, 13629, "");              // website view and the blank line after it
replace(13630, 14030, newSettings);
// tables: the count moves to Settings; the per-table QR button moves to the QR section
replace(12345, 12352, "");
replace(12261, 12272, `              <div style={{ fontSize: 12, color: "var(--text-faint)", marginBottom: 18 }}>{t("navHintTables")}</div>`);
// shift: the delivery employee report sits under the delivery cash reconciliation, before the print buttons
replace(12241, 12241, `              <div style={{ marginTop: 8, marginBottom: 20 }}>{slotRiderReport}</div>\n\n${at(12241)}`);
// dashboard: sections
replace(11185, 11500, `${dashPills}          {dashSec === "sales" && hasFeature("dashboard") && (\n          <>\n${take(11185, 11500)}\n          </>\n          )}\n${dashEmployees}${dashShifts}`);
// tab bar
replace(9346, 9346, at(9346).replace('["order", "menu", "stock", "tables", "delivery", "website", "receipts", "expenses", "dashboard", "customers", "shift", "closeday", "staff", "settings"]', '["order", "menu", "stock", "tables", "receipts", "customers", "expenses", "dashboard", "shift", "closeday", "settings"]'));
// slots go right before the main return
replace(9311, 9311, `${slots}\n${helpers}\n  return (`);

ops.sort((x, y) => y.a - x.a);
let out = L.slice();
for (const o of ops) out.splice(o.a - 1, o.b - o.a + 1, ...(o.text === "" ? [] : o.text.split("\n")));
let src = out.join("\n");

// ---- targeted text edits ----
const sub = (from, to) => { if (src.indexOf(from) < 0) throw new Error("text anchor missing: " + from.slice(0, 80)); src = src.replace(from, () => to); };
// the Dashboard tab is shown to anyone whose package has Dashboard OR Staff (its Employees / Shifts sections)
sub('if (key === "closeday") return hasFeature("shift");', 'if (key === "closeday") return hasFeature("shift");\n                if (key === "dashboard") return hasFeature("dashboard") || hasFeature("staff");');
sub('const tabStillAllowed = (key) => (key === "delivery"', 'const tabStillAllowed = (key) => (key === "dashboard" ? hasFeature("dashboard") || hasFeature("staff") : key === "delivery"');
// state
sub('  const [view, setView] = useState("order");', '  const [settingsGroup, setSettingsGroup] = useState("language"); // Settings hub: which group is open\n  const [settingsQuery, setSettingsQuery] = useState("");\n  const [dashSection, setDashSection] = useState(null); // Dashboard: "sales" | "employees" | "shifts"\n  const [qrPick, setQrPick] = useState({}); // Settings: which table QR codes are ticked for printing\n  const [view, setView] = useState("order");');
// anyone who lands on a removed tab (an old shortcut, a saved view) goes to its new home
sub('  useEffect(() => {\n    if (PACKAGE_GATED_VIEWS.includes(view)', '  useEffect(() => {\n    if (view === "delivery" || view === "website") { setSettingsGroup("online"); setView("settings"); }\n    else if (view === "staff") { setDashSection("shifts"); setView("dashboard"); }\n  }, [view]);\n  useEffect(() => {\n    if (PACKAGE_GATED_VIEWS.includes(view)');
fs.writeFileSync(file, crlf ? src.split(LF).join(CRLF) : src);
console.log("step 1 applied:", ops.length, "edits");
