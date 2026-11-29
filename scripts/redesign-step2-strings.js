// Adds the new Settings hub / Dashboard section / QR printing strings (English + Arabic) and the "Closing" tab name.
const fs = require("fs");
const CR = String.fromCharCode(13), LF = String.fromCharCode(10), CRLF = CR + LF;
const raw = fs.readFileSync("src/pos.jsx", "utf8"), crlf = raw.includes(CRLF);
let s = raw.split(CRLF).join(LF);
const sub = (a, b) => { if (s.indexOf(a) < 0) throw new Error("missing " + a.slice(0, 60)); s = s.replace(a, () => b); };
const en = `    cdNoShifts: "No shifts were started on this business day.",
    settingsGroup_language: "Language",
    settingsGroup_restaurant: "Restaurant",
    settingsGroup_team: "Team & access",
    settingsGroup_sales: "Sales & payments",
    settingsGroup_cash: "Shift & cash",
    settingsGroup_print: "Printing & kitchen",
    settingsGroup_online: "Online ordering",
    settingsSearchPlaceholder: "Search settings",
    settingsLanguageHint: "Choose the language of the whole system.",
    settingsTablesTitle: "Tables",
    settingsQrTitle: "Table QR codes",
    settingsQrHint: "Tap the tables you want to print. Each one prints on its own page.",
    qrSelectAll: "Select all",
    qrClear: "Clear",
    qrSelectedCount: "{{n}} selected",
    qrPrintSelected: "Print selected",
    qrDownloadSelected: "Download selected",
    qrBatchTitle: "Table QR codes",
    navHintTables: "Looking for the number of tables or the QR codes? They are in Settings › Restaurant.",
    dashSec_sales: "Sales",
    dashSec_employees: "Employees",
    dashSec_shifts: "Shifts",`;
const ar = `    cdNoShifts: "لم تبدأ أي وردية في يوم العمل هذا.",
    settingsGroup_language: "اللغة",
    settingsGroup_restaurant: "المطعم",
    settingsGroup_team: "الفريق والصلاحيات",
    settingsGroup_sales: "المبيعات والدفع",
    settingsGroup_cash: "الوردية والنقدية",
    settingsGroup_print: "الطباعة والمطبخ",
    settingsGroup_online: "الطلب عبر الإنترنت",
    settingsSearchPlaceholder: "ابحث في الإعدادات",
    settingsLanguageHint: "اختر لغة النظام بالكامل.",
    settingsTablesTitle: "الطاولات",
    settingsQrTitle: "رموز QR للطاولات",
    settingsQrHint: "اضغط على الطاولات التي تريد طباعتها. تُطبع كل طاولة في صفحة مستقلة.",
    qrSelectAll: "تحديد الكل",
    qrClear: "مسح",
    qrSelectedCount: "تم تحديد {{n}}",
    qrPrintSelected: "طباعة المحدد",
    qrDownloadSelected: "تنزيل المحدد",
    qrBatchTitle: "رموز QR للطاولات",
    navHintTables: "تبحث عن عدد الطاولات أو رموز QR؟ ستجدها في الإعدادات › المطعم.",
    dashSec_sales: "المبيعات",
    dashSec_employees: "الموظفون",
    dashSec_shifts: "الورديات",`;
sub('    cdNoShifts: "No shifts were started on this business day.",', en);
sub('    cdNoShifts: "لم تبدأ أي وردية في يوم العمل هذا.",', ar);
sub('    tab_closeday: "Close the day",', '    tab_closeday: "Closing",');
sub('    tab_closeday: "إغلاق اليوم",', '    tab_closeday: "الإغلاق",');
fs.writeFileSync("src/pos.jsx", crlf ? s.split(LF).join(CRLF) : s);
console.log("strings added");
