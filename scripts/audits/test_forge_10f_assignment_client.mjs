import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';

// Executes the original component's two event-handler functions, not JSX or a
// mounted React component. The only service is a recording in-memory double.
const source = readFileSync(new URL('../../components/AssignItemButton.js', import.meta.url), 'utf8');
const sourceBlob = 'dc09dc77c66896ed842d240c584225cde26581db';
const bytes = Buffer.from(source, 'utf8');
assert.equal(createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex'), sourceBlob);
const start = source.indexOf('  function extractCardPayload(it) {');
const end = source.indexOf('\n  return (\n    <>', start);
assert.ok(start >= 0 && end > start, 'Original handler boundaries must be present');
const handlers = source.slice(start, end);
const clone = value => JSON.parse(JSON.stringify(value));
const item = Object.freeze({
  id: 42, name: 'Training Shield', type: 'armor', rarity: 'common',
  item_description: 'A fictional training item', weight: 6, cost: 10,
  bonusAc: 2, modifiers: Object.freeze([{ kind: 'armor', value: 2 }]),
  card_payload: Object.freeze({ name: 'Catalog name', bonusSavingThrow: 1 }),
});

function setup({ ownerType, ownerId, input = item, currentUser = { id: 'fictional-player' }, insert = async () => ({ error: null }) } = {}) {
  const calls = [], states = [];
  const supabase = {
    auth: { async getUser() { calls.push(['getUser']); return { data: { user: currentUser } }; } },
    from(table) {
      calls.push(['from', table]);
      return { async insert(row) { calls.push(['insert', clone(row)]); return insert(row); } };
    },
  };
  const run = runInNewContext(`${handlers}\nhandleAssign`, {
    item: input, ownerType, ownerId, supabase,
    setLoading: value => states.push(['loading', value]),
    setError: value => states.push(['error', value]),
    onAssigned: () => calls.push(['assigned']),
  });
  return { run, calls, states };
}

for (const [ownerType, ownerId] of [['npc', 'fictional-npc'], ['merchant', 'fictional-merchant'], ['player', 'fictional-player']]) {
  test(`original ${ownerType} assignment preserves catalog metadata and completes without a returned row`, async () => {
    const h = setup({ ownerType, ownerId });
    await h.run();
    assert.deepEqual(h.calls.map(c => c[0]), ['from', 'insert', 'assigned']);
    assert.equal(h.calls[0][1], 'inventory_items');
    const expected = {
      owner_type: ownerType, owner_id: ownerId, is_equipped: false,
      card_payload: { ...item.card_payload, ...item }, item_id: '42',
      item_name: 'Training Shield', item_type: 'armor', item_rarity: 'common',
      item_description: 'A fictional training item', item_weight: 6, item_cost: 10,
      ...(ownerType === 'player' ? { user_id: ownerId } : {}),
    };
    assert.deepEqual(h.calls[1][1], expected);
    assert.deepEqual(h.states, [['loading', true], ['error', null], ['loading', false]]);
    assert.equal(item.card_payload.name, 'Catalog name');
  });
}

test('original default assignment uses the current player when no recipient is selected', async () => {
  const h = setup();
  await h.run();
  assert.deepEqual(h.calls.map(c => c[0]), ['getUser', 'from', 'insert', 'assigned']);
  assert.equal(h.calls[2][1].owner_type, 'player');
  assert.equal(h.calls[2][1].owner_id, 'fictional-player');
  assert.equal(h.calls[2][1].user_id, 'fictional-player');
});

test('nested catalog metadata is preserved when top-level values are absent', async () => {
  const h = setup({ ownerType: 'npc', ownerId: 'fictional-npc', input: {
    card_payload: { id: 'rope', name: 'Rope', type: 'gear', rarity: 'common', item_description: 'Hemp rope', weight: 5, cost: 1 },
  } });
  await h.run();
  const row = h.calls[1][1];
  assert.deepEqual([row.item_id, row.item_name, row.item_type, row.item_rarity, row.item_description, row.item_weight, row.item_cost], ['rope', 'Rope', 'gear', 'common', 'Hemp rope', 5, 1]);
});

test('assignment callback waits for completion; loading clears after success', async () => {
  let finish;
  const h = setup({ ownerType: 'npc', ownerId: 'fictional-npc', insert: () => new Promise(resolve => { finish = resolve; }) });
  const pending = h.run();
  assert.deepEqual(h.calls.map(c => c[0]), ['from', 'insert']);
  assert.deepEqual(h.states, [['loading', true], ['error', null]]);
  finish({ error: null });
  await pending;
  assert.deepEqual(h.calls.map(c => c[0]), ['from', 'insert', 'assigned']);
  assert.deepEqual(h.states.at(-1), ['loading', false]);
});

test('ordinary service error is displayed and does not call the success callback', async () => {
  const h = setup({ ownerType: 'npc', ownerId: 'fictional-npc', insert: async () => ({ error: { message: 'Item could not be saved' } }) });
  await h.run();
  assert.deepEqual(h.calls.map(c => c[0]), ['from', 'insert']);
  assert.deepEqual(h.states, [['loading', true], ['error', null], ['error', 'Item could not be saved'], ['loading', false]]);
});

test('rejected service request clears loading and reports the error', async () => {
  const h = setup({ ownerType: 'merchant', ownerId: 'fictional-merchant', insert: async () => { throw new Error('Connection interrupted'); } });
  await h.run();
  assert.deepEqual(h.calls.map(c => c[0]), ['from', 'insert']);
  assert.deepEqual(h.states.at(-2), ['error', 'Connection interrupted']);
  assert.deepEqual(h.states.at(-1), ['loading', false]);
});
