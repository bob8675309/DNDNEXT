import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  planPausedRemoval, resumeAfterRemoval, beginTimedEncounter, timedTransition,
} from './fixtures/tc2_turn_timer_policy.mjs';

const root = new URL('../', import.meta.url);
const pins = {
  'sql/20260727_04_authoritative_encounter_turn_movement.sql': '26307f721a53bd569cacc9f3479a2f771e15e611',
  'sql/20260727_10_reaction_opportunity_windows.sql': 'fe8f812d0a8f3bb11b9dfc22a239a2e2124aa18b',
  'sql/20260730_08_tactical_durable_encounter_start.sql': 'f2eca3616070b82e758e039371bed55dfcc8ace0',
  'pages/encounters/play.js': 'd203c34c36a7bf0ba88c474ab89756e2fd2da620',
  'pages/encounters/live.js': '6b62a759f5b54e3700876ccdde6f11c7401c4ef7',
  'scripts/validate_tactical_turn_reconciliation.mjs': '4cf380cef0aab9c77b714423f6220518dddf66a7',
  'scripts/fixtures/tc2_paused_reservation_policy.mjs': '5a7f8fb02c4b9ba2290309ae33e7250d5b8e119e',
  'scripts/validate_tc2_paused_reservation_policy.mjs': 'cc60c1c78ca2cbc33c6ce4670afa8c3d33eba999',
};
test('TC2 turn policy source continuity: eight existing Git blobs', () => {
  for (const [path, expected] of Object.entries(pins)) {
    const b = readFileSync(new URL(path, root));
    assert.equal(createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex'), expected, path);
  }
});
const player = id => ({ id, eligible: true, controller: 'player', slots: 2, actionSpent: true });
const encounter = (current = 'A') => ({
  status: 'paused', round: 4, currentParticipantId: current, participants: ['A', 'B', 'C'].map(player),
});
const time = (duration = 90) =>
  beginTimedEncounter({ participants: ['A', 'B'].map(player), currentParticipantId: 'A', duration, now: 0 });
const act = (s, kind, now, extra = {}) => timedTransition(s, { kind, now, turn: s.turn, ...extra });
const p = (s, id) => s.participants.find(row => row.id === id);
const rejected = (s, fn, error) => {
  const before = structuredClone(s);
  assert.throws(fn, error);
  assert.deepEqual(s, before);
};

test('paused current-turn removal plans the next participant without starting a turn', () => {
  const before = encounter('B');
  const after = planPausedRemoval(before, 'B');
  assert.equal(after.status, 'paused');
  assert.equal(after.round, 4);
  assert.equal(after.currentParticipantId, null);
  assert.deepEqual(after.pendingContinuation, { participantId: 'C', round: 4 });
  assert.deepEqual(after.participants, before.participants.filter(x => x.id !== 'B'));
  const resumed = resumeAfterRemoval(after);
  assert.equal(resumed.currentParticipantId, 'C');
  assert.deepEqual(resumed.participants, after.participants);
});
test('removal at end of initiative wraps once and skips defeated entries', () => {
  const before = encounter('C');
  p(before, 'A').eligible = false;
  const after = planPausedRemoval(before, 'C');
  assert.deepEqual(after.pendingContinuation, { participantId: 'B', round: 5 });
  assert.equal(after.round, 4);
  assert.equal(resumeAfterRemoval(after).round, 5);
});
test('non-current removal retains turn and spent state', () => {
  const before = encounter('A');
  const after = planPausedRemoval(before, 'C');
  const resumed = resumeAfterRemoval(after);
  assert.equal(resumed.currentParticipantId, 'A');
  assert.equal(resumed.round, 4);
  assert.deepEqual(p(resumed, 'A'), p(before, 'A'));
});
test('successive paused removals preserve the continuation round', () => {
  const after = planPausedRemoval(planPausedRemoval(encounter('B'), 'B'), 'C');
  assert.deepEqual(after.pendingContinuation, { participantId: 'A', round: 5 });
  assert.equal(resumeAfterRemoval(after).round, 5);
});
test('no eligible participant prompts GM resolution instead of starting combat', () => {
  const before = encounter('A');
  before.participants = [p(before, 'A')];
  const after = planPausedRemoval(before, 'A');
  assert.equal(after.needsResolution, true);
  assert.equal(after.status, 'paused');
  rejected(after, () => resumeAfterRemoval(after), /GM resolution required/);
});
test('pending reaction and newly ineligible continuation remain held for review', () => {
  const before = encounter();
  before.reactionPending = true;
  rejected(before, () => planPausedRemoval(before, 'A'), /pending reaction/);
  const after = planPausedRemoval(encounter(), 'A');
  p(after, 'B').eligible = false;
  rejected(after, () => resumeAfterRemoval(after), /revalidation/);
});
test('a configurable limit ends one elapsed turn and does not restore resources', () => {
  const before = time(60);
  const next = act(before, 'expire', 60);
  assert.equal(next.currentParticipantId, 'B');
  assert.equal(next.deadline, 120);
  assert.equal(p(next, 'A').missedTurns, 1);
  assert.equal(p(next, 'A').slots, p(before, 'A').slots);
  assert.equal(p(next, 'A').actionSpent, true);
  assert.equal(next.round, 1);
  assert.equal(act(next, 'endTurn', 61).round, 2);
});
test('disabled timer permits normal advancement but cannot time out', () => {
  const before = beginTimedEncounter({ participants: ['A', 'B'].map(player), currentParticipantId: 'A', now: 0 });
  assert.equal(before.duration, null);
  assert.equal(before.deadline, null);
  rejected(before, () => act(before, 'expire', 100), /not expired/);
  assert.equal(act(before, 'endTurn', 100).currentParticipantId, 'B');
});
test('an accepted meaningful action avoids a missed-turn strike on expiration', () => {
  const before = act(time(), 'acceptedAction', 10);
  const after = act(before, 'expire', 90);
  assert.equal(p(after, 'A').missedTurns, 0);
  assert.equal(after.events[0].missed, false);
});
test('two consecutive misses flag the participant, not an automatic controller grant', () => {
  let s = act(time(), 'expire', 90);
  s = act(s, 'endTurn', 91);
  s = act(s, 'expire', 181);
  assert.equal(p(s, 'A').missedTurns, 2);
  assert.equal(p(s, 'A').takeoverPending, true);
  assert.equal(p(s, 'A').controller, 'player');
  assert.equal(s.currentParticipantId, 'B');
  const assigned = act(s, 'gmDecision', 182, { participantId: 'A', choice: 'delegatedPlayer' });
  assert.equal(p(assigned, 'A').controller, 'delegatedPlayer');
  assert.equal(p(assigned, 'A').missedTurns, 0);
  assert.equal(assigned.currentParticipantId, 'B');
});
test('an unresolved takeover is held for an explicit GM decision on that character’s next turn', () => {
  let s = act(time(), 'expire', 90);
  s = act(s, 'endTurn', 91);
  s = act(s, 'expire', 181);
  s = act(s, 'endTurn', 182);
  assert.equal(s.currentParticipantId, 'A');
  assert.deepEqual(s.holds, ['gmDecision']);
  assert.equal(s.deadline, null);
  rejected(s, () => act(s, 'expire', 900), /held/);
  const assigned = act(s, 'gmDecision', 900, {participantId: 'A', choice: 'gm'});
  assert.equal(assigned.deadline, 990);
  assert.deepEqual(assigned.holds, []);
  assert.equal(p(assigned, 'A').controller, 'gm');
});
test('voluntary completion breaks the consecutive missed-turn streak', () => {
  let s = act(time(), 'expire', 90);
  s = act(s, 'endTurn', 91);
  s = act(s, 'endTurn', 92);
  s = act(s, 'endTurn', 93);
  s = act(s, 'expire', 183);
  assert.equal(p(s, 'A').missedTurns, 1);
  assert.equal(p(s, 'A').takeoverPending, false);
});
test('accepted action breaks the streak even when that turn subsequently times out', () => {
  let s = act(time(), 'expire', 90);
  s = act(s, 'endTurn', 91);
  s = act(s, 'acceptedAction', 92);
  s = act(s, 'expire', 181);
  assert.equal(p(s, 'A').missedTurns, 0);
  assert.equal(p(s, 'A').takeoverPending, false);
});
test('pause and nested reaction hold preserve remaining real seconds', () => {
  let s = act(time(), 'reactionWait', 30);
  s = act(s, 'pause', 40);
  assert.equal(s.remaining, 60);
  rejected(s, () => act(s, 'expire', 200), /held/);
  s = act(s, 'reactionComplete', 200);
  assert.equal(s.deadline, null);
  s = act(s, 'resume', 300);
  assert.equal(s.deadline, 360);
  assert.equal(act(s, 'expire', 360).currentParticipantId, 'B');
});
test('only the current turn may expire and early or repeated expiration changes nothing', () => {
  const before = time();
  rejected(before, () => act(before, 'expire', 89), /not expired/);
  const after = act(before, 'expire', 90);
  rejected(after, () => act(after, 'expire', 90, { turn: before.turn }), /different turn/);
  assert.equal(p(after, 'A').missedTurns, 1);
});
test('time cannot move backwards and exact deadline belongs to timeout policy', () => {
  const before = act(time(), 'acceptedAction', 10);
  rejected(before, () => act(before, 'endTurn', 9), /nonmonotonic/);
  rejected(before, () => act(before, 'acceptedAction', 90), /expired/);
  assert.equal(act(before, 'expire', 90).events[0].missed, false);
});
