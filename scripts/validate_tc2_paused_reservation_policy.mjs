import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { reservedEncounters, transition } from './fixtures/tc2_paused_reservation_policy.mjs';

const root = new URL('../', import.meta.url);
// Exact source witnesses, not a claim that the reference model executes them.
const pins = {
  'sql/20260727_03_live_encounter_sessions.sql': '1a985be6a3b32196cafc52d5eebaeff29a6a6c1c',
  'sql/20260730_08_tactical_durable_encounter_start.sql': 'f2eca3616070b82e758e039371bed55dfcc8ace0',
  'sql/20260730_09_tactical_encounter_lifecycle_guard.sql': '19195851371f5d32758924e6272a6aeab27af700',
  'sql/20260802_03_character_sheet_spell_resources.sql': 'f96a3788334fe306374dfd4b5fdf4e00992d3924',
  'sql/20260802_04_tactical_character_resource_bridge_core.sql': 'def507fd104d67eecbb966c9e9e1c0eec7b1ebbb',
  'sql/20260802_05_tactical_character_resource_bridge_profile.sql': '46ebe5ac6a9f448bb51d48ab81e7d9c33e519efa',
  'sql/20260802_06_character_resource_active_encounter_lock.sql': 'be7844fe16b14b73f4fb03f68069f9eb0af3dbf8',
  'pages/encounters/live.js': '6b62a759f5b54e3700876ccdde6f11c7401c4ef7',
  'components/CharacterSheetResourceTracker.js': '3224b38d95aec3fdd5ace8780d6712cbb0f84800',
  'components/TacticalCharacterResourceBridge.js': '02dec074ddbd6fc7e34237f11cef5544e0aa0c53',
  'scripts/fixtures/tc1_admission_candidate.sql': 'dbabf8049b63545bddcf4bdc893a5ec1107cbe03',
  'scripts/fixtures/test_tc1_admission.py': 'e7454fa51a71d4bab8b28f19dc53752817e83b09',
  'scripts/validate_tactical_character_resource_bridge.mjs': '27926e2ede13bd5b21a4bd37b49d606114b2ad86',
};

test('TC2 source continuity: thirteen existing Git blob identities', () => {
  for (const [path, expected] of Object.entries(pins)) {
    const buffer = readFileSync(new URL(path, root));
    const actual = createHash('sha1').update(`blob ${buffer.length}\0`).update(buffer).digest('hex');
    assert.equal(actual, expected, path);
  }
});

const char = (id, slots = 2) => ({ id, slots, maxSlots: 3, eligible: true });
const participant = (id, characterId, slots = 0) => ({ id, characterId, slots, actionRemaining: 1 });
const encounter = (id, participants, status = 'draft') => ({
  id, participants, status, round: 0, currentParticipantId: null,
});
const setup = () => ({
  characters: [char('A'), char('B'), char('C')],
  encounters: [
    encounter('first', [participant('first-A', 'A'), participant('first-B', 'B')]),
    encounter('second', [participant('second-A', 'A')]),
    encounter('third', [participant('third-C', 'C')]),
  ],
});
const find = (state, id) => state.encounters.find(e => e.id === id);
const get = (state, id) => state.characters.find(c => c.id === id);
const command = (state, kind, encounterId = 'first', extra = {}) =>
  transition(state, { kind, encounterId, ...extra });
const started = () => command(setup(), 'start');
const paused = () => command(started(), 'pause');
function rejected(state, kind, id, extra, message) {
  const before = structuredClone(state);
  assert.throws(() => command(state, kind, id, extra), message);
  assert.deepEqual(state, before, 'rejected reference transition modified input');
}

test('staged overlap is permitted before either encounter reserves a character', () => {
  const state = setup();
  assert.deepEqual(reservedEncounters(state, 'A'), []);
  const after = command(state, 'start');
  assert.deepEqual(reservedEncounters(after, 'A'), ['first']);
  assert.equal(find(state, 'first').status, 'draft');
});

test('start from each staged state uses current persistent slot count', () => {
  for (const status of ['draft', 'ready', 'initiative']) {
    const state = setup();
    find(state, 'first').status = status;
    const after = command(state, 'start');
    assert.equal(find(after, 'first').round, 1);
    assert.equal(find(after, 'first').participants[0].slots, 2);
    assert.equal(find(after, 'first').currentParticipantId, 'first-A');
  }
});

test('pause retains reservations and blocks competing activation', () => {
  const state = paused();
  assert.deepEqual(reservedEncounters(state, 'A'), ['first']);
  assert.deepEqual(reservedEncounters(state, 'B'), ['first']);
  rejected(state, 'start', 'second', {}, /reserved elsewhere/);
});

