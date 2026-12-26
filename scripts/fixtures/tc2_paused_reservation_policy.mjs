// DISPOSABLE GAMEPLAY REFERENCE MODEL. Never import into the application.
// Character reservations are derived from the fixture encounter roster/status;
// this is not a second ledger, database implementation or authorization layer.

const STAGED = new Set(['draft', 'ready', 'initiative']);
const RESERVED = new Set(['active', 'paused']);

function require(condition, message) {
  if (!condition) throw new Error(message);
}

export function reservedEncounters(state, characterId) {
  if (characterId == null) return [];
  return state.encounters.filter(e => RESERVED.has(e.status)
    && e.participants.some(p => p.characterId === characterId)).map(e => e.id);
}

function encounter(state, id) {
  const value = state.encounters.find(e => e.id === id);
  require(value, 'unknown encounter');
  return value;
}

function character(state, id) {
  const value = state.characters.find(c => c.id === id);
  require(value, 'unknown character');
  return value;
}

function checkAdmission(state, e) {
  require(e.participants.length > 0, 'empty roster');
  const ids = e.participants.map(p => p.characterId).filter(id => id != null);
  require(new Set(ids).size === ids.length, 'duplicate canonical participant');
  for (const id of ids) {
    require(character(state, id).eligible, 'character no longer eligible');
    require(!reservedEncounters(state, id).some(other => other !== e.id), 'character reserved elsewhere');
  }
}

// All operations return a copy. Rejected reference transitions leave the input
// unchanged. This says nothing about SQL transactions or concurrency.
export function transition(state, operation) {
  const next = structuredClone(state);
  if (operation.kind === 'sheetRest') {
    const c = character(next, operation.characterId);
    require(reservedEncounters(next, c.id).length === 0, 'character has reserved encounter');
    c.slots = c.maxSlots;
    return next;
  }

  const e = encounter(next, operation.encounterId);
  switch (operation.kind) {
    case 'start':
      require(STAGED.has(e.status), 'not staged');
      checkAdmission(next, e);
      e.status = 'active';
      e.round = 1;
      e.currentParticipantId = e.participants[0].id;
      for (const p of e.participants) {
        if (p.characterId != null) p.slots = character(next, p.characterId).slots;
      }
      break;
    case 'pause':
      require(e.status === 'active', 'not active');
      e.status = 'paused';
      break;
    case 'resume':
      require(e.status === 'paused', 'not paused');
      checkAdmission(next, e);
      // The model uses consistent slot snapshots; it does not choose a repair
      // rule for historical mismatches or a missing turn owner.
      require(e.participants.some(p => p.id === e.currentParticipantId), 'turn owner needs resolution');
      for (const p of e.participants) {
        if (p.characterId != null) {
          require(p.slots === character(next, p.characterId).slots, 'resource snapshot needs resolution');
        }
      }
      e.status = 'active';
      break;
    case 'removePausedNonTurn':
      // Explicit removal is an owner-approved release boundary, but existing
      // staging APIs do not implement this. Only the unambiguous non-turn case
      // is represented here; no decision on removing the current turn owner.
      require(e.status === 'paused', 'not paused');
      require(e.participants.some(p => p.id === operation.participantId), 'unknown participant');
      require(e.currentParticipantId !== operation.participantId, 'turn owner needs resolution');
      e.participants = e.participants.filter(p => p.id !== operation.participantId);
      break;
    case 'resolve':
      require(RESERVED.has(e.status), 'not in progress');
      e.status = 'resolved';
      break;
    case 'archive':
      require(e.status === 'resolved', 'not resolved');
      e.status = 'archived';
      break;
    case 'spendOneSlot': {
      // Representative resource counter only; not spell/turn execution.
      require(e.status === 'active', 'not active');
      const p = e.participants.find(p => p.id === operation.participantId);
      require(p && p.characterId != null, 'linked participant required');
      const c = character(next, p.characterId);
      require(p.slots === c.slots && c.slots > 0, 'resource snapshot needs resolution');
      p.slots -= 1;
      c.slots -= 1;
      break;
    }
    default:
      throw new Error('outside reference-model scope');
  }
  return next;
}
