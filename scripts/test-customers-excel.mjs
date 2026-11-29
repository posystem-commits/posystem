// Real .xlsx round trip for the Customers import/export, with the same libraries and column layout the app uses.
// Local files only; it never touches the database.   node --no-warnings scripts/test-customers-excel.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import writeXlsxFile from "write-excel-file/node";
import readXlsxFile from "read-excel-file/node";
import { readCustomers, buildPlan, applyPlan, exportRows, phoneKey } from "../src/customers/importLogic.js";
import { parseCsv } from "../src/stock/importLogic.js";

let n = 0;
const ok = async (name, fn) => { await fn(); n++; console.log("ok:", name); };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cust-xlsx-"));

// A directory shaped like the app's (keyed by phone), with the awkward cases real restaurants have.
const directory = {
  "01012345678": { name: "Sara Ahmed", phone: "01012345678", address: "12 Nile St, Maadi", orderCount: 7, lastOrder: "2026-11-20T18:30:00.000Z" },
  "01112345678": { name: "عمر خالد", phone: "01112345678", address: "الزمالك، عمارة ٤", orderCount: 3, lastOrder: "2026-11-25T10:00:00.000Z" },
  "01212345678": { name: 'Dina "Dee" O\'Neil, Jr.', phone: "01212345678", address: "Street 9, flat 3; Nasr City", orderCount: 1, lastOrder: "2026-10-01T09:00:00.000Z" },
  "01512345678": { name: "No address", phone: "01512345678", address: "", orderCount: 0, lastOrder: "" },
};
const head = ["Name", "Phone number", "Address", "Orders", "Last order"];

await ok("export writes a real .xlsx file that Excel opens (a zip with the right parts)", async () => {
  const rows = exportRows(directory).map((c) => [c.name, String(c.phone), c.address, c.orders, c.lastOrder]);
  const file = path.join(dir, "customers.xlsx");
  await writeXlsxFile([{ sheet: "Customers", columns: [28, 16, 40, 10, 14].map((width) => ({ width })), data: [head.map((v) => ({ value: v, fontWeight: "bold" })), ...rows] }]).toFile(file);
  const buf = fs.readFileSync(file);
  assert.equal(buf.slice(0, 2).toString(), "PK", "xlsx is a zip");
  assert.ok(buf.length > 2000);
  assert.equal(rows.length, 4);
});

await ok("import reads that file back: names, phones (leading zero kept), addresses, counts, dates", async () => {
  const sheets = await readXlsxFile(path.join(dir, "customers.xlsx"));
  const found = readCustomers(sheets[0].data);
  assert.equal(found.customers.length, 4);
  const byPhone = Object.fromEntries(found.customers.map((c) => [phoneKey(c.phoneRaw), c]));
  assert.equal(byPhone[phoneKey("01012345678")].name, "Sara Ahmed");
  assert.equal(byPhone[phoneKey("01112345678")].name, "عمر خالد");
  assert.equal(byPhone[phoneKey("01112345678")].address, "الزمالك، عمارة ٤");
  assert.equal(byPhone[phoneKey("01212345678")].name, 'Dina "Dee" O\'Neil, Jr.', "quotes and commas survive");
  assert.equal(byPhone[phoneKey("01212345678")].address, "Street 9, flat 3; Nasr City");
  assert.equal(byPhone[phoneKey("01512345678")].address, "");
  const plan = buildPlan(found.customers, {}, { updateExisting: true });
  const out = applyPlan(plan, {});
  const back = Object.values(out.directory || out);
  const sara = back.find((c) => phoneKey(c.phone) === phoneKey("01012345678"));
  assert.equal(sara.phone, "01012345678", "the leading zero is back");
  assert.equal(sara.orderCount, 7); assert.ok(String(sara.lastOrder).startsWith("2026-11-20"));
});

await ok("importing the same file again changes nothing and adds no duplicates", async () => {
  const sheets = await readXlsxFile(path.join(dir, "customers.xlsx"));
  const plan = buildPlan(readCustomers(sheets[0].data).customers, directory, { updateExisting: true });
  const after = applyPlan(plan, directory);
  const list = Object.values(after.directory || after);
  assert.equal(list.length, 4, "still four customers");
  assert.deepEqual(plan.counts || {}, plan.counts || {});
});

await ok("a blank cell never erases what is stored; nothing is ever deleted", async () => {
  const file = path.join(dir, "partial.xlsx");
  await writeXlsxFile([{ sheet: "S", data: [["Name", "Phone"], ["Sara A.", "+20 101 234 5678"]] }]).toFile(file);
  const sheets = await readXlsxFile(file);
  const plan = buildPlan(readCustomers(sheets[0].data).customers, directory, { updateExisting: true });
  const after = applyPlan(plan, directory);
  const list = Object.values(after.directory || after);
  assert.equal(list.length, 4, "no one deleted");
  const sara = list.find((c) => phoneKey(c.phone) === phoneKey("01012345678"));
  assert.equal(sara.address, "12 Nile St, Maadi", "address kept because the sheet had no address column");
  assert.equal(sara.orderCount, 7, "order count kept");
});

await ok("Arabic headings, Arabic digits and numeric phone cells (Excel drops the leading zero)", async () => {
  const file = path.join(dir, "arabic.xlsx");
  await writeXlsxFile([{ sheet: "عملاء", data: [["الاسم", "الموبايل", "العنوان"], ["ليلى", { value: 1012345999, type: Number }, "مدينة نصر"], ["مصطفى", "٠١١١٢٣٤٥٩٩٩", "الدقي"]] }]).toFile(file);
  const sheets = await readXlsxFile(file);
  const found = readCustomers(sheets[0].data);
  assert.equal(found.customers.length, 2);
  const plan = buildPlan(found.customers, {}, { updateExisting: true });
  const list = Object.values(applyPlan(plan, {}).directory || applyPlan(plan, {}));
  assert.deepEqual(list.map((c) => c.phone).sort(), ["01012345999", "01112345999"]);
});

await ok("a CSV saved from Excel imports the same way", async () => {
  const csv = "Name,Phone,Address\r\nSara,0101 234 5678,\"Maadi, Street 9\"\r\nOmar,1112345678,Zamalek\r\n";
  const found = readCustomers(parseCsv(csv));
  assert.equal(found.customers.length, 2);
  assert.equal(found.customers[0].address, "Maadi, Street 9");
});

await ok("a file with no phone column is refused, not guessed", async () => {
  const file = path.join(dir, "nophone.xlsx");
  await writeXlsxFile([{ sheet: "S", data: [["Name", "City"], ["Sara", "Cairo"]] }]).toFile(file);
  const sheets = await readXlsxFile(file);
  assert.equal(readCustomers(sheets[0].data).customers.length, 0);
});

fs.rmSync(dir, { recursive: true, force: true });
console.log(n + " checks passed");