test('pause and resume preserve selected turn, round, and participant state', () => {
  const state = started();
  const e = find(state, 'first');
  e.round = 4;
  e.participants[0].actionRemaining = 0;
  const frozen = command(state, 'pause');
  assert.deepEqual(find(frozen, 'first'), { ...e, status: 'paused' });
  assert.deepEqual(command(frozen, 'resume'), state);
});

test('resume rechecks current eligibility without releasing reservations', () => {
  const state = paused();
  get(state, 'B').eligible = false;
  rejected(state, 'resume', 'first', {}, /no longer eligible/);
  assert.deepEqual(reservedEncounters(state, 'B'), ['first']);
  get(state, 'B').eligible = true;
  assert.equal(find(command(state, 'resume'), 'first').status, 'active');
});

test('inconsistent historical resource snapshot remains unchanged for review', () => {
  const state = paused();
  get(state, 'A').slots = 1;
  rejected(state, 'resume', 'first', {}, /resource snapshot needs resolution/);
});

test('explicit paused non-turn participant removal releases only that character', () => {
  const state = paused();
  const after = command(state, 'removePausedNonTurn', 'first', { participantId: 'first-B' });
  assert.deepEqual(reservedEncounters(after, 'B'), []);
  assert.deepEqual(reservedEncounters(after, 'A'), ['first']);
  assert.equal(find(after, 'first').currentParticipantId, 'first-A');
  assert.equal(get(after, 'B').slots, get(state, 'B').slots);
});

test('reference model does not invent current-turn removal handling', () => {
  rejected(paused(), 'removePausedNonTurn', 'first', { participantId: 'first-A' }, /turn owner needs resolution/);
});

test('resolution releases reservations; old roster and resource counts remain', () => {
  const state = paused();
  const after = command(state, 'resolve');
  assert.deepEqual(reservedEncounters(after, 'A'), []);
  assert.deepEqual(find(after, 'first').participants, find(state, 'first').participants);
  assert.deepEqual(after.characters, state.characters);
  assert.equal(find(command(after, 'start', 'second'), 'second').status, 'active');
});

test('archive keeps resolved history and does not reacquire reservations', () => {
  const resolved = command(paused(), 'resolve');
  const after = command(resolved, 'archive');
  assert.equal(find(after, 'first').status, 'archived');
  assert.deepEqual(find(after, 'first').participants, find(resolved, 'first').participants);
  assert.deepEqual(reservedEncounters(after, 'A'), []);
  rejected(after, 'resume', 'first', {}, /not paused/);
});

test('ordinary sheet restoration is held while active or paused', () => {
  for (const state of [started(), paused()]) {
    rejected(state, 'sheetRest', 'first', { characterId: 'A' }, /reserved encounter/);
  }
  const after = command(command(paused(), 'resolve'), 'sheetRest', 'first', { characterId: 'A' });
  assert.equal(get(after, 'A').slots, 3);
});

test('a spent slot stays spent through pause and resume; no paused spending', () => {
  const spent = command(started(), 'spendOneSlot', 'first', { participantId: 'first-A' });
  assert.equal(get(spent, 'A').slots, 1);
  const frozen = command(spent, 'pause');
  rejected(frozen, 'spendOneSlot', 'first', { participantId: 'first-A' }, /not active/);
  const resumed = command(frozen, 'resume');
  assert.equal(find(resumed, 'first').participants[0].slots, 1);
  assert.equal(get(resumed, 'A').slots, 1);
});

test('independent canonical characters and anonymous tokens remain independent', () => {
  const state = paused();
  find(state, 'third').participants.push(participant('token-1', null));
  state.encounters.push(encounter('fourth', [participant('token-2', null)]));
  const after = command(command(state, 'start', 'third'), 'start', 'fourth');
  assert.deepEqual(reservedEncounters(after, null), []);
  assert.deepEqual(reservedEncounters(after, 'C'), ['third']);
  assert.equal(find(after, 'fourth').status, 'active');
});

test('empty and duplicate canonical rosters do not start', () => {
  const empty = setup();
  find(empty, 'first').participants = [];
  rejected(empty, 'start', 'first', {}, /empty roster/);
  const duplicate = setup();
  find(duplicate, 'first').participants.push(participant('other-A', 'A'));
  rejected(duplicate, 'start', 'first', {}, /duplicate canonical participant/);
});

test('model flags a pre-existing overlap without discarding historical rows', () => {
  const state = paused();
  find(state, 'second').status = 'active';
  assert.deepEqual(reservedEncounters(state, 'A'), ['first', 'second']);
  rejected(state, 'resume', 'first', {}, /reserved elsewhere/);
  assert.equal(find(state, 'second').status, 'active');
});
