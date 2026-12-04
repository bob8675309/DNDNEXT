import NewNpcModalV3, { payloadWithSourceChoices } from "../../components/NewNpcModalV3";
import { buildCharacterSheetFromDraft } from "../../utils/characterCreation";
import { trainingClassChoiceStateComplete } from "../../components/NpcForgeClassChoiceContext";
import { createRoot } from "react-dom/client";
import NpcForgeAbilityStep from "../../components/NpcForgeAbilityStep";
import { NpcForgeControllerProvider } from "../../components/NpcForgeControllerContext";
import NpcForgeAbilityContextCard from "../../components/NpcForgeAbilityContextCard";
import NpcForgeReviewPanel from "../../components/NpcForgeReviewPanel";
import NpcForgeSpeciesBonusPanel from "../../components/NpcForgeSpeciesBonusPanel";
import useNpcForgeController from "../../components/useNpcForgeController";
import { PLAYER_FORGE_DRAFT_STORAGE_KEY } from "../../utils/playerForgeDraftPersistence";
import "../../styles/character-forge-ability-dice-tray.css";

const scope = "ability-regression";
const storageKey = PLAYER_FORGE_DRAFT_STORAGE_KEY + ":" + scope;
if (!localStorage.getItem(storageKey)) {
  localStorage.setItem(storageKey, JSON.stringify({ version: 1, controller: {
    step: 3,
    draft: {
      name: "Mira Lantern",
      level: 3,
      classKey: "wizard",
      classOptionId: "ability-wizard",
      abilityMethod: "standard",
      baseAbilities: { str: 8, dex: 12, con: 13, int: 15, wis: 14, cha: 10 },
    },
  } }));
}

let queuedDice = [];
let nextId = 0;
window.queueForgeAbilityDice = (groups) => { queuedDice = groups; };

function withDice(method, action) {
  if (method !== "3d6" && method !== "4d6") return action();
  const dicePerGroup = method === "3d6" ? 3 : 4;
  if (queuedDice.length !== 6 || queuedDice.some((group) => group.length !== dicePerGroup)) {
    throw new Error("Expected six deterministic " + method + " dice groups");
  }
  // The production roller draws once more per group for its opaque ID.
  const draws = queuedDice.flatMap((group) => [...group.map((die) => (die - 0.5) / 6), ++nextId / 1000]);
  queuedDice = [];
  const originalRandom = Math.random;
  try {
    Math.random = () => {
      if (!draws.length) throw new Error("The Forge roller consumed an extra draw");
      return draws.shift();
    };
    action();
    if (draws.length) throw new Error("The Forge roller skipped a draw");
  } finally {
    Math.random = originalRandom;
  }
}

function AbilityFixture() {
  const mode = new URLSearchParams(location.search).get("mode") === "npc" ? "npc" : "player";
  const forge = useNpcForgeController({ show: true, mode, draftStorageScope: scope });
  const { draft, rolls, allocation, selectedRollId, finalAbilities, detail, selectedClass, createPayload } = forge;
  return <NpcForgeControllerProvider controller={forge}><main>
    <nav aria-label="Fixture step navigation">
      <button type="button" onClick={forge.handleBack}>Back</button>
      <button type="button" onClick={() => forge.editStep("abilities")}>Abilities</button>
      <button type="button" onClick={forge.handleReset}>Reset draft</button>
      <button type="button" onClick={() => forge.editStep("review")}>Review</button>
    </nav>
    <div aria-label="Fixture class selection">
      {forge.classOptions.filter((option) => option.id.startsWith("ability-")).map((option) => <button
        key={option.id} onClick={() => forge.chooseClass(option)}>{option.class_name}</button>)}
    </div>
    <div className="unified-player-character-forge">
      {forge.stepKey === "abilities" ? <NpcForgeAbilityStep
        {...{ draft, rolls, allocation, selectedRollId, finalAbilities }}
        onMethod={(method) => withDice(method, () => forge.setAbilityMethod(method))}
        onReroll={() => withDice(draft.abilityMethod, forge.rerollScores)}
        onAllocate={forge.allocateRoll}
        onSelectRoll={forge.setSelectedRollId}
        onSetAbility={forge.setAbility}
        onDetail={forge.setDetail}
      /> : null}
      {forge.stepKey === "review" ? <NpcForgeReviewPanel
        {...forge}
        selectedClassSkills={draft.selectedClassSkills}
        spellSelections={draft.spellSelections}
        proficiencyBonus={forge.proficiencyBonus(draft.level)}
        onEdit={forge.editStep}
      /> : null}
      <aside className="npc-forge-preview">
        <NpcForgeSpeciesBonusPanel draft={draft} onSetSpeciesBonus={forge.setSpeciesBonus}
          onToggleSpeciesPlusOne={forge.toggleSpeciesPlusOne} />
        <NpcForgeAbilityContextCard {...{ draft, finalAbilities, detail }} />
      </aside>
    </div>
    <script type="application/json" id="forge-ability-state">{JSON.stringify({
      selectedClass: selectedClass?.class_key, catalogError: forge.catalogError, step: forge.stepKey, playerMode: forge.playerMode,
      method: draft.abilityMethod, base: draft.baseAbilities, bonus: draft.speciesBonus,
      classChoices: {
        skills: draft.selectedClassSkills,
        expertise: draft.expertiseSkills,
        spells: draft.spellSelections,
        equipment: draft.startingEquipment,
      },
      rolls, allocation, selectedRollId, finalAbilities, sheet: createPayload.sheet,
      errors: forge.stepErrors("abilities"),
    })}</script>
  </main></NpcForgeControllerProvider>;
}

window.forgeExpertiseFixture = (saved, backgroundSkills) => {
  const draft = saved.controller.draft;
  const sheet = buildCharacterSheetFromDraft(draft);
  const skills = new Set([...draft.selectedClassSkills, ...backgroundSkills]);
  for (const [key, flags] of Object.entries(sheet.proficiencies.skills)) flags.proficient = skills.has(key);
  return {
    sheet: payloadWithSourceChoices({ sheet }, undefined, saved.choices.class).sheet,
    complete: trainingClassChoiceStateComplete(saved.choices.class),
  };
};

const progression = new URLSearchParams(location.search).has("progression");
createRoot(document.getElementById("forge-fixture")).render(progression
  ? <NewNpcModalV3 show mode="player" draftStorageScope="class-progression" />
  : <AbilityFixture />);
