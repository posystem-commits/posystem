// Shared recipes for sold items.
//
// Every line of a saved order used to carry its own copy of the dish's ingredient list (`recipeSnapshot`), so the same
// list was stored thousands of times and made each month's receipts record much bigger (about 40% of Food Zone's).
// The copy exists so that cancelling or editing an order puts back exactly the stock that was taken when it was sold.
//
// New order lines now carry a short `recipeRef` instead, and each distinct recipe is stored ONCE in a small record per
// month ("recipe-book:YYYY-MM": { ref: [ {ingredientId, qty}, ... ] }). Old orders are left exactly as they are.
// The functions here are pure (no storage, no screen) so they can be tested on their own.

// 53-bit string hash (cyrb53): the same recipe always gives the same short reference on every device, so two tablets
// never need to agree on anything for the same recipe to be stored once.
const cyrb53 = (str) => {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
};

export const bookKey = (monthKey) => `recipe-book:${monthKey}`;

// Only the two fields that matter for stock, in the order they were saved.
const clean = (recipe) => (Array.isArray(recipe) ? recipe.map((r) => ({ ingredientId: r.ingredientId, qty: r.qty })) : []);
const same = (a, b) => JSON.stringify(clean(a)) === JSON.stringify(clean(b));
export const sameRecipe = same;
export const cleanRecipe = clean;
export const recipeRefOf = (recipe) => "r" + cyrb53(JSON.stringify(clean(recipe))).toString(36);

// The fields a new order line gets for its recipe. An empty recipe (a dish with no ingredients) needs no shared copy.
export const recipeFieldsFor = (recipe) => {
  const c = clean(recipe);
  return c.length === 0 ? { recipeSnapshot: [] } : { recipeRef: recipeRefOf(c) };
};

// An order line without either recipe field.
export const withoutRecipe = (item) => {
  const { recipeSnapshot, recipeRef, ...rest } = item || {};
  return rest;
};

// The shared recipes a receipt's lines point to.
export const refsOf = (receipt) => [...new Set((receipt?.items || []).map((it) => it.recipeRef).filter(Boolean))];

// Adds the wanted recipes to what is already stored. A recipe is only ever ADDED: a stored one is never changed.
// If a stored reference holds a different recipe (a hash collision, which should never happen), that reference is
// returned in `conflicts` and the caller keeps the full copy on the order line instead.
export const mergeIntoBook = (stored, wanted) => {
  const book = stored && typeof stored === "object" && !Array.isArray(stored) ? stored : {};
  const merged = { ...book };
  const conflicts = [];
  let changed = false;
  for (const [ref, recipe] of Object.entries(wanted || {})) {
    if (merged[ref] === undefined) {
      merged[ref] = clean(recipe);
      changed = true;
    } else if (!same(merged[ref], recipe)) conflicts.push(ref);
  }
  return { merged, changed, conflicts };
};

// What a line's recipe is, for putting stock back: its own copy (old orders), else the shared one, else unknown.
//   { recipe, kind: "own" | "shared" | "none" | "missing" }
// "none" = the line never had a recipe (nothing to put back). "missing" = it points at a shared recipe nobody can find.
export const recipeOfItem = (item, book) => {
  if (Array.isArray(item?.recipeSnapshot)) return { recipe: item.recipeSnapshot, kind: "own" };
  if (item?.recipeRef) {
    const found = book?.[item.recipeRef];
    return Array.isArray(found) ? { recipe: found, kind: "shared" } : { recipe: null, kind: "missing" };
  }
  return { recipe: [], kind: "none" };
};
