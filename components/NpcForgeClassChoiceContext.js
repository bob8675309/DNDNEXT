import { createContext, useContext } from "react";
import { normalized } from "../utils/classFeatureChoiceConstants";
import { normalizeSubclassName } from "../utils/classes/subclassCompatibility";
import { normalizeSkillKey } from "../utils/npcForgeCatalog";
import { selectedSourceChoiceOptions } from "../utils/playerForgeSourceChoices";
import { speciesSkillChoicesFromState } from "./NpcForgeSpeciesChoiceContext";
import {
  activeClassFeatureGroups,
  classFeatureGroupsComplete,
  normalizeClassFeatureSelections,
  selectedClassFeatureOptions,
  serializeClassFeatureChoices,
} from "../utils/classFeatureChoices";

export const EMPTY_CLASS_CHOICE_STATE = Object.freeze({
  classId: "",
  classKey: "",
  className: "",
  classSource: "",
  level: 1,
  options: Object.freeze([]),
  catalogReady: false,
  selectedKey: "",
  featureGroups: Object.freeze([]),
  featureSelections: Object.freeze({}),
  featureCatalogReady: false,
});

export function eligibleSubclassOptions(state = EMPTY_CLASS_CHOICE_STATE) {
  return (state.options || []).filter((option) => Number(option.firstLevel || 1) <= Number(state.level || 1));
}

export function selectedSubclassOption(state = EMPTY_CLASS_CHOICE_STATE) {
  return eligibleSubclassOptions(state).find((option) => option.key === state.selectedKey) || null;
}

export function forgeProficientSkillKeys(skills, speciesState, sourceState) {
  return [...new Set([
    ...Object.keys(skills || {}).filter((key) => skills[key]?.proficient),
    ...speciesSkillChoicesFromState(speciesState).map((entry) => entry.value),
    ...selectedSourceChoiceOptions(sourceState?.groups, sourceState?.selections)
      .filter((entry) => entry.kind === "skill" || entry.fieldKind === "skill").map((entry) => entry.value),
  ].map(normalizeSkillKey).filter(Boolean))].sort();
}

export function projectClassFeatureChoices(state, groups = []) {
  const retained = state.retainedFeatureSelections ?? state.featureSelections ?? {};
  const subclass = selectedSubclassOption(state);
  const subclassNames = new Set([subclass?.name, subclass?.shortName].filter(Boolean).map(normalizeSubclassName));
  const activeGroups = groups.filter((group) => Number(group.level || 1) <= state.level &&
    (!group.subclassName || subclassNames.has(normalizeSubclassName(group.subclassName))));
  const proficientSkills = new Set(state.expertiseSkillKeys);
  const eligibleGroups = activeGroups.map((group) => ({
    ...group, options: group.options.filter((option) => Number(option.minLevel || 1) <= state.level &&
      (group.kind !== "expertise" || state.expertiseSkillKeys == null || proficientSkills.has(normalizeSkillKey(option.name)))),
  }));
  const selections = normalizeClassFeatureSelections(eligibleGroups, retained);
  // A removed prerequisite can deactivate another selection in the same pass.
  while (true) {
    const selected = selectedClassFeatureOptions(eligibleGroups, selections);
    const names = new Set(selected.map((option) => normalized(option.name)));
    const unavailable = selected.filter((option) => option.requires && !names.has(normalized(option.requires)));
    if (!unavailable.length) break;
    for (const { groupId, key } of unavailable) selections[groupId] = selections[groupId].filter((selectedKey) => selectedKey !== key);
  }
  return {
    ...state,
    featureGroups: activeGroups,
    featureSelections: selections,
    retainedFeatureSelections: retained,
  };
}

export function classChoiceStateRequiresSelection(state = EMPTY_CLASS_CHOICE_STATE) {
  return eligibleSubclassOptions(state).length > 0;
}

export function classFeatureChoiceStateRequiresSelection(state = EMPTY_CLASS_CHOICE_STATE, placement = "class") {
  return activeClassFeatureGroups(state.featureGroups || [], state.featureSelections || {})
    .filter((group) => (group.placement || "class") === placement)
    .some((group) => group.required && Number(group.count || 0) > 0);
}

export function classStepChoiceStateComplete(state = EMPTY_CLASS_CHOICE_STATE) {
  if (!state.catalogReady || !state.featureCatalogReady) return false;
  return !classChoiceStateRequiresSelection(state) || Boolean(selectedSubclassOption(state));
}

export function trainingClassChoiceStateComplete(state = EMPTY_CLASS_CHOICE_STATE) {
  if (!state.featureCatalogReady) return false;
  return classFeatureGroupsComplete(state.featureGroups || [], state.featureSelections || {}, "training")
    && classFeatureGroupsComplete(state.featureGroups || [], state.featureSelections || {}, "class");
}

export function spellsClassChoiceStateComplete(state = EMPTY_CLASS_CHOICE_STATE) {
  if (!state.featureCatalogReady) return false;
  return classFeatureGroupsComplete(state.featureGroups || [], state.featureSelections || {}, "spells");
}

export function classChoiceStateComplete(state = EMPTY_CLASS_CHOICE_STATE) {
  if (!state.catalogReady || !state.featureCatalogReady) return false;
  const subclassComplete = !classChoiceStateRequiresSelection(state) || Boolean(selectedSubclassOption(state));
  return subclassComplete && classFeatureGroupsComplete(state.featureGroups || [], state.featureSelections || {});
}

export function classChoiceSelectionSummary(state = EMPTY_CLASS_CHOICE_STATE) {
  return selectedClassFeatureOptions(state.featureGroups || [], state.featureSelections || {});
}

export function serializeClassChoiceState(state = EMPTY_CLASS_CHOICE_STATE) {
  return serializeClassFeatureChoices(state.featureGroups || [], state.featureSelections || {});
}

export function normalizedClassFeatureChoiceState(groups = [], selections = {}) {
  return normalizeClassFeatureSelections(groups, selections);
}

export const NpcForgeClassChoiceContext = createContext({
  state: EMPTY_CLASS_CHOICE_STATE,
  registerClass: () => {},
  selectSubclass: () => {},
  registerFeatureGroups: () => {},
  registerExpertiseSkills: () => {},
  toggleFeatureOption: () => {},
});

export function useNpcForgeClassChoice() {
  return useContext(NpcForgeClassChoiceContext);
}
