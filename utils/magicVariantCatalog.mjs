import { variantBaseRequirements } from "./enchanting.js";

const looksVariant = (v) =>
  v && typeof v === "object" && (
    v.name || v.effects || v.delta || v.mod || v.entries || v.item_description ||
    v.bonusWeapon || v.bonusAc || v.bonusShield || v.bonusSpellAttack || v.bonusSpellSaveDc
  );

function collectVariants(node) {
  const out = [];
  if (!node) return out;
  if (Array.isArray(node)) {
    for (const v of node) out.push(...collectVariants(v));
    return out;
  }
  if (typeof node === "object") {
    if (looksVariant(node)) out.push(node);
    else if (Array.isArray(node.items)) out.push(...collectVariants(node.items));
    else {
      for (const [k, v] of Object.entries(node)) {
        const kids = collectVariants(v);
        for (const child of kids) {
          out.push(child.name ? child : {...child, name:k});
        }
      }
    }
  }
  return out;
}
export const packUrls = [
  "/items/magicvariants.json",
  "/items/magicvariants.hb-armor-shield.json",
  "/items/magicvariants.grim-hollow-pg24.json"
];

export async function loadVariantPacks(fetchPack = fetch) {
  const results = await Promise.all(packUrls.map(async url => {
    try {
      const response = await fetchPack(url);
      if (!response.ok) return null;
      const data = await response.json();
      const rows = collectVariants(data);
      if (!Array.isArray(rows) || !rows.length || rows.some(row => !row?.name?.trim() || (row.appliesTo != null && !Array.isArray(row.appliesTo)))) return null;
      return rows;
    } catch { return null; }
  }));
  const seen = new Set();
  const variants = results.flatMap(rows => rows ?? []).filter(row => {
    const key = String(row.key || "").trim().toLowerCase() ||
      row.name.trim().toLowerCase() + "::" + [...(row.appliesTo || [])].sort().join(",");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return {variants, unavailable:packUrls.filter((_, i) => !results[i])};
}

export function selectionIssue(variant, key, option, bonus) {
  if (!key) return "";
  if (!variant) return "Choose an available variant or clear this slot.";
  if (requiresPlus3(variant) && Number(bonus) < 3) return "This variant requires a +3 bonus.";
  if (variant.options?.length && !variant.options.some(value => String(value) === String(option))) {
    return "Choose an option for " + variant.name + ".";
  }
  return "";
}

export const requiresPlus3 = v => /\bvorpal\b/i.test(v && (v.key || v.name) || "");

// Category and enhancement checks remain with the builder.
export function baseAllowsVariant(base, variant) {
  return variantBaseRequirements(base, variant).ok;
}
