import { useEffect, useMemo, useState } from "react";
import { c33ProfileCandidate } from "../utils/c33ProfileCandidate";
import { SIZE_OPTIONS } from "../utils/characterCreation";
import { buildFoundationSourceChoiceGroups } from "../utils/playerForgeSourceChoices";
import { speciesFixedLanguages, speciesHasSourceLanguageRule } from "../utils/speciesPresentation";
import NpcForgeAbilityStep from "./NpcForgeAbilityStep";
import NpcForgeClassCatalog from "./NpcForgeClassCatalog";
import NpcForgeClassFeatureDock from "./NpcForgeClassFeatureDock";
import NpcForgeContextPanel from "./NpcForgeContextPanel";
import NpcForgeReviewPanel from "./NpcForgeReviewPanel";
import NpcForgeSourceChoiceFields from "./NpcForgeSourceChoiceFields";
import NpcForgeSpeciesBonusPanel from "./NpcForgeSpeciesBonusPanel";
import NpcForgeSpellStep from "./NpcForgeSpellStep";
import NpcForgeTrainingStep from "./NpcForgeTrainingStep";
import { CatalogList } from "./NpcForgeCoreSupport";
import { useNpcForgeSourceChoices } from "./NpcForgeSourceChoiceContext";

function playerSpeciesRows(rows = [], playerMode = false) {
  if (!playerMode) return rows;
  return rows.filter((row) => {
    const name = String(row?.name || "").trim();
    const source = String(row?.source || "").trim().toUpperCase();
    return !/^human\s*\(/i.test(name) || source === "GRIMHOLLOWPG24";
  });
}

function choiceSlug(value = "") {
  return String(value || "").trim().toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function playerFoundationGroups({ selectedSpecies, selectedBackground, selectedClass, toolRows }) {
  if (!selectedSpecies) return [];
  const fixedLanguages = speciesFixedLanguages(selectedSpecies);
  const hasSourceLanguageRule = speciesHasSourceLanguageRule(selectedSpecies);
  const groups = buildFoundationSourceChoiceGroups({ selectedSpecies, selectedBackground, selectedClass, toolRows })
    .filter((group) => group.id !== "origin-standard-languages" || (!fixedLanguages.length && !hasSourceLanguageRule));
  if (!fixedLanguages.length) return groups;
  return [{
    id: `species-fixed-languages-${choiceSlug(selectedSpecies.id || selectedSpecies.name)}`,
    ownerType: "species",
    ownerKey: String(selectedSpecies.id || selectedSpecies.name || "species"),
    label: "Languages",
    source: selectedSpecies.source || "Campaign",
    placement: "species",
    level: 1,
    helper: "These languages are granted directly by the selected species source.",
    fields: [{
      id: "fixed-languages",
      label: "Source languages",
      kind: "language",
      count: fixedLanguages.length,
      required: true,
      autoSelect: true,
      options: fixedLanguages.map((label) => ({ key: choiceSlug(label), value: label, label, source: selectedSpecies.source || "Campaign", kind: "language" })),
    }],
  }, ...groups];
}

export default function NpcForgeStepContent({ controller }) {
  const {
    step, stepKey, catalogError, loadingCatalogs, speciesOptions, speciesQuery, setSpeciesQuery, filteredSpecies, draft, chooseSpecies, selectedSpecies, patch,
    backgroundOptions, backgroundQuery, setBackgroundQuery, filteredBackgrounds, chooseBackground, classQuery, setClassQuery, filteredClasses,
    chooseClass, proficiencyBonus, classHitDie, dynamicHp, rolls, allocation, selectedRollId, finalAbilities, featOptions, setAbilityMethod,
    rerollScores, allocateRoll, setSelectedRollId, setAbility, setSpeciesBonus, toggleSpeciesPlusOne, setDetail, playerMode, backgroundSkills,
    classSkillConfig, selectedClass, toggleClassSkill, toggleExpertise, setProfession, spellModel, setSpellModel, spellRows, setSpellRows,
    selectedSubclass, generateName, assetSummary, setPortraitPickerOpen, tagInput, setTagInput, addTag, locations, storyWorldLocation, generateStory,
    featQuery, setFeatQuery, featToAdd, setFeatToAdd, filteredFeats, addFeat, createPayload, selectedBackground, selectedBackgroundFeat,
    speciesBonusFeat, selectedSkillKeys, selectedTrainedProfessions, titleForSkill, sourceLabel, editStep, detail, backgroundMechanicDetails,
    backgroundFeatOptions, toggleBackgroundSkill, selectedSkill, selectedProfession, baseAbilities, toolRows, backgroundExpandedSpellNames,
  } = controller;
  const visibleSpeciesOptions = playerSpeciesRows(speciesOptions, playerMode);
  const visibleFilteredSpecies = playerSpeciesRows(filteredSpecies, playerMode);
  const { registerGroups } = useNpcForgeSourceChoices();
  const [classFeatureDetail, setClassFeatureDetail] = useState(null);
  const [subclassCodexDetail, setSubclassCodexDetail] = useState(null);
  const foundationGroups = useMemo(() => playerMode
    ? playerFoundationGroups({ selectedSpecies, selectedBackground, selectedClass, toolRows })
    : [], [playerMode, selectedSpecies, selectedBackground, selectedClass, toolRows]);
  useEffect(() => { registerGroups(foundationGroups, !loadingCatalogs); }, [foundationGroups, loadingCatalogs, registerGroups]);
  useEffect(() => {
    setClassFeatureDetail(null);
    setSubclassCodexDetail(null);
  }, [selectedClass?.id, selectedClass?.class_key]);
  useEffect(() => {
    setClassFeatureDetail(null);
    if (stepKey !== "class") setSubclassCodexDetail(null);
  }, [stepKey]);

  return <div className={`npc-forge-body npc-forge-step-${step} npc-forge-step-${stepKey} ${playerMode ? "is-player-mode" : "is-npc-mode"}`}>
    <section className="npc-forge-workspace">
      {catalogError ? <div className="npc-forge-catalog-warning">{catalogError}</div> : null}
      {stepKey === "species" ? <div className="npc-forge-section"><CatalogList label="Species" query={speciesQuery} onQuery={setSpeciesQuery} rows={visibleFilteredSpecies} selectedId={draft.speciesOptionId} onSelect={chooseSpecies} emptyText="No species match this search." helperText="Choose ancestry and innate traits" availabilityText={loadingCatalogs ? "Loading source catalog…" : `${visibleSpeciesOptions.length} species available`} />{!playerMode ? <div className="npc-forge-form-grid mt-3">{!playerMode && selectedSpecies?.lineages?.length ? <label><span>Lineage / ancestry</span><select value={draft.lineage} onChange={(event) => patch({ lineage: event.target.value })}><option value="">Choose lineage</option>{selectedSpecies.lineages.map((lineage) => <option key={lineage}>{lineage}</option>)}</select></label> : null}<label><span>Size</span><select value={draft.size} onChange={(event) => patch({ size: event.target.value })}><option value="">Species default</option>{SIZE_OPTIONS.map((option) => <option key={option.key} value={option.key}>{option.label}</option>)}</select></label><label className="wide"><span>Languages</span><input value={draft.languagesText} onChange={(event) => patch({ languagesText: event.target.value })} /></label></div> : null}{playerMode ? <NpcForgeSourceChoiceFields placement="species" title="Languages and source-required species choices" /> : null}</div> : null}
      {stepKey === "background" ? <div className="npc-forge-section"><div className="npc-forge-section-heading"><div><span>Background</span><h3>Choose a formative background</h3></div><p>{backgroundOptions.length} backgrounds available.</p></div><CatalogList label="Backgrounds" query={backgroundQuery} onQuery={setBackgroundQuery} rows={filteredBackgrounds} selectedId={draft.backgroundOptionId} onSelect={chooseBackground} emptyText="No backgrounds match this search." />{!playerMode ? <div className="npc-forge-workspace-note mt-3">Background features, feat choices, tool/language choices, and expanded spells are source-owned rather than free text. Background skill grants are explained here and any variable skill choice is completed later in Training → Skills &amp; Proficiencies.</div> : null}{playerMode ? <NpcForgeSourceChoiceFields placement="background" title="Background tools, languages, and source-required choices" /> : null}</div> : null}
      {stepKey === "class" ? <div className="npc-forge-section npc-forge-class-selection"><div className="npc-forge-section-heading"><div><span>Class</span><h3>Adventuring progression</h3></div><p>Preferred 2024 versions appear first. Read class features here; persistent feature choices are completed in Training.</p></div>{!playerMode ? <div className="npc-forge-level-row"><label><span>Level</span><input type="number" min="1" max="20" value={draft.level} onChange={(event) => patch({ level: Math.max(1, Math.min(20, Number(event.target.value) || 1)), spellSelections: {} })} /></label><div><span>Proficiency bonus</span><strong>+{proficiencyBonus(draft.level)}</strong></div><div><span>Hit Dice</span><strong>{draft.level}d{classHitDie}</strong></div><div><span>Expected HP</span><strong>{dynamicHp}</strong></div></div> : null}<NpcForgeClassCatalog query={classQuery} onQuery={setClassQuery} rows={filteredClasses} selectedId={draft.classOptionId} onSelect={chooseClass} emptyText="No classes match this search." /><NpcForgeClassFeatureDock panelRole="codex" detail={subclassCodexDetail} selectedClass={selectedClass} onFeatureDetail={setClassFeatureDetail} /></div> : null}
      {stepKey === "abilities" ? <NpcForgeAbilityStep draft={draft} selectedClass={selectedClass} selectedSpecies={selectedSpecies} rolls={rolls} allocation={allocation} selectedRollId={selectedRollId} finalAbilities={finalAbilities} featOptions={featOptions} onPatch={patch} onMethod={setAbilityMethod} onReroll={rerollScores} onAllocate={allocateRoll} onSelectRoll={setSelectedRollId} onSetAbility={setAbility} onSetSpeciesBonus={setSpeciesBonus} onToggleSpeciesPlusOne={toggleSpeciesPlusOne} onDetail={setDetail} /> : null}
      {stepKey === "training" ? <NpcForgeTrainingStep playerMode={playerMode} backgroundSkills={backgroundSkills} backgroundSkillChoices={backgroundMechanicDetails?.skillChoices || []} backgroundSkillSelections={draft.backgroundSkillChoices || {}} onToggleBackgroundSkill={toggleBackgroundSkill} classSkillConfig={classSkillConfig} selectedClass={selectedClass} selectedClassSkills={draft.selectedClassSkills} professions={draft.professions} titleForSkill={titleForSkill} onToggleClassSkill={toggleClassSkill} onToggleExpertise={toggleExpertise} expertiseSkills={draft.expertiseSkills} onSetProfession={setProfession} onDetail={setDetail} /> : null}
      {stepKey === "spells" ? <NpcForgeSpellStep selectedClass={selectedClass} selectedSubclass={selectedSubclass} level={draft.level} selections={draft.spellSelections} expandedSpellNames={backgroundExpandedSpellNames || []} finalAbilities={finalAbilities} onChange={(spellSelections) => patch({ spellSelections })} onModelChange={setSpellModel} onSpellRowsChange={setSpellRows} onReferenceDetail={setClassFeatureDetail} /> : null}
      {stepKey === "identity" ? <div className="npc-forge-section"><div className="npc-forge-section-heading"><div><span>{playerMode ? "Identity" : "Identity & placement"}</span><h3>Name and define the character</h3></div><p>Class, subclass, and permanent feature choices can inform a title, affiliation, and character concept.</p></div>{!playerMode ? <div className="npc-forge-choice-grid two"><button type="button" className={`npc-forge-choice ${draft.kind === "npc" ? "is-active" : ""}`} onClick={() => patch({ kind: "npc", storefrontEnabled: false })}><strong>NPC</strong></button><button type="button" className={`npc-forge-choice ${draft.kind === "merchant" ? "is-active" : ""}`} onClick={() => patch({ kind: "merchant", storefrontEnabled: true })}><strong>Merchant</strong></button></div> : null}<div className="npc-forge-form-grid mt-3"><label className="wide"><span>Name *</span><div className="npc-forge-name-row"><input value={draft.name} onChange={(event) => patch({ name: event.target.value })} /><button type="button" onClick={generateName}>Generate for {selectedSpecies?.name || "species"}</button></div></label><label><span>Role / title *</span><input value={draft.role} onChange={(event) => patch({ role: event.target.value })} placeholder={selectedSubclass?.name || selectedClass?.class_name || "Adventurer"} /></label><label><span>Affiliation</span><input value={draft.affiliation} onChange={(event) => patch({ affiliation: event.target.value })} /></label></div><div className="npc-forge-subheading mt-4">Portrait & map identity</div><div className="npc-forge-identity-art">{draft.portraitUrl ? <img src={draft.portraitUrl} alt="Selected character portrait" /> : <div className="npc-forge-identity-art-empty">Choose a portrait</div>}<div><strong>{draft.portraitName || "Portrait required"}</strong><span>{assetSummary(draft.spriteAsset)}</span><small>This portrait can receive a matching sprite later without changing the character.</small><button type="button" onClick={() => setPortraitPickerOpen(true)}>{draft.portraitLibraryId ? "Change portrait" : "Choose portrait"}</button></div></div>{!playerMode ? <><div className="npc-forge-subheading mt-4">Roster tags</div><div className="npc-forge-add-row"><input value={tagInput} onChange={(event) => setTagInput(event.target.value)} /><button type="button" onClick={addTag}>Add</button></div><div className="npc-forge-subheading mt-4">Placement</div><select value={draft.locationId} onChange={(event) => patch({ locationId: event.target.value })}><option value="">Not listed</option>{locations.map((location) => <option key={location.id} value={location.id}>{location.name}</option>)}</select></> : <div className="npc-forge-workspace-note mt-4">Players do not assign tags or map placement. Class, species, background, and trained-profession tags are derived automatically; reputation and faction tags are earned during play.</div>}</div> : null}
      {stepKey === "story" ? <div className="npc-forge-section"><div className="npc-forge-section-heading"><div><span>Story</span><h3>Campaign hooks and characterization</h3></div><div className="npc-forge-story-actions"><button type="button" onClick={generateStory}>{playerMode ? "Generate character story & world fit" : "Generate NPC story & world fit"}</button></div></div>{storyWorldLocation ? <div className="npc-forge-world-fit"><strong>World fit: {storyWorldLocation}</strong></div> : null}<div className="npc-forge-form-grid"><label className="wide"><span>Description</span><textarea rows={3} value={draft.description} onChange={(event) => patch({ description: event.target.value })} /></label><label className="wide"><span>Appearance</span><textarea rows={3} value={draft.appearance} onChange={(event) => patch({ appearance: event.target.value })} /></label><label className="wide"><span>Background narrative</span><textarea rows={4} value={draft.backgroundNarrative} onChange={(event) => patch({ backgroundNarrative: event.target.value })} /></label><label><span>Motivation</span><textarea rows={3} value={draft.motivation} onChange={(event) => patch({ motivation: event.target.value })} /></label><label><span>Personality traits</span><textarea rows={3} value={draft.personalityTraits} onChange={(event) => patch({ personalityTraits: event.target.value })} /></label><label><span>Ideals</span><textarea rows={3} value={draft.ideals} onChange={(event) => patch({ ideals: event.target.value })} /></label><label><span>Bonds</span><textarea rows={3} value={draft.bonds} onChange={(event) => patch({ bonds: event.target.value })} /></label><label><span>Flaws</span><textarea rows={3} value={draft.flaws} onChange={(event) => patch({ flaws: event.target.value })} /></label><label><span>Quirk</span><textarea rows={2} value={draft.quirk} onChange={(event) => patch({ quirk: event.target.value })} /></label><label><span>Mannerism</span><textarea rows={2} value={draft.mannerism} onChange={(event) => patch({ mannerism: event.target.value })} /></label><label><span>Voice</span><textarea rows={2} value={draft.voice} onChange={(event) => patch({ voice: event.target.value })} /></label><label className="wide"><span>{playerMode && c33ProfileCandidate ? "Private backstory (creator and GM only)" : "Secret"}</span><textarea rows={3} maxLength={playerMode && c33ProfileCandidate ? 16000 : undefined} value={draft.secret} onChange={(event) => patch({ secret: event.target.value })} />{playerMode && c33ProfileCandidate ? <small>The GM and the original creator with current edit access can read this after creation.</small> : null}</label>{!playerMode ? <><label className="wide"><span>Attacks & actions</span><textarea rows={3} value={draft.attacks} onChange={(event) => patch({ attacks: event.target.value })} /></label><label className="wide"><span>Equipment</span><textarea rows={2} value={draft.equipment} onChange={(event) => patch({ equipment: event.target.value })} /></label></> : null}</div>{!playerMode ? <><div className="npc-forge-subheading mt-4">Additional feats</div><input className="npc-forge-search mb-2" value={featQuery} onChange={(event) => setFeatQuery(event.target.value)} placeholder="Search imported feats…" /><div className="npc-forge-add-row"><select value={featToAdd} onChange={(event) => setFeatToAdd(event.target.value)}><option value="">Choose feat</option>{filteredFeats.map((feat) => <option key={feat.id} value={feat.id}>{feat.name} • {sourceLabel(feat.source)}</option>)}</select><button type="button" onClick={addFeat} disabled={!featToAdd}>Add</button></div></> : null}</div> : null}
      {stepKey === "review" ? <NpcForgeReviewPanel playerMode={playerMode} draft={draft} createPayload={createPayload} selectedSpecies={selectedSpecies} selectedBackground={selectedBackground} selectedClass={selectedClass} selectedSubclass={selectedSubclass} selectedBackgroundFeat={selectedBackgroundFeat} speciesBonusFeat={speciesBonusFeat} selectedSkillKeys={selectedSkillKeys} selectedClassSkills={draft.selectedClassSkills} backgroundSkills={backgroundSkills} selectedTrainedProfessions={selectedTrainedProfessions} spellRows={spellRows} spellSelections={draft.spellSelections} spellModel={spellModel} finalAbilities={finalAbilities} proficiencyBonus={proficiencyBonus(draft.level)} dynamicHp={dynamicHp} classHitDie={classHitDie} titleForSkill={titleForSkill} sourceLabel={sourceLabel} assetSummary={assetSummary} onEdit={editStep} /> : null}
      <NpcForgeClassFeatureDock panelRole="feature" detail={classFeatureDetail} selectedClass={selectedClass} />
    </section>
    <aside className="npc-forge-preview npc-forge-context-panel"><NpcForgeContextPanel playerMode={playerMode} step={step} stepKey={stepKey} detail={detail} selectedSpecies={selectedSpecies} selectedBackground={selectedBackground} backgroundMechanicDetails={backgroundMechanicDetails} selectedBackgroundFeat={selectedBackgroundFeat} backgroundFeatOptions={backgroundFeatOptions} backgroundSkillSelections={draft.backgroundSkillChoices || {}} onToggleBackgroundSkill={toggleBackgroundSkill} onSelectBackgroundFeat={(id) => patch({ backgroundFeatId: id })} selectedClass={selectedClass} selectedSkill={selectedSkill} selectedProfession={selectedProfession} rolls={rolls} allocation={allocation} finalAbilities={finalAbilities} draft={{ ...draft, baseAbilities }} onPatch={patch} onFeatureDetail={setClassFeatureDetail} onSubclassDetail={setSubclassCodexDetail} />{stepKey === "abilities" ? <NpcForgeSpeciesBonusPanel draft={draft} selectedSpecies={selectedSpecies} featOptions={featOptions} onSetSpeciesBonus={setSpeciesBonus} onToggleSpeciesPlusOne={toggleSpeciesPlusOne} /> : null}</aside>
  </div>;
}
