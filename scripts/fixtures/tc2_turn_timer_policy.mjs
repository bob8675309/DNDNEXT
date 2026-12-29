// SYNTHETIC GAMEPLAY REFERENCE ONLY. No application import, clocks, network,
// database, identity changes, scheduled jobs or playable combat execution.

function require(condition, message) {
  if (!condition) throw new Error(message);
}

// Input is the established initiative order, not a second sorting algorithm.
function nextEligible(roster, currentId, round, excludedId = null) {
  const index = roster.findIndex(p => p.id === currentId);
  require(index >= 0, 'current participant not found');
  for (let step = 1; step <= roster.length; step++) {
    const raw = index + step;
    const p = roster[raw % roster.length];
    if (p.id !== excludedId && p.eligible) {
      return { participantId: p.id, round: round + (raw >= roster.length ? 1 : 0) };
    }
  }
  return null;
}

export function planPausedRemoval(encounter, participantId) {
  require(encounter.status === 'paused', 'encounter must be paused');
  require(!encounter.reactionPending, 'resolve pending reaction first');
  require(encounter.participants.some(p => p.id === participantId), 'unknown participant');
  const roster = encounter.participants.filter(p => p.id !== participantId);
  const cursor = encounter.needsResolution ? null : encounter.pendingContinuation ?? {
    participantId: encounter.currentParticipantId, round: encounter.round,
  };
  const removedCursor = cursor?.participantId === participantId;
  const continuation = removedCursor
    ? nextEligible(encounter.participants, participantId, cursor.round, participantId)
    : cursor;
  const needsResolution = !continuation || !roster.some(p => p.eligible);
  return {
    ...structuredClone(encounter),
    participants: structuredClone(roster),
    currentParticipantId: removedCursor ? null : encounter.currentParticipantId,
    pendingContinuation: needsResolution ? null : structuredClone(continuation),
    needsResolution,
  };
}

export function resumeAfterRemoval(encounter) {
  require(encounter.status === 'paused', 'encounter must be paused');
  require(!encounter.needsResolution, 'GM resolution required');
  const cursor = encounter.pendingContinuation;
  require(cursor && encounter.participants.some(p => p.id === cursor.participantId && p.eligible),
    'continuation requires revalidation');
  return {
    ...structuredClone(encounter), status: 'active',
    currentParticipantId: cursor.participantId, round: cursor.round, pendingContinuation: null,
  };
}

// Owner-approved: timer defaults off; GM enables a positive duration.
// Two missed turns must be consecutive; time is synthetic real seconds.
export function beginTimedEncounter({ participants, currentParticipantId, round = 1, duration = null, now }) {
  require(duration === null || (Number.isSafeInteger(duration) && duration > 0), 'invalid duration');
  require(Number.isSafeInteger(now) && now >= 0, 'invalid time');
  require(new Set(participants.map(p => p.id)).size === participants.length, 'duplicate participant');
  require(participants.some(p => p.id === currentParticipantId && p.eligible), 'current participant required');
  return {
    participants: participants.map(p => ({
      ...structuredClone(p), missedTurns: 0, takeoverPending: false,
    })),
    currentParticipantId, round, duration, now,
    turn: 1, deadline: duration === null ? null : now + duration,
    remaining: duration, holds: [], acted: false, needsResolution: false,
    events: [],
  };
}

function openTurn(state, next, now) {
  if (!next) {
    state.needsResolution = true;
    state.deadline = null;
    state.currentParticipantId = null;
    return;
  }
  state.currentParticipantId = next.participantId;
  state.round = next.round;
  state.turn++;
  state.acted = false;
  state.remaining = state.duration;
  const participant = state.participants.find(p => p.id === next.participantId);
  state.holds = participant.takeoverPending ? ['gmDecision'] : [];
  state.deadline = state.duration === null || state.holds.length ? null : now + state.duration;
}

// Simulated game-policy transition. The turn cursor is synthetic and does not
// invoke an existing command RPC or confer permission to control a character.
export function timedTransition(input, operation) {
  const state = structuredClone(input);
  const now = operation.now;
  require(Number.isSafeInteger(now) && now >= state.now, 'nonmonotonic clock');
  require(operation.turn === state.turn, 'different turn');
  require(!state.needsResolution, 'GM resolution required');
  state.now = now;
  const p = state.participants.find(p => p.id === state.currentParticipantId);
  require(p, 'participant missing');

  function hold(reason) {
    require(!state.holds.includes(reason), 'already held');
    if (!state.holds.length && state.deadline !== null) {
      require(now < state.deadline, 'turn already expired');
      state.remaining = state.deadline - now;
      state.deadline = null;
    }
    state.holds.push(reason);
  }
  function release(reason) {
    require(state.holds.includes(reason), 'hold not found');
    state.holds = state.holds.filter(h => h !== reason);
    if (!state.holds.length && state.duration !== null) state.deadline = now + state.remaining;
  }

  switch (operation.kind) {
    case 'pause': hold('pause'); break;
    case 'resume': release('pause'); break;
    case 'reactionWait': hold('reaction'); break;
    case 'reactionComplete': release('reaction'); break;
    case 'acceptedAction':
      require(!state.holds.length, 'turn is held');
      require(state.deadline === null || now < state.deadline, 'turn expired');
      state.acted = true;
      break;
    case 'gmDecision': {
      const target = state.participants.find(row => row.id === operation.participantId);
      require(target?.takeoverPending, 'no takeover pending for participant');
      require(['gm', 'delegatedPlayer'].includes(operation.choice), 'explicit controller choice required');
      // A simulated gameplay label, never a permission assignment.
      target.controller = operation.choice;
      target.takeoverPending = false;
      target.missedTurns = 0;
      if (target.id === p.id) release('gmDecision');
      state.events.push({ kind: 'gmDecision', participantId: target.id, choice: operation.choice });
      break;
    }
    case 'endTurn':
    case 'expire': {
      require(!state.holds.length, 'turn is held');
      const expired = operation.kind === 'expire';
      if (expired) require(state.deadline !== null && now >= state.deadline, 'not expired');
      else require(state.deadline === null || now < state.deadline, 'turn expired');
      const missed = expired && !state.acted && ['player', 'delegatedPlayer'].includes(p.controller);
      if (missed) {
        p.missedTurns++;
        if (p.missedTurns >= 2) p.takeoverPending = true;
      } else p.missedTurns = 0;
      state.events.push({
        kind: expired ? 'timeout' : 'endTurn', participantId: p.id,
        missed, takeoverPending: p.takeoverPending, round: state.round,
      });
      openTurn(state, nextEligible(state.participants, p.id, state.round), now);
      break;
    }
    default: throw new Error('outside reference scope');
  }
  return state;
}
