// Data-safety check for a release: the app must read and write exactly the same stored records as before.
//   node scripts/check-storage-keys.js [baseRef]      (default: main)
// Fails if a record name was added, renamed or dropped in src/pos.jsx, so no restaurant's saved data (colours, themes,
// settings, receipts, customers ...) can be orphaned or overwritten by a release.
const { execSync } = require("child_process");
const fs = require("fs");
const base = process.argv[2] || "main";
const before = execSync(`git show ${base}:src/pos.jsx`, { maxBuffer: 1 << 28 }).toString();
const after = fs.readFileSync("src/pos.jsx", "utf8");
const keys = (s) => {
  const o = new Set();
  for (const m of s.matchAll(/(?:syncSet|storage\.(?:set|get|delete|list|getMany|getIfChanged))\(\s*[`"']([A-Za-z0-9_:-]+)/g)) o.add(m[1]);
  for (const m of s.matchAll(/localStorage\.(?:get|set|remove)Item\(\s*[`"']([A-Za-z0-9_:-]+)/g)) o.add("localStorage:" + m[1]);
  return o;
};
const kb = keys(before), ka = keys(after);
const added = [...ka].filter((k) => !kb.has(k)), dropped = [...kb].filter((k) => !ka.has(k));
console.log(`stored records used: before ${kb.size}, after ${ka.size}`);
if (added.length || dropped.length) { console.log("ADDED:", added.join(", ") || "-", " DROPPED:", dropped.join(", ") || "-"); process.exit(1); }
console.log("OK: the same stored records, none added, renamed or dropped.");
