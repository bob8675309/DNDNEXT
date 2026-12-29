import assert from "node:assert/strict";
import { normalizeClassProgression } from "../lib/5etoolsSpellMetadata.mjs";

// Research only: enrich the observed four-part object reference without
// flattening its source identity or subclass-acquisition flag. Do not import
// this helper from the application or the controlled catalogue importer.
export function normalizeWrappedClassFeatureReferences(classEntry, sourceFile) {
  assert.ok(classEntry && typeof classEntry.name === "string" && typeof classEntry.source === "string");
  assert.ok(Array.isArray(classEntry.classFeatures));
  const classFeatures = classEntry.classFeatures.map(feature => {
    if (!feature || typeof feature !== "object" || !Object.hasOwn(feature, "classFeature")) return feature;
    assert.equal(typeof feature.classFeature, "string", "Wrapped feature must contain a reference string");
    const parts = feature.classFeature.split("|");
    assert.equal(parts.length, 4, "Unsupported wrapped reference shape");
    const [name, className, source, levelText] = parts;
    assert.ok(name && name === name.trim(), "Missing or untrimmed feature name");
    assert.equal(className, classEntry.name, "Wrapped feature class mismatch");
    assert.equal(source, classEntry.source, "Wrapped feature source mismatch");
    assert.match(levelText, /^(?:[1-9]|1[0-9]|20)$/, "Invalid wrapped feature level");
    const level = Number(levelText);
    for (const key of ["level", "classLevel"]) {
      if (Object.hasOwn(feature, key)) assert.equal(feature[key], level, `Conflicting ${key}`);
    }
    if (Object.hasOwn(feature, "name")) assert.equal(feature.name, name, "Conflicting feature name");
    return { ...feature, name, level };
  });
  return normalizeClassProgression({ ...classEntry, classFeatures }, sourceFile);
}
