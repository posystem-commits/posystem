// Shared recipes on sold items: the same recipe is stored once, old orders keep working, nothing is ever lost.
//   node --no-warnings src/recipeBook.test.mjs
import assert from "node:assert/strict";
const R = await import("./recipeBook.js");

const burger = [{ ingredientId: "ing_bun", qty: 1 }, { ingredientId: "ing_patty", qty: 150 }];
const fries = [{ ingredientId: "ing_potato", qty: 200 }];

// the same recipe always gets the same reference; a different one gets a different reference
assert.equal(R.recipeRefOf(burger), R.recipeRefOf(burger.map((x) => ({ ...x }))));
assert.notEqual(R.recipeRefOf(burger), R.recipeRefOf(fries));
assert.notEqual(R.recipeRefOf(burger), R.recipeRefOf([{ ingredientId: "ing_bun", qty: 2 }, burger[1]]), "a changed quantity is a different recipe");
assert.notEqual(R.recipeRefOf(burger), R.recipeRefOf([burger[1], burger[0]]) , "order is kept exactly as saved");
// extra fields on a recipe line are ignored (only ingredient and quantity matter for stock)
assert.equal(R.recipeRefOf(burger), R.recipeRefOf(burger.map((x) => ({ ...x, unit: "g" }))));

// a dish with no ingredients keeps a plain empty copy; one with ingredients gets a reference and no copy
assert.deepEqual(R.recipeFieldsFor([]), { recipeSnapshot: [] });
assert.deepEqual(R.recipeFieldsFor(undefined), { recipeSnapshot: [] });
const f = R.recipeFieldsFor(burger);
assert.ok(typeof f.recipeRef === "string" && f.recipeRef.startsWith("r") && f.recipeSnapshot === undefined);
assert.ok(f.recipeRef.length < 16, "the reference is short");

// refs used by a receipt (old-format lines and empty-recipe lines have none)
const receipt = { items: [{ id: 1, recipeRef: R.recipeRefOf(burger) }, { id: 2, recipeRef: R.recipeRefOf(burger) }, { id: 3, recipeRef: R.recipeRefOf(fries) }, { id: 4, recipeSnapshot: burger }, { id: 5, recipeSnapshot: [] }] };
assert.deepEqual(R.refsOf(receipt).sort(), [R.recipeRefOf(burger), R.recipeRefOf(fries)].sort());
assert.deepEqual(R.refsOf({ items: [] }), []);
assert.deepEqual(R.refsOf({}), []);

// merging into the stored book only ever adds
const wanted = { [R.recipeRefOf(burger)]: burger, [R.recipeRefOf(fries)]: fries };
let m = R.mergeIntoBook(null, wanted);
assert.equal(m.changed, true);
assert.deepEqual(m.merged[R.recipeRefOf(burger)], burger);
assert.deepEqual(m.conflicts, []);
const again = R.mergeIntoBook(m.merged, wanted);
assert.equal(again.changed, false, "storing the same recipes again changes nothing");
const withOld = R.mergeIntoBook({ rOld: fries }, { [R.recipeRefOf(burger)]: burger });
assert.deepEqual(Object.keys(withOld.merged).sort(), ["rOld", R.recipeRefOf(burger)].sort(), "recipes already stored are kept");
// a stored reference holding a DIFFERENT recipe is never overwritten, and is reported
const clash = R.mergeIntoBook({ [R.recipeRefOf(burger)]: fries }, { [R.recipeRefOf(burger)]: burger });
assert.deepEqual(clash.conflicts, [R.recipeRefOf(burger)]);
assert.deepEqual(clash.merged[R.recipeRefOf(burger)], fries);
assert.equal(clash.changed, false);
// junk in storage is treated as an empty book
assert.equal(R.mergeIntoBook("nonsense", wanted).changed, true);
assert.equal(R.mergeIntoBook([1, 2], wanted).changed, true);

// finding a line's recipe
const book = m.merged;
assert.deepEqual(R.recipeOfItem({ recipeSnapshot: burger }, {}), { recipe: burger, kind: "own" }, "old orders use their own copy");
assert.deepEqual(R.recipeOfItem({ recipeSnapshot: [] }, {}), { recipe: [], kind: "own" });
assert.deepEqual(R.recipeOfItem({ recipeRef: R.recipeRefOf(fries) }, book), { recipe: fries, kind: "shared" });
assert.deepEqual(R.recipeOfItem({ recipeRef: "rNope" }, book), { recipe: null, kind: "missing" }, "an unknown reference is reported, never guessed");
assert.deepEqual(R.recipeOfItem({ recipeRef: R.recipeRefOf(fries) }, undefined), { recipe: null, kind: "missing" });
assert.deepEqual(R.recipeOfItem({ id: 9 }, book), { recipe: [], kind: "none" }, "a line that never had a recipe puts nothing back");
// when a line somehow has both, its own copy wins (it is the exact one)
assert.deepEqual(R.recipeOfItem({ recipeSnapshot: burger, recipeRef: R.recipeRefOf(fries) }, book).kind, "own");

// stripping the recipe fields from a line
assert.deepEqual(R.withoutRecipe({ id: 1, qty: 2, recipeRef: "rX", recipeSnapshot: [] }), { id: 1, qty: 2 });
assert.deepEqual(R.withoutRecipe(null), {});

// the point of it all: a month of sold lines gets much smaller
const lines = Array.from({ length: 1500 }, (_, i) => ({ id: i, name: "Dish", qty: 1, price: 50, note: "", ...(i % 2 ? { recipeSnapshot: burger } : { recipeSnapshot: fries }) }));
const before = JSON.stringify(lines).length;
const afterLines = lines.map((l) => ({ ...R.withoutRecipe(l), ...R.recipeFieldsFor(l.recipeSnapshot) }));
const after = JSON.stringify(afterLines).length + JSON.stringify(wanted).length;
assert.ok(after < before * 0.75, `smaller: ${before} -> ${after}`);
// ... and every line still finds exactly the recipe it was sold with
afterLines.forEach((l, i) => assert.deepEqual(R.recipeOfItem(l, book).recipe, lines[i].recipeSnapshot));

console.log("recipeBook: all checks pass");
