import { enchantingWeaponFamily, enchantingDamageTypes } from "./enchanting.js";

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

// The sole "sword" family is portable to any weapon. Other constraints
// remain independent. The caller has already checked the category.
export function baseAllowsVariant(base, variant) {
  if (!base) return false;
  const {weaponFamily, damageType, armorWeight} = variant.requires || {};
  const item = {name:base.name || base.item_name, payload:base, raw:base.card_payload};
  if (weaponFamily?.length && !(weaponFamily.length === 1 && weaponFamily[0] === "sword")) {
    const family = enchantingWeaponFamily(item);
    if (!family || !weaponFamily.includes(family)) return false;
  }
  if (damageType?.length) {
    const types = enchantingDamageTypes({payload:{
      dmgType:base.dmgType ?? base.damageType ?? base.damage_type ?? base.card_payload?.dmgType,
      damage_text:base.damageText
    }});
    if (!damageType.some(type => types.includes(type))) return false;
  }
  if (armorWeight?.length) {
    const code = String(base.__cls?.rawType || base.type || base.item_type || "").split("|")[0].toUpperCase();
    const weight = ({LA:"light", MA:"medium", HA:"heavy"})[code] ||
      String(base.armorWeight || base.armor_weight || "").toLowerCase();
    if (!armorWeight.includes(weight)) return false;
  }
  return true;
}
