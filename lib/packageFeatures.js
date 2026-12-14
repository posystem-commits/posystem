import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { FEATURE_KEYS, PACKAGES, SEED_DEFAULTS, normalizeMatrix, terminalFlags } from "@/lib/packageModules";

export { FEATURE_KEYS, PACKAGES };

// Returns { basic: {stockRecipes: true, ...}, standard: {...}, premium: {...} } — every key present for every package.
export async function getPackageMatrix() {
  const { data, error } = await supabaseAdmin().from("package_features").select("package, feature_key, enabled");
  if (error) throw new Error(error.message);

  const stored = {};
  for (const row of data) {
    stored[row.package] = stored[row.package] || {};
    stored[row.package][row.feature_key] = row.enabled;
  }

  const matrix = {};
  for (const pkg of PACKAGES) {
    const flags = {};
    for (const { key } of FEATURE_KEYS) {
      flags[key] = key in (stored[pkg] || {}) ? !!stored[pkg][key] : SEED_DEFAULTS[pkg].includes(key);
    }
    matrix[pkg] = normalizeMatrix(flags);
  }
  return matrix;
}

export async function setPackageMatrix(matrix) {
  const rows = [];
  for (const pkg of PACKAGES) {
    const flags = normalizeMatrix(Object.fromEntries(FEATURE_KEYS.map(({ key }) => [key, !!matrix?.[pkg]?.[key]])));
    for (const { key } of FEATURE_KEYS) {
      rows.push({ package: pkg, feature_key: key, enabled: flags[key] });
    }
  }
  const { error } = await supabaseAdmin().from("package_features").upsert(rows, { onConflict: "package,feature_key" });
  if (error) throw new Error(error.message);
}

// What a single tenant's terminal is actually allowed to use — resolves their package against
// the current matrix. Used by app/api/pos/[tenantId]/status.
export async function getFeaturesForPackage(pkg) {
  const matrix = await getPackageMatrix();
  return terminalFlags(matrix[pkg] || matrix.basic);
}
