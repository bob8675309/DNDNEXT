// Synthetic source-custody contract only. No database, private definitions or runtime claims.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const digest = text => createHash('sha256').update(text, 'utf8').digest('hex');
const valid = row => row && typeof row.id === 'string' && row.id.length > 0 &&
  ['historical', 'recovered'].includes(row.origin) &&
  typeof row.sha256 === 'string' && /^[a-f0-9]{64}$/.test(row.sha256);
export function verify(expected, observed) {
  if (!Array.isArray(expected) || !Array.isArray(observed) || !expected.length)
    throw new Error('invalid inventory');
  const index = rows => {
    const map = new Map();
    for (const row of rows) {
      if (!valid(row)) throw new Error('malformed source');
      if (map.has(row.id)) throw new Error('duplicate identity');
      map.set(row.id, row);
    }
    return map;
  };
  const trusted = index(expected), actual = index(observed);
  for (const [id, row] of actual) {
    const baseline = trusted.get(id);
    if (!baseline) throw new Error('unknown source');
    if (baseline.origin !== row.origin) throw new Error('origin mismatch');
    if (baseline.sha256 !== row.sha256) throw new Error('fingerprint mismatch');
  }
  for (const id of trusted.keys()) if (!actual.has(id)) throw new Error('missing source');
  return { matched: trusted.size, evidence: 'source-only', runtimeAccepted: false };
}
// Placeholder identities deliberately do not represent actual deployed adapters.
const baseline = Array.from({length:19}, (_,i) => ({
  id: 'synthetic-adapter-'+i, origin: 'recovered', sha256: digest('fixture-'+i)
}));
const copy = () => baseline.map(row => ({...row}));
test('complete inventory remains source-only', () => assert.deepEqual(verify(baseline, copy()), {
  matched:19, evidence:'source-only', runtimeAccepted:false
}));
test('changed fingerprint rejected', () => { const rows=copy(); rows[0].sha256=digest('changed'); assert.throws(()=>verify(baseline,rows),/fingerprint mismatch/); });
test('unknown identity rejected', () => { const rows=copy(); rows[0].id='unknown'; assert.throws(()=>verify(baseline,rows),/unknown source/); });
test('missing identity rejected', () => assert.throws(()=>verify(baseline,copy().slice(1)),/missing source/));
test('duplicate identity rejected', () => assert.throws(()=>verify(baseline,[...copy(),baseline[0]]),/duplicate identity/));
test('malformed fingerprint rejected', () => { const rows=copy(); rows[0].sha256='bad'; assert.throws(()=>verify(baseline,rows),/malformed source/); });
test('historical cannot substitute for recovered', () => { const rows=copy(); rows[0].origin='historical'; assert.throws(()=>verify(baseline,rows),/origin mismatch/); });
test('empty trust inventory rejected', () => assert.throws(()=>verify([],[]),/invalid inventory/));

// Historical repository inventory, not a live deployment or recovered-function hash.
// Pinned from scripts/data/tactical_spell_preservation_20261107.json
// at 2b0c340f1f9cf5b2de36098d87692e163e2b7b87, Git blob f843976924897aff8aa75f4f53245269bcc1f745.
import { readFileSync } from 'node:fs';
const pinnedAdapters = [
  {
    "key": "fire-bolt|xphb",
    "rpc": "public.encounter_cast_spell_v1",
    "source": "XPHB"
  },
  {
    "key": "cure-wounds|xphb",
    "rpc": "public.encounter_cast_spell_v1",
    "source": "XPHB"
  },
  {
    "key": "sacred-flame|xphb",
    "rpc": "public.encounter_cast_spell_v2",
    "source": "XPHB"
  },
  {
    "key": "toll-the-dead|xphb",
    "rpc": "public.encounter_cast_spell_v3",
    "source": "XPHB"
  },
  {
    "key": "poison-spray|xphb",
    "rpc": "public.encounter_cast_spell_v4",
    "source": "XPHB"
  },
  {
    "key": "false-life|xphb",
    "rpc": "public.encounter_cast_spell_v5",
    "source": "XPHB"
  },
  {
    "key": "inflict-wounds|xphb",
    "rpc": "public.encounter_cast_spell_v6",
    "source": "XPHB"
  },
  {
    "key": "shocking-grasp|xphb",
    "rpc": "public.encounter_cast_spell_v7",
    "source": "XPHB"
  },
  {
    "key": "ray-of-frost|xphb",
    "rpc": "public.encounter_cast_spell_v8",
    "source": "XPHB"
  },
  {
    "key": "chill-touch|xphb",
    "rpc": "public.encounter_cast_spell_v9",
    "source": "XPHB"
  },
  {
    "key": "mind-sliver|xphb",
    "rpc": "public.encounter_cast_spell_v10",
    "source": "XPHB"
  },
  {
    "key": "word-of-radiance|xphb",
    "rpc": "public.encounter_cast_area_spell_v1",
    "source": "XPHB"
  },
  {
    "key": "guiding-bolt|xphb",
    "rpc": "public.encounter_cast_spell_v11",
    "source": "XPHB"
  },
  {
    "key": "vicious-mockery|xphb",
    "rpc": "public.encounter_cast_spell_v12",
    "source": "XPHB"
  },
  {
    "key": "healing-word|xphb",
    "rpc": "public.encounter_cast_spell_v13",
    "source": "XPHB"
  },
  {
    "key": "acid-splash|xphb",
    "rpc": "public.encounter_cast_point_area_spell_v1",
    "source": "XPHB"
  },
  {
    "key": "magic-missile|xphb",
    "rpc": "public.encounter_cast_allocated_spell_v1",
    "source": "XPHB"
  },
  {
    "key": "burning-hands|xphb",
    "rpc": "public.encounter_cast_directional_area_spell_v1",
    "source": "XPHB"
  },
  {
    "key": "lightning-bolt|xphb",
    "rpc": "public.encounter_cast_directional_area_spell_v2",
    "source": "XPHB"
  }
];
const manifest = JSON.parse(readFileSync(new URL('../../scripts/data/tactical_spell_preservation_20261107.json', import.meta.url), 'utf8'));
const adapterRows = rows => rows.map(({key,rpc,source}) => ({
  id:key, origin:'historical', sha256:digest(JSON.stringify([key,rpc,source]))
}));
const checkAdapters = rows => verify(adapterRows(pinnedAdapters), adapterRows(rows));
test('historical adapter identity and RPC inventory matches pinned 19', () => {
  assert.equal(new Set(pinnedAdapters.map(r=>r.rpc)).size,18);
  assert.deepEqual(checkAdapters(manifest.spells), {matched:19,evidence:'source-only',runtimeAccepted:false});
});
test('historical adapter substitution rejected', () => {
  const rows=manifest.spells.map(r=>({...r})); rows[0].key='unknown|xphb';
  assert.throws(()=>checkAdapters(rows),/unknown source/);
});
test('historical adapter route drift rejected', () => {
  const rows=manifest.spells.map(r=>({...r})); rows[0].rpc='synthetic_changed_rpc';
  assert.throws(()=>checkAdapters(rows),/fingerprint mismatch/);
});
test('historical adapter omission rejected', () => assert.throws(()=>checkAdapters(manifest.spells.slice(1)),/missing source/));
test('historical adapter source edition drift rejected', () => {
  const rows=manifest.spells.map(r=>({...r})); rows[0].source='PHB';
  assert.throws(()=>checkAdapters(rows),/fingerprint mismatch/);
});

 // Shared RPC custody: recovered inventory contains one exact-name signature.
 // Private function fingerprints remain offline; these fixtures are synthetic.
 const sharedRpc = 'public.encounter_cast_spell_v1';
 const sharedSignature = sharedRpc + '(uuid,uuid,uuid,integer,uuid)';
 const sharedFixture = [{id:sharedSignature,origin:'recovered',sha256:digest('synthetic shared function body')}];
 test('two historical adapters map to one recovered function identity', () => {
   assert.deepEqual(manifest.spells.filter(r=>r.rpc===sharedRpc).map(r=>r.key).sort(),
     ['cure-wounds|xphb','fire-bolt|xphb']);
   assert.deepEqual(verify(sharedFixture,sharedFixture.map(r=>({...r}))),
     {matched:1,evidence:'source-only',runtimeAccepted:false});
 });
 test('shared RPC predecessor cannot substitute for exact function identity', () => {
   const rows=sharedFixture.map(r=>({...r,id:r.id.replace('spell_v1(', 'spell_v1_pre_1v(')}));
   assert.throws(()=>verify(sharedFixture,rows),/unknown source/);
 });
 test('shared RPC cannot be counted twice for its two adapters', () => {
   assert.throws(()=>verify(sharedFixture,[...sharedFixture,...sharedFixture]),/duplicate identity/);
 });

// Comparison of historical and recovered evidence requires an explicit common
// fingerprint contract. These identifiers are synthetic, not recovered formats.
function compareBodyEvidence(historical, recovered) {
  if (!valid(historical) || !valid(recovered) ||
      historical.origin !== 'historical' || recovered.origin !== 'recovered')
    throw new Error('invalid comparison evidence');
  if (historical.id !== recovered.id) throw new Error('identity mismatch');
  const contract = 'synthetic-body-utf8-exact-v1';
  if (historical.normalization !== contract || recovered.normalization !== contract)
    throw new Error('noncomparable normalization');
  if (historical.sha256 !== recovered.sha256) throw new Error('fingerprint mismatch');
  return { evidence: 'source-only', runtimeAccepted: false };
}
const historicalBody = {...sharedFixture[0], origin:'historical', normalization:'synthetic-body-utf8-exact-v1'};
const recoveredBody = {...historicalBody, origin:'recovered'};
test('explicit common synthetic normalization permits source-only comparison', () => {
  assert.deepEqual(compareBodyEvidence(historicalBody,recoveredBody),
    {evidence:'source-only',runtimeAccepted:false});
});
test('equal digests with incompatible normalization are noncomparable', () => {
  assert.throws(()=>compareBodyEvidence(historicalBody,{...recoveredBody,normalization:'synthetic-full-definition-v1'}),/noncomparable normalization/);
});
test('missing or mutually unknown normalization is noncomparable', () => {
  assert.throws(()=>compareBodyEvidence(historicalBody,{...recoveredBody,normalization:undefined}),/noncomparable normalization/);
  assert.throws(()=>compareBodyEvidence({...historicalBody,normalization:'unknown'},{...recoveredBody,normalization:'unknown'}),/noncomparable normalization/);
});
test('common normalization does not excuse differing body fingerprints', () => {
  assert.throws(()=>compareBodyEvidence(historicalBody,{...recoveredBody,sha256:digest('different synthetic body')}),/fingerprint mismatch/);
});

// Public source crosswalk. Read repository files as bytes and SQL as text.
test('Fire Bolt and Cure Wounds share the pinned public entry point', () => {
  const rpc = 'public.encounter_cast_spell_v1';
  const foundation = 'sql/20260727_13_tactical_spell_casting_slice.sql';
  const wrapper = 'sql/20260730_03_tactical_healing_word.sql';
  const rows = manifest.spells.filter(row => row.rpc === rpc)
    .map(({ key, source, sql, mechanicsFamily }) => ({ key, source, sql, mechanicsFamily }))
    .sort((left, right) => left.key.localeCompare(right.key));
  assert.deepEqual(rows, [
    { key: 'cure-wounds|xphb', source: 'XPHB', sql: foundation, mechanicsFamily: 'single-target-healing' },
    { key: 'fire-bolt|xphb', source: 'XPHB', sql: foundation, mechanicsFamily: 'ranged-spell-attack' },
  ]);

  const pinnedSources = [
    [foundation, '7d9add0665f35a7db91c8d5508346e5d37dc1dbc'],
    ['sql/20260730_01_tactical_legacy_attack_spell_hardening.sql', '6bdb8e82d68bc6fea676a2026ca323565bfea5ae'],
    [wrapper, '9493093d49324b51557214efd29f6732c3b0d625'],
  ];
  for (const [path, expectedBlob] of pinnedSources) {
    const bytes = readFileSync(new URL('../../' + path, import.meta.url));
    const blob = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
    assert.equal(blob, expectedBlob, path);
    const declaration = bytes.toString('utf8').match(
      /create or replace function public\.encounter_cast_spell_v1\s*\(([^)]*)\)\s*returns jsonb/i
    );
    assert.ok(declaration, path + ' must declare the shared public function');
    assert.deepEqual(
      declaration[1].split(',').map(argument => argument.trim().split(/\s+/).at(-1)),
      ['uuid', 'uuid', 'uuid', 'integer', 'uuid'],
      path
    );
  }
});

test('Fire Bolt and Cure Wounds callers reach the shared single-target RPC', () => {
  const source = readFileSync(new URL('../../pages/encounters/combat.js', import.meta.url), 'utf8');
  const cast = source.match(/function castSpell\(\) \{([\s\S]*?)return runRpc\(rpcName, \{([\s\S]*?)\}, \(data\) =>/);
  assert.ok(cast, 'castSpell must send the selected RPC and argument object');
  const routing = cast[1].match(/if \(!spellTarget\) return;\s*const rpcName = ([^;]+);\s*$/);
  assert.ok(routing, 'single-target routing must follow the target guard');
  assert.match(cast[1], /const key = spellKey\(selectedSpell\);/);

  const conditional = /key === "([^"]+)"\s*\?\s*"([^"]+)"\s*:\s*/g;
  const branches = [...routing[1].matchAll(conditional)];
  assert.ok(branches.length > 0, 'expected explicit alternate routes');
  const fallback = routing[1].replace(conditional, '').trim();
  assert.match(fallback, /^"[a-z0-9_]+"$/, 'routing must use literal RPC names');
  const routes = new Map(branches.map(([, key, rpc]) => [key, rpc]));
  assert.equal(routes.size, branches.length, 'alternate routes must be unique');

  const registration = source.match(/const SUPPORTED_SPELL_KEYS = new Set\(\[([\s\S]*?)\]\);/);
  assert.ok(registration, 'expected the original supported spell set');
  for (const key of ['fire-bolt|xphb', 'cure-wounds|xphb']) {
    assert.ok(registration[1].includes('"' + key + '"'), key + ' must remain registered');
    assert.doesNotMatch(cast[1].slice(0, routing.index), new RegExp('key === "' + key.replace('|', '\\|') + '"'));
    assert.equal(routes.get(key) ?? JSON.parse(fallback), 'encounter_cast_spell_v1', key);
  }
  assert.equal(routes.get('sacred-flame|xphb'), 'encounter_cast_spell_v2');
  assert.deepEqual(cast[2].trim().split('\n').map(line => line.trim()), [
    'p_caster_id: active.id,',
    'p_assignment_id: selectedSpell.assignmentId,',
    'p_target_id: spellTarget.id,',
    'p_slot_level: slotLevel,',
    'p_request_id: requestId(),',
  ]);
});

test('the shared public wrapper forwards all five arguments in declaration order', () => {
  const migration = readFileSync(
    new URL('../../sql/20260730_03_tactical_healing_word.sql', import.meta.url), 'utf8'
  );
  assert.match(
    migration,
    /alter function public\.encounter_cast_spell_v1\(uuid,uuid,uuid,integer,uuid\) rename to encounter_cast_spell_v1_pre_1v;/
  );

  const wrapper = migration.match(
    /create or replace function public\.encounter_cast_spell_v1\(([^)]*)\)[^$]*as \$\$([\s\S]*?)\$\$;/
  );
  assert.ok(wrapper, 'expected the public wrapper declaration and body');
  const declared = wrapper[1].split(',').map(argument => argument.trim().split(/\s+/)[0]);
  assert.deepEqual(declared, [
    'p_caster_id', 'p_assignment_id', 'p_target_id', 'p_slot_level', 'p_request_id',
  ]);

  const statements = wrapper[2].trim().split('\n').map(statement => statement.trim());
  assert.equal(statements.length, 4);
  const [begin, guard, forward, end] = statements;
  assert.equal(begin, 'begin');
  assert.equal(guard,
    'perform private.encounter_enforce_spell_slot_cast_turn_v1(p_caster_id,p_assignment_id,p_request_id);');
  assert.equal(forward, 'return public.encounter_cast_spell_v1_pre_1v(' + declared.join(',') + ');');
  assert.equal(end, 'end;');
});

test('the predecessor redirects Fire Bolt and retains the Cure Wounds healing path', () => {
  const migration = readFileSync(
    new URL('../../sql/20260730_01_tactical_legacy_attack_spell_hardening.sql', import.meta.url),
    'utf8'
  );
  const definition = migration.match(
    /create or replace function public\.encounter_cast_spell_v1\([^)]*\)[^$]*\$function\$([\s\S]*?)\$function\$;/
  );
  assert.ok(definition, 'expected the legacy v1 function body');
  const body = definition[1];
  const redirect = body.search(
    /if v_key='fire-bolt\|xphb' then\s*return public\.encounter_cast_spell_v11\(p_caster_id,p_assignment_id,p_target_id,p_slot_level,p_request_id\);\s*end if;/
  );
  const legacyLedger = body.indexOf('insert into public.encounter_command_requests');
  const cureWoundsOnly = body.search(
    /if v_key<>'cure-wounds\|xphb' then\s*raise exception '[^']+';\s*end if;/
  );
  const healing = body.indexOf('v_healing:=public.encounter_apply_healing_internal_v1(v_t.id,v_heal_total);');

  assert.ok(redirect >= 0, 'Fire Bolt must forward all five arguments to v11');
  assert.ok(legacyLedger > redirect, 'Fire Bolt must return before the legacy command ledger insert');
  assert.ok(cureWoundsOnly > legacyLedger, 'the legacy path must retain its Cure Wounds restriction');
  assert.ok(healing > cureWoundsOnly, 'the guarded Cure Wounds path must apply healing');
});

test('the v11 wrapper preserves the original Fire Bolt resolver', () => {
  const resolver = readFileSync(new URL('../../sql/20260729_04_tactical_guiding_bolt.sql', import.meta.url));
  const blob = createHash('sha1').update('blob ' + resolver.length + '\0').update(resolver).digest('hex');
  assert.equal(blob, 'f9eedc520b168012e4caf62ab2e2b9dc0f33f694');
  const definition = resolver.toString('utf8').match(
    /create or replace function public\.encounter_cast_spell_v11\(([^)]*)\)[^$]*\$function\$([\s\S]*?)\$function\$;/
  );
  assert.ok(definition, 'expected the original v11 resolver');
  const parameters = definition[1].split(',').map(argument => argument.trim());
  assert.deepEqual(parameters, [
    'p_caster_id uuid', 'p_assignment_id uuid', 'p_target_id uuid',
    'p_slot_level integer', 'p_request_id uuid',
  ]);
  assert.match(definition[2], /if v_key='fire-bolt\|xphb' then\s*v_die_size:=10; v_damage_type:='fire';/);

  const migration = readFileSync(new URL('../../sql/20260730_03_tactical_healing_word.sql', import.meta.url), 'utf8');
  const rename = migration.indexOf(
    'alter function public.encounter_cast_spell_v11(uuid,uuid,uuid,integer,uuid) rename to encounter_cast_spell_v11_pre_1v;'
  );
  const wrapper = migration.match(
    /create or replace function public\.encounter_cast_spell_v11\(([^)]*)\)[^$]*as \$\$([\s\S]*?)\$\$;/
  );
  assert.ok(wrapper && rename >= 0 && rename < wrapper.index, 'expected the rename before the replacement v11 wrapper');
  assert.deepEqual(wrapper[1].split(',').map(argument => argument.trim()), parameters);
  assert.deepEqual(wrapper[2].trim().split('\n').map(line => line.trim()), [
    'begin',
    'perform private.encounter_enforce_spell_slot_cast_turn_v1(p_caster_id,p_assignment_id,p_request_id);',
    'return public.encounter_cast_spell_v11_pre_1v(p_caster_id,p_assignment_id,p_target_id,p_slot_level,p_request_id);',
    'end;',
  ]);
});

test('historical Fire Bolt class-level tiers diverge at multiclass boundaries', () => {
  const migration = readFileSync(
    new URL('../../sql/20260729_04_tactical_guiding_bolt.sql', import.meta.url), 'utf8'
  );
  const fireBolt = migration.match(/if v_key='fire-bolt\|xphb' then([\s\S]*?)elsif/);
  assert.ok(fireBolt, 'expected the historical Fire Bolt calculation');
  const scaling = fireBolt[1].match(/v_dice_count:=case (.+) else (\d+) end;/);
  assert.ok(scaling, 'expected a tiered dice count with a default');
  const clause = /when coalesce\(\(v_profile->>'classLevel'\)::integer,1\)>=(\d+) then (\d+)/g;
  const tiers = [...scaling[1].matchAll(clause)].map(([, level, dice]) => [Number(level), Number(dice)]);
  assert.equal(scaling[1].replace(clause, '').trim(), '');
  assert.deepEqual(tiers, [[17, 4], [11, 3], [5, 2]]);
  assert.equal(Number(scaling[2]), 1);

  const diceAt = level => tiers.find(([threshold]) => level >= threshold)?.[1] ?? Number(scaling[2]);

  // Synthetic class breakdown. The historical progression row stores only the casting class.
  const classLevels = new Map([['wizard', 4], ['fighter', 1]]);
  const castingClassLevel = classLevels.get('wizard');
  const totalCharacterLevel = [...classLevels.values()].reduce((total, level) => total + level, 0);
  assert.deepEqual([castingClassLevel, totalCharacterLevel], [4, 5]);
  assert.deepEqual(
    [diceAt(castingClassLevel), diceAt(totalCharacterLevel)].map(count => count + 'd10'),
    ['1d10', '2d10']
  );
  for (const [classLevel, totalLevel, classDice, totalDice] of [
    [4, 5, 1, 2], [10, 11, 2, 3], [16, 17, 3, 4], [17, 17, 4, 4],
  ]) {
    assert.deepEqual([diceAt(classLevel), diceAt(totalLevel)], [classDice, totalDice]);
  }
});

test('the original v11 casting profile projects a class level without a total level', () => {
  const resolver = readFileSync(
    new URL('../../sql/20260729_04_tactical_guiding_bolt.sql', import.meta.url), 'utf8'
  );
  assert.match(resolver, /v_profile:=public\.encounter_spellcasting_profile_v1\(v_c\.id\);/);

  const migration = readFileSync(new URL('../../sql/20260727_12_tactical_spell_foundation.sql', import.meta.url));
  const blob = createHash('sha1').update('blob ' + migration.length + '\0').update(migration).digest('hex');
  assert.equal(blob, '736bc855baf8b8f0d30c59301f8fc4108be25a92');
  const profile = migration.toString('utf8').match(
    /create or replace function public\.encounter_spellcasting_profile_v1\([^)]*\)[^$]*\$function\$([\s\S]*?)\$function\$;/
  );
  assert.ok(profile, 'expected the original spellcasting profile body');
  assert.match(profile[1], /select cp\.class_id,cp\.class_level,[\s\S]*?into v_class_id,v_class_level,[\s\S]*?from public\.character_progression cp[\s\S]*?where cp\.character_id=v_participant\.character_id;/);

  const result = profile[1].match(/return jsonb_build_object\(([\s\S]*?)\);/);
  assert.ok(result, 'expected the profile return object');
  assert.match(result[1], /'classLevel',v_class_level,/);
  const keys = [...result[1].matchAll(/^\s*'([^']+)',/gm)].map(([, key]) => key);
  assert.deepEqual(keys, [
    'participantId', 'characterId', 'classId', 'classKey', 'className', 'classSource', 'ruleset',
    'classLevel', 'isClassCaster', 'castingAbility', 'castingAbilityScore', 'castingAbilityModifier',
    'proficiencyBonus', 'spellAttackBonus', 'spellSaveDc', 'casterProgression', 'preparedSpellsFormula',
    'canonicalSlotProgression', 'slotSnapshot', 'knownSpells',
  ]);
});

test('public level sources distinguish one progression row from the Forge sheet level', () => {
  const progression = readFileSync(
    new URL('../../sql/20260710_02_character_progression_foundation.sql', import.meta.url), 'utf8'
  );
  const table = progression.match(/create table if not exists public\.character_progression \(([\s\S]*?)^\);/m);
  assert.ok(table, 'expected the historical progression schema');
  assert.match(table[1], /character_id uuid primary key/);
  assert.match(table[1], /class_level integer not null/);

  const forge = readFileSync(
    new URL('../../sql/20260810_86_player_forge_source_magic_materialization.sql', import.meta.url), 'utf8'
  );
  assert.match(forge, /select coalesce\(cs\.sheet,'\{\}'::jsonb\) into v_sheet\s+from public\.character_sheets cs\s+where cs\.character_id=new\.character_id;/);
  assert.match(forge, /v_character_level := greatest\(1, least\(20, coalesce\(nullif\(v_sheet->>'level',''\)::integer, new\.class_level, 1\)\)\);/);
});

test('the original Forge writer initializes sheet and class level from one starting level', () => {
  const source = readFileSync(new URL('../../sql/20260804_01_multi_player_character_forge_v2.sql', import.meta.url));
  const blob = createHash('sha1').update('blob ' + source.length + '\0').update(source).digest('hex');
  assert.equal(blob, '84bae166ca2e6332cf40b57e60b039cd7a3a7181');
  const writer = source.toString('utf8');
  assert.match(writer, /v_level := coalesce\(nullif\(v_sheet->>'level', ''\)::integer, 1\);/);
  assert.match(writer, /where class_id = v_class\.id and class_level = v_level;/);
  assert.match(writer, /v_sheet := v_sheet \|\| jsonb_build_object\(\s*'classKey', v_class\.class_key,\s*'className', v_class\.class_name,\s*'class', v_class\.class_name,\s*'level', v_level,/);
  assert.match(writer, /insert into public\.character_sheets\(character_id, sheet, updated_at\)\s*values\(v_character_id, v_sheet, now\(\)\);/);
  assert.match(writer, /insert into public\.character_progression\(\s*character_id, class_id, class_level,[^)]*\)\s*values\(\s*v_character_id, v_class\.id, v_level,/);
});

test('the historical level-up writer advances the existing class and mirrors its level to the sheet', () => {
  const source = readFileSync(new URL('../../sql/20260808_19_source_aware_level_up_spell_access.sql', import.meta.url));
  const blob = createHash('sha1').update('blob ' + source.length + '\0').update(source).digest('hex');
  assert.equal(blob, 'ba4443302d37bb99532695e438bd1c0d0f1e4e5c');

  const migration = source.toString('utf8');
  const writer = migration.match(
    /create or replace function private\.complete_character_level_up_base_v3\(([\s\S]*?)revoke all on function private\.complete_character_level_up_base_v3/
  );
  assert.ok(writer, 'expected the historical base writer');
  assert.match(writer[1], /where class_id = v_progression\.class_id and class_level = v_progression\.class_level \+ 1;/);
  assert.match(writer[1], /'level', v_next\.class_level,/);
  assert.match(writer[1], /update public\.character_sheets set sheet = v_sheet/);
  assert.match(writer[1], /update public\.character_progression\s+set class_level = v_next\.class_level,/);
});

test('Fire Bolt boundary evidence uses reported dice and distinguishes critical hits', () => {
  const resolver = readFileSync(
    new URL('../../sql/20260729_04_tactical_guiding_bolt.sql', import.meta.url), 'utf8'
  );
  const criticalAdjustment = resolver.indexOf('if v_crit then v_dice_count:=v_dice_count*2; end if;');
  const resultProjection = resolver.indexOf(
    "'hit',v_hit,'critical',v_crit,'damageDice',v_dice_count::text||'d'||v_die_size::text"
  );
  assert.ok(criticalAdjustment >= 0, 'expected historical critical-hit doubling');
  assert.ok(resultProjection > criticalAdjustment, 'expected reported dice after the critical adjustment');
});

test('Cure Wounds locks one eligible slot and spends it with the caster Action', () => {
  const migration = readFileSync(
    new URL('../../sql/20260730_01_tactical_legacy_attack_spell_hardening.sql', import.meta.url), 'utf8'
  );
  const definition = migration.match(
    /create or replace function public\.encounter_cast_spell_v1\([^)]*\)[^$]*\$function\$([\s\S]*?)\$function\$;/
  );
  assert.ok(definition, 'expected the legacy v1 function body');
  const body = definition[1];
  const steps = [
    /if not v_c\.action_available then raise exception/,
    /if v_key<>'cure-wounds\|xphb' then/,
    /if p_slot_level is null or p_slot_level<v_spell\.level or p_slot_level>9 then raise exception/,
    /if v_slot_count=0 then raise exception[^;]*;\s*end if;\s*if v_slot_count>1 then raise exception/,
    /select \* into v_slot\s+from public\.encounter_spell_slots s\s+where s\.participant_id=v_c\.id and s\.slot_level=p_slot_level and s\.slots_remaining>0\s+for update;/,
    /v_healing:=public\.encounter_apply_healing_internal_v1/,
    /update public\.encounter_spell_slots set slots_remaining=slots_remaining-1[^\n]*where id=v_slot\.id;/,
    /update public\.encounter_participants set action_available=false[^\n]*where id=v_c\.id;/,
  ];
  let previousIndex = -1;
  for (const step of steps) {
    const index = body.search(step);
    assert.ok(index > previousIndex, 'missing or out-of-order source step: ' + step.source);
    previousIndex = index;
  }
});

test('the historical Cure Wounds duplicate path returns before resource writes', () => {
  const migration = readFileSync(
    new URL('../../sql/20260730_01_tactical_legacy_attack_spell_hardening.sql', import.meta.url), 'utf8'
  );
  const definition = migration.match(
    /create or replace function public\.encounter_cast_spell_v1\([^)]*\)[^$]*\$function\$([\s\S]*?)\$function\$;/
  );
  assert.ok(definition, 'expected the legacy v1 function body');

  const body = definition[1];
  const duplicate = body.match(
    /on conflict\(request_id\) do nothing;\s*get diagnostics v_inserted=row_count;\s*if v_inserted=0 then[\s\S]*?return coalesce\(v_existing\.result,jsonb_build_object\('duplicate',true,'pending',true\)\);\s*end if;/
  );
  assert.ok(duplicate, 'expected the cached or pending return on duplicate insert');
  const afterDuplicate = duplicate.index + duplicate[0].length;
  const writes = [
    'v_healing:=public.encounter_apply_healing_internal_v1',
    'update public.encounter_spell_slots set slots_remaining=slots_remaining-1',
    'update public.encounter_participants set action_available=false',
    'update public.encounter_command_requests set result=v_result',
  ];
  for (const write of writes) {
    assert.ok(body.indexOf(write) >= afterDuplicate, write + ' must follow the duplicate return');
  }
});

test('the historical healing helper preserves defeat when blocked and clears it on the normal path', () => {
  const migration = readFileSync(new URL('../../sql/20260728_07_tactical_chill_touch.sql', import.meta.url));
  const blob = createHash('sha1').update('blob ' + migration.length + '\0').update(migration).digest('hex');
  assert.equal(blob, 'dee0539d8f5401af0ed8cdb08891a1db135db1cb');
  const definition = migration.toString('utf8').match(
    /create or replace function public\.encounter_apply_healing_internal_v1\([^)]*\)[^$]*\$function\$([\s\S]*?)\$function\$;/
  );
  assert.ok(definition, 'expected the pinned healing helper');
  const body = definition[1];
  const blocked = body.match(/if found then\s*return jsonb_build_object\(([\s\S]*?)\);\s*end if;/);
  assert.ok(blocked, 'expected an early return for the active healing block');
  assert.match(blocked[1], /'healing',0,[\s\S]*?'targetHp',v_before,[\s\S]*?'targetDefeated',v_t\.is_defeated/);

  const normal = body.slice(blocked.index + blocked[0].length);
  assert.match(normal, /v_after:=least\(v_max,v_before\+p_amount\);/);
  assert.match(normal, /update public\.encounter_participants\s+set current_hp=v_after,is_defeated=false,[^\n]*\s+where id=v_t\.id;/);
});

test('historical Cure Wounds reports blocked healing and still spends the cast resources', () => {
  const migration = readFileSync(
    new URL('../../sql/20260730_01_tactical_legacy_attack_spell_hardening.sql', import.meta.url), 'utf8'
  );
  const definition = migration.match(
    /create or replace function public\.encounter_cast_spell_v1\([^)]*\)[^$]*\$function\$([\s\S]*?)\$function\$;/
  );
  assert.ok(definition, 'expected the legacy v1 function body');
  const result = definition[1].match(
    /v_healing:=public\.encounter_apply_healing_internal_v1\(v_t\.id,v_heal_total\);\s*v_result:=jsonb_build_object\(([\s\S]*?)\);\s*update public\.encounter_spell_slots set slots_remaining=slots_remaining-1[^\n]*where id=v_slot\.id;\s*v_result:=v_result\|\|jsonb_build_object\('slotRemaining',v_slot\.slots_remaining-1,[^\n]*\);\s*update public\.encounter_participants set action_available=false/
  );
  assert.ok(result, 'expected a straight path from healing result to slot and Action spend');
  assert.match(result[1], /'healingRequested',v_heal_total,'healing',v_healing/);

  const page = readFileSync(new URL('../../pages/encounters/combat.js', import.meta.url), 'utf8');
  assert.match(page, /if \(data\?\.healing\?\.healingPrevented\) \{\s*return .Cure Wounds was cast, but [^\n]+could not regain Hit Points[^\n]+slots remain/);
});

test('the historical Chill Touch block expires at the source’s next turn end', () => {
  const migration = readFileSync(new URL('../../sql/20260728_07_tactical_chill_touch.sql', import.meta.url), 'utf8');
  assert.match(migration, /v_effect:=private\.encounter_apply_source_turn_end_effect_v1\(\s*v_t\.id,v_c\.id,'chill_touch_no_healing',2,/);
  assert.match(migration, /v_t\.encounter_id,v_t\.id,v_s\.id,v_key,p_source_turn_ends,\s*'source_turn_end'/);
  const turnEnd = migration.match(
    /create or replace function public\.encounter_end_turn_v1\([^)]*\)[^$]*\$function\$([\s\S]*?)\$function\$;/
  );
  assert.ok(turnEnd, 'expected the historical turn-end function');
  assert.match(turnEnd[1], /expiry_trigger='source_turn_end'\s+and source_participant_id=v_p\.id\s+and remaining_target_turn_starts=1[\s\S]*?delete from public\.encounter_timed_effects where id=v_fx\.id;\s*end loop;\s*update public\.encounter_timed_effects\s+set remaining_target_turn_starts=remaining_target_turn_starts-1[^\n]*\s+where encounter_id=v_e\.id\s+and expiry_trigger='source_turn_end'\s+and source_participant_id=v_p\.id\s+and remaining_target_turn_starts>1;/);
});

test('Chill Touch refreshes one block and checks for an active source conflict', () => {
  const migration = readFileSync(new URL('../../sql/20260728_07_tactical_chill_touch.sql', import.meta.url), 'utf8');
  const refresh = migration.match(/on conflict\(participant_id,effect_key\) do update set([\s\S]*?)returning id into v_id;/);
  assert.ok(refresh, 'expected one effect row per target and effect key');
  assert.match(refresh[1], /source_participant_id=excluded\.source_participant_id/);
  assert.match(refresh[1], /remaining_target_turn_starts=excluded\.remaining_target_turn_starts/);
  assert.match(refresh[1], /expiry_trigger='source_turn_end'/);
  assert.match(migration, /fx\.participant_id=p_target_id\s+and fx\.effect_key='chill_touch_no_healing'\s+and fx\.remaining_target_turn_starts>0\s+and fx\.source_participant_id is distinct from p_caster_id\s+\) then\s+raise exception 'Overlapping Chill Touch healing locks from different casters remain GM-assisted'/);
});

test('blocked Healing Word reports the helper result and spends the slot and Bonus Action', () => {
  const migration = readFileSync(new URL('../../sql/20260730_03_tactical_healing_word.sql', import.meta.url), 'utf8');
  const definition = migration.match(
    /create or replace function public\.encounter_cast_spell_v13\([^)]*\)[^$]*as \$\$([\s\S]*?)\$\$;/
  );
  assert.ok(definition, 'expected the historical v13 function');
  const spend = definition[1].match(
    /v_healing:=public\.encounter_apply_healing_internal_v1\(v_t\.id,v_heal_total\);\s*v_result:=jsonb_build_object\(([\s\S]*?)\);\s*update public\.encounter_spell_slots set slots_remaining=slots_remaining-1[^\n]*where id=v_slot\.id;\s*v_result:=v_result\|\|jsonb_build_object\('slotRemaining',v_slot\.slots_remaining-1,[^\n]*\);\s*update public\.encounter_participants set bonus_action_available=false/
  );
  assert.ok(spend, 'expected the helper result to flow directly into resource spending');
  assert.match(spend[1], /'actionType','bonus_action'/);
  assert.match(spend[1], /'healing',v_healing/);
  assert.doesNotMatch(definition[1], /set action_available\s*=\s*false/);

  const page = readFileSync(new URL('../../pages/encounters/combat.js', import.meta.url), 'utf8');
  assert.match(page, /if \(data\?\.healing\?\.healingPrevented\) \{\s*return .Healing Word was cast, but [^\n]+could not regain Hit Points[^\n]+Bonus Action spent; Action unchanged\./);
});

test('both historical healing casts use the same one-slot-per-turn ledger check', () => {
  const migration = readFileSync(new URL('../../sql/20260730_03_tactical_healing_word.sql', import.meta.url), 'utf8');
  const guard = migration.match(
    /create or replace function private\.encounter_enforce_spell_slot_cast_turn_v1\([^)]*\)[^$]*as \$\$([\s\S]*?)\$\$;/
  );
  assert.ok(guard, 'expected the historical turn guard');
  assert.match(guard[1], /if not found or coalesce\(v_level,0\)<=0 then return; end if;/);
  assert.match(guard[1], /from public\.encounters where id=v_p\.encounter_id for update;/);
  assert.match(guard[1], /l\.encounter_id=v_e\.id\s+and l\.round=v_e\.round\s+and l\.turn_index=v_e\.turn_index\s+and l\.actor_participant_id=v_p\.id\s+and l\.event_type='spell_cast'/);
  assert.match(guard[1], /coalesce\(nullif\(l\.detail->>'slotLevel',''\)::integer,0\)>0\s+and coalesce\(l\.detail->>'requestId',''\)<>v_request_text/);

  // The v1 wrapper check already pins its call before forwarding to the original resolver.
  const healingWord = migration.match(
    /create or replace function public\.encounter_cast_spell_v13\([^)]*\)[^$]*as \$\$([\s\S]*?)\$\$;/
  );
  assert.ok(healingWord, 'expected the historical Healing Word resolver');
  const guardCall = healingWord[1].indexOf(
    'perform private.encounter_enforce_spell_slot_cast_turn_v1(v_c.id,v_assignment.id,p_request_id);'
  );
  const slotSpend = healingWord[1].indexOf('update public.encounter_spell_slots set slots_remaining=slots_remaining-1');
  assert.ok(guardCall >= 0 && slotSpend > guardCall, 'Healing Word must check the turn before spending');
});

test('the turn writer advances the round and turn keys used by the slot guard', () => {
  const migration = readFileSync(new URL('../../sql/20260730_02_tactical_vicious_mockery.sql', import.meta.url));
  const blob = createHash('sha1').update('blob ' + migration.length + '\0').update(migration).digest('hex');
  assert.equal(blob, '19dfdcbee1d57d6c8e9c0bde1793e8d1ab8af3b7');
  const source = migration.toString('utf8');
  const start = source.indexOf('create or replace function public.encounter_end_turn_v1(');
  const end = source.indexOf('revoke all on function public.encounter_end_turn_v1', start);
  assert.ok(start >= 0 && end > start, 'expected the historical turn writer');
  const writer = source.slice(start, end);
  assert.match(writer, /v_next_pos:=case when v_current_pos>=v_count then 1 else v_current_pos\+1 end;/);
  assert.match(writer, /v_round:=case when v_next_pos=1 then greatest\(1,v_e\.round\)\+1 else greatest\(1,v_e\.round\) end;/);
  assert.match(writer, /update public\.encounter_participants set[^\n]*\baction_available=true,bonus_action_available=true[^\n]*where id=v_next_id;/);
  assert.match(writer, /update public\.encounters set active_participant_id=v_next_id,round=v_round,turn_index=v_next_pos-1,[^\n]*where id=v_e\.id;/);
});

test('historical healing casts scale dice by slot and add the modifier once', () => {
  const cases = [
    {
      path: '20260730_01_tactical_legacy_attack_spell_hardening.sql',
      rpc: 'encounter_cast_spell_v1',
      die: /v_die_size integer:=8;/,
      roll: /floor\(random\(\)\*v_die_size\)::integer\+1/,
    },
    {
      path: '20260730_03_tactical_healing_word.sql',
      rpc: 'encounter_cast_spell_v13',
      die: /'healingDice',v_dice_count::text\|\|'d4'/,
      roll: /floor\(random\(\)\*4\)::integer\+1/,
    },
  ];
  for (const { path, rpc, die, roll } of cases) {
    const migration = readFileSync(new URL('../../sql/' + path, import.meta.url), 'utf8');
    const start = migration.indexOf('create or replace function public.' + rpc + '(');
    const end = migration.indexOf('revoke all on function public.' + rpc + '(', start);
    assert.ok(start >= 0 && end > start, rpc);
    const body = migration.slice(start, end);
    assert.match(body, die);
    const formula = body.match(
      /v_dice_count:=2\*p_slot_level;\s*for v_i in 1\.\.v_dice_count loop\s*v_heal_roll:=v_heal_roll\+([^;]+);\s*end loop;\s*v_heal_total:=greatest\(0,v_heal_roll\+v_cast_mod\);/
    );
    assert.ok(formula, rpc + ' adds the modifier after the dice loop and floors the total at zero');
    assert.match(formula[1], roll);
  }
});

test('historical healing casts share ability lookup but differ in the canonical-class check', () => {
  for (const [file, rpc, allowed] of [
    ['20260730_01_tactical_legacy_attack_spell_hardening.sql', 'encounter_cast_spell_v1', "'str','dex','con','int','wis','cha'"],
    ['20260730_03_tactical_healing_word.sql', 'encounter_cast_spell_v13', "'int','wis','cha'"],
  ]) {
    const migration = readFileSync(new URL('../../sql/' + file, import.meta.url), 'utf8');
    const start = migration.indexOf('create or replace function public.' + rpc + '(');
    const end = migration.indexOf('revoke all on function public.' + rpc + '(', start);
    assert.ok(start >= 0 && end > start, rpc);
    const body = migration.slice(start, end);
    assert.match(body, /v_profile:=public\.encounter_spellcasting_profile_v1\(v_c\.id\);/);
    assert.match(body, /v_casting_ability:=lower\(coalesce\(nullif\(btrim\(v_assignment\.casting_stat\),''\),v_profile->>'castingAbility',''\)\);/);
    assert.ok(body.includes('if v_casting_ability not in (' + allowed + ')'));
    assert.match(body, /v_casting_score:=private\.encounter_ability_score_v1\(v_c\.character_id,v_casting_ability\);\s*v_cast_mod:=floor\(\(coalesce\(v_casting_score,10\)-10\)\/2\.0\)::integer;/);
    const canonicalCheck = "if v_casting_ability<>lower(coalesce(v_profile->>'castingAbility','')) then raise exception";
    assert.equal(body.includes(canonicalCheck), rpc === 'encounter_cast_spell_v13', rpc);
    assert.match(body, /if lower\(coalesce\(v_assignment\.source_type,''\)\)<>'class' then/);
    assert.match(body, /if not coalesce\(\(v_profile->>'isClassCaster'\)::boolean,false\) then/);
    if (rpc === 'encounter_cast_spell_v13') {
      assert.match(body, /v_class_name:=lower\(coalesce\(v_profile->>'className',''\)\);/);
      assert.match(body, /if lower\(coalesce\(v_assignment\.source_label,''\)\)<>v_class_name then raise exception/);
      assert.match(body, /if not exists\(select 1 from unnest\(v_spell\.classes\) cls where lower\(cls\)=v_class_name\) then raise exception/);
    } else {
      assert.doesNotMatch(body, /v_assignment\.source_label|v_spell\.classes/);
    }
  }
});

test('historical Forge creation validates the class list before assigning class spell metadata', () => {
  const migration = readFileSync(
    new URL('../../sql/20260804_01_multi_player_character_forge_v2.sql', import.meta.url), 'utf8'
  );
  const membership = migration.match(
    /select \* into v_spell from public\.spells_catalog where id = v_spell_id;[\s\S]*?if not exists \(\s*select 1 from unnest\(coalesce\(v_spell\.classes, '\{\}'::text\[\]\)\) class_name\s+where lower\(class_name\) = lower\(v_class\.class_name\)\s*\) then\s*raise exception '% is not on the % class spell list\.', v_spell\.name, v_class\.class_name;\s*end if;/
  );
  assert.ok(membership, 'expected selected spell membership validation');
  const afterMembership = migration.slice(membership.index + membership[0].length);
  assert.match(afterMembership, /insert into public\.character_spells\(\s*character_id, spell_id, source_type, source_label, prepared, always_available, casting_stat, raw_payload\s*\) values\(\s*v_character_id, v_spell_id, 'class', v_class\.class_name,\s*case when v_spell\.level = 0 then true else v_prepared end,\s*v_spell\.level = 0,\s*v_class\.spellcasting_ability,/);
});

test('historical level-up checks spell access before writing class assignment metadata', () => {
  const migration = readFileSync(
    new URL('../../sql/20260808_19_source_aware_level_up_spell_access.sql', import.meta.url), 'utf8'
  );
  const writer = migration.match(
    /create or replace function private\.complete_character_level_up_base_v3\(([\s\S]*?)revoke all on function private\.complete_character_level_up_base_v3/
  );
  assert.ok(writer, 'expected the historical base writer');
  const access = writer[1].match(
    /v_spell_access := private\.level_up_spell_access_v1\(p_character_id, v_next\.class_level, v_spell\.id\);\s*if v_spell_access is null then\s*raise exception[^;]+;\s*end if;/
  );
  assert.ok(access, 'expected the level-specific access check');
  assert.match(writer[1].slice(access.index + access[0].length),
    /insert into public\.character_spells\(\s*character_id, spell_id, source_type, source_key, source_label,\s*known, prepared, always_available, casting_stat, raw_payload\s*\) values \(\s*p_character_id, v_spell\.id, 'class', v_class\.class_key, v_class\.class_name,\s*true, case when v_spell\.level = 0 then true else v_prepared end,\s*v_spell\.level = 0, v_class\.spellcasting_ability,\s*jsonb_build_object\(\s*'grantedAtLevel', v_next\.class_level,\s*'rulesetSource', v_class\.source,\s*'creator', 'level_up_v3',\s*'accessType', v_spell_access/);
});

test('historical level-up preserves distinct spell access reasons and precedence', () => {
  const migration = readFileSync(
    new URL('../../sql/20260808_19_source_aware_level_up_spell_access.sql', import.meta.url), 'utf8'
  );
  const definition = migration.match(
    /create or replace function private\.level_up_spell_access_v1\([^)]*\)[^$]*as \$\$([\s\S]*?)\$\$;/
  );
  assert.ok(definition, 'expected the pinned access helper');
  const body = definition[1];
  assert.match(body, /where lower\(listed\) = lower\(v_class\.class_name\)\s*\) then\s*return 'class';/);
  assert.match(body, /lower\(v_class\.class_key\) = 'bard'\s+and upper\(v_class\.source\) = 'XPHB'\s+and v_to >= 10[\s\S]*?where lower\(listed\) in \('bard', 'cleric', 'druid', 'wizard'\)\s*\)\s*then\s*return 'magical-secrets';/);
  assert.match(body, /private\.normalize_player_choice_name_v1\(expanded\.spell_name\)\s*=\s*private\.normalize_player_choice_name_v1\(v_spell\.name\)\s*\) then\s*return 'background-expanded';/);
  assert.deepEqual([...body.matchAll(/return '([^']+)';/g)].map(([, reason]) => reason), [
    'class', 'magical-secrets', 'background-expanded',
  ]);
  assert.match(body, /return null;\s*end;\s*$/);
});

test('historical Healing Word treats self as distance zero and checks other targets for sight and range', () => {
  const migration = readFileSync(new URL('../../sql/20260730_03_tactical_healing_word.sql', import.meta.url), 'utf8');
  const start = migration.indexOf('create or replace function public.encounter_cast_spell_v13(');
  assert.ok(start >= 0, 'expected the historical Healing Word resolver');
  const body = migration.slice(start);
  const targeting = body.match(/if p_target_id=v_c\.id then\s*v_targeting:=jsonb_build_object\(([^;]+)\);\s*v_dist_ft:=0;\s*else([\s\S]*?)end if;\s*if v_dist_ft>60 then raise exception 'Target is beyond Healing Word range'; end if;/);
  assert.ok(targeting, 'expected both target paths followed by the 60-foot limit');
  assert.match(targeting[1], /'distanceFt',0,'hasLineOfSight',true/);
  assert.match(targeting[2], /v_targeting:=public\.encounter_targeting_context_internal_v1\(v_c\.id,v_t\.id\);/);
  assert.match(targeting[2], /if not coalesce\(\(v_targeting->>'hasLineOfSight'\)::boolean,false\) then raise exception/);
  assert.match(targeting[2], /v_dist_ft:=coalesce\(\(v_targeting->>'distanceFt'\)::integer,0\);/);
  assert.ok(body.indexOf('v_healing:=public.encounter_apply_healing_internal_v1') > targeting.index);
});

test('the historical targeting helper preserves shared healing spell range and sight inputs', () => {
  const migration = readFileSync(new URL('../../sql/20260727_09_los_cover_saves_damage.sql', import.meta.url));
  const blob = createHash('sha1').update('blob ' + migration.length + '\0').update(migration).digest('hex');
  assert.equal(blob, '711c3fee3138450b184cd95096138fca31de7e0e');
  const source = migration.toString('utf8');
  const start = source.indexOf('create or replace function public.encounter_targeting_context_internal_v1(');
  assert.ok(start >= 0, 'expected the historical targeting helper');
  const body = source.slice(start).split('$function$;')[0];
  assert.match(body, /v_dist_hex := greatest\(abs\(v_t\.q-v_a\.q\),abs\(v_t\.r-v_a\.r\),abs\(\(v_t\.q-v_a\.q\)\+\(v_t\.r-v_a\.r\)\)\);/);
  const distance = body.match(/'distanceHex',v_dist_hex,'distanceFt',v_dist_hex\*(\d+)/);
  assert.ok(distance, 'expected distance in hexes and feet');
  const feetPerHex = Number(distance[1]);
  assert.equal(feetPerHex, 5);
  assert.equal(12 * feetPerHex, 60);
  assert.equal(13 * feetPerHex, 65);
  assert.match(body, /v_line := public\.encounter_hex_line_internal_v1\(v_a\.q,v_a\.r,v_t\.q,v_t\.r\);/);
  assert.match(body, /for v_cell in select value from jsonb_array_elements\(v_line\) loop\s*v_index := v_index\+1;\s*if v_index=1 then continue; end if;/);
  assert.match(body, /where map_id=v_e\.map_id and q=v_q and r=v_r/);
  assert.match(body, /if v_obj\.blocks_los or v_obj\.cover_level='total' then\s*v_blocked:=true;/);
  assert.match(body, /'hasLineOfSight',not v_blocked,\s*'coverLevel',case when v_blocked then 'total' else v_cover end/);
});

test('historical Cure Wounds requires clear sight and at most five feet before healing', () => {
  const migration = readFileSync(
    new URL('../../sql/20260730_01_tactical_legacy_attack_spell_hardening.sql', import.meta.url), 'utf8'
  );
  const resolver = migration.match(
    /create or replace function public\.encounter_cast_spell_v1\(([\s\S]*?)revoke all on function public\.encounter_cast_spell_v1\(/
  );
  assert.ok(resolver, 'expected the historical Cure Wounds resolver');
  const body = resolver[1];
  const targeting = body.match(
    /v_targeting:=public\.encounter_targeting_context_internal_v1\(v_c\.id,v_t\.id\);\s*if not coalesce\(\(v_targeting->>'hasLineOfSight'\)::boolean,false\) then\s*raise exception[^;]+;\s*end if;\s*v_dist_ft:=coalesce\(\(v_targeting->>'distanceFt'\)::integer,0\);/
  );
  assert.ok(targeting, 'expected the sight check and distance from the shared helper');
  const range = body.match(/if v_dist_ft>5 then raise exception 'Cure Wounds requires a target within 5 feet'; end if;/);
  assert.ok(range && range.index >= targeting.index + targeting[0].length,
    'expected the strict five-foot limit after targeting');
  const beforeRange = body.slice(0, range.index);
  assert.match(beforeRange, /insert into public\.encounter_command_requests\(/);
  const effects = [
    /v_healing:=public\.encounter_apply_healing_internal_v1\(v_t\.id,v_heal_total\);/,
    /update public\.encounter_spell_slots set slots_remaining=slots_remaining-1\b/,
    /update public\.encounter_participants set action_available=false\b/,
    /insert into public\.encounter_combat_log\(/,
    /update public\.encounters set version=version\+1\b/,
    /update public\.encounter_command_requests set result=v_result where request_id=p_request_id;/,
  ];
  let previousIndex = range.index;
  for (const effect of effects) {
    const index = body.search(effect);
    assert.ok(index > previousIndex, 'expected ordered effect after range check: ' + effect);
    previousIndex = index;
  }
});

test('the historical signed Cure Wounds fixture supplies a fixed five-foot distance', () => {
  const fixture = readFileSync(new URL('../../scripts/fixtures/p1_3_legacy_real_jwt_local_pg17.sql', import.meta.url), 'utf8');
  const targeting = fixture.match(
    /CREATE FUNCTION public\.encounter_targeting_context_internal_v1\([^)]*\)[^$]*\$target\$\s*SELECT '([^']+)'::jsonb \$target\$/
  );
  assert.ok(targeting, 'expected the signed fixture targeting substitute');
  assert.deepEqual(JSON.parse(targeting[1]), {
    hasLineOfSight: true, distanceFt: 5, coverLevel: 'none',
  });
});

test('the #317 fixture preserves the #309/#312 Cure Wounds resolver body', () => {
  const archived = readFileSync(
    new URL('../../sql/20260730_01_tactical_legacy_attack_spell_hardening.sql', import.meta.url), 'utf8'
  );
  const fixture = readFileSync(
    new URL('../../scripts/fixtures/p1_3_legacy_v9_to_v1_live_source_pg16.sql', import.meta.url), 'utf8'
  );
  const original = archived.match(
    /create or replace function public\.encounter_cast_spell_v1\([^)]*\)[^$]*\$function\$([\s\S]*?)\$function\$;/i
  );
  const preserved = fixture.match(
    /create or replace function public\.encounter_cast_spell_v1_pre_1v\([^)]*\)[^$]*\$function\$([\s\S]*?)\$function\$;/i
  );
  assert.ok(original && preserved, 'expected both archived resolver definitions');
  assert.equal(preserved[1], original[1].replace(
    '  -- Resolve only enough metadata to redirect the legacy Fire Bolt entry point.\n', ''
  ));
});

test('the #317 legacy fixture routes XPHB Cure Wounds from v9 to the archived resolver', () => {
  const fixture = readFileSync(
    new URL('../../scripts/fixtures/p1_3_legacy_v9_to_v1_live_source_pg16.sql', import.meta.url), 'utf8'
  );
  const definitions = new Map([...fixture.matchAll(
    /create or replace function public\.encounter_cast_spell_(v\w+)\([^)]*\)[^$]*\$function\$([\s\S]*?)\$function\$;/gi
  )].map(([, version, body]) => [version, body]));

  for (const [from, to, condition] of [
    ['v9', 'v8', /if v_key='chill-touch\|xphb' then [^;]+; end if;\s*$/],
    ['v8', 'v7', /if v_key='ray-of-frost\|xphb' then [^;]+; end if;\s*$/],
    ['v7', 'v6', /if v_key='shocking-grasp\|xphb' then [^;]+; end if;\s*$/],
    ['v6', 'v6_pre_1v', /perform private\.encounter_enforce_spell_slot_cast_turn_v1\([^;]+\);\s*$/],
    ['v6_pre_1v', 'v5', /if v_key in \([^)]*'cure-wounds\|xphb'[^)]*\) then\s*$/],
    ['v5', 'v5_pre_1v', /perform private\.encounter_enforce_spell_slot_cast_turn_v1\([^;]+\);\s*$/],
    ['v5_pre_1v', 'v4', /if v_key in \([^)]*'cure-wounds\|xphb'[^)]*\) then\s*$/],
    ['v4', 'v3', /if v_key='poison-spray\|xphb' then [^;]+; end if;\s*$/],
    ['v3', 'v2', /if v_key in \([^)]*'cure-wounds\|xphb'[^)]*\) then\s*$/],
    ['v2', 'v1', /if v_key in \([^)]*'cure-wounds\|xphb'[^)]*\) then\s*$/],
    ['v1', 'v1_pre_1v', /perform private\.encounter_enforce_spell_slot_cast_turn_v1\([^;]+\);\s*$/],
  ]) {
    const body = definitions.get(from);
    assert.ok(body && definitions.has(to), from + ' → ' + to);
    const call = body.match(/return public\.encounter_cast_spell_(v\w+)\(\s*p_caster_id,\s*p_assignment_id,\s*p_target_id,\s*p_slot_level,\s*p_request_id\s*\);/g);
    const expectedCall = call?.find(statement => statement.startsWith('return public.encounter_cast_spell_' + to + '('));
    assert.ok(expectedCall, 'expected argument-preserving dispatch from ' + from + ' to ' + to);
    assert.match(body.slice(0, body.indexOf(expectedCall)), condition, from);
  }
});

test('the historical signed fixture checks request cleanup for an outsider Cure Wounds denial', () => {
  const script = readFileSync(
    new URL('../../scripts/test_p1_3_legacy_real_jwt_local.mjs', import.meta.url), 'utf8'
  );
  const denial = script.match(
    /const outsiderRequest = randomUUID\(\);\s*denied\(await cast\(b\.supabase, caster, spell, ally, 1, outsiderRequest\), "Outsider cast"\);([\s\S]*?)console\.log\("PASS 49:/
  );
  assert.ok(denial, 'expected the historical signed denial with an explicit request ID');
  assert.ok(denial[1].includes(
    "assert.equal(number(\"SELECT count(*) FROM public.encounter_command_requests WHERE request_id='\" + outsiderRequest + \"'\"), 0);"
  ), 'expected the fixture to check absence of that same request');
  assert.ok(denial[1].includes(
    "assert.equal(number(\"SELECT slots_remaining FROM public.encounter_spell_slots WHERE id='\" + id(4011) + \"'\"), 1);"
  ), 'expected the fixture to check that the slot remains available');
});

test('the archived Cure Wounds resolver checks control and target visibility before targeting', () => {
  const fixture = readFileSync(
    new URL('../../scripts/fixtures/p1_3_legacy_v9_to_v1_live_source_pg16.sql', import.meta.url), 'utf8'
  );
  const resolver = fixture.match(
    /create or replace function public\.encounter_cast_spell_v1_pre_1v\([^)]*\)[^$]*\$function\$([\s\S]*?)\$function\$;/i
  );
  assert.ok(resolver, 'expected the archived Cure Wounds body');
  const body = resolver[1];
  const insert = body.indexOf('insert into public.encounter_command_requests(');
  const denial = body.match(
    /if v_role<>'service_role' and not public\.encounter_can_control_participant_v1\(v_c\.id\) then\s*raise exception 'Not authorized to control this participant';/
  );
  assert.ok(insert >= 0 && denial && denial.index > insert, 'expected the control denial after request insertion');
  const hidden = body.match(
    /if v_t\.is_hidden\s+and v_role<>'service_role'\s+and v_t\.controller_user_id is distinct from v_uid\s+and \(v_uid is null or not public\.is_admin\(v_uid\)\) then\s*raise exception 'Target is hidden from this controller';/
  );
  assert.ok(hidden && hidden.index > denial.index, 'expected the hidden-target check after caster control');
  assert.ok(body.indexOf('v_targeting:=public.encounter_targeting_context_internal_v1(') > hidden.index,
    'expected visibility to be checked before targeting');
  assert.ok(body.indexOf('update public.encounter_spell_slots set slots_remaining=slots_remaining-1') > hidden.index,
    'expected visibility to be checked before spending a slot');
});

test('the original #317 signed workflow loads and runs the guarded replay and reaction fixtures', () => {
  const workflow = readFileSync(
    new URL('../../.github/workflows/validate-p1-3-legacy-real-auth.yml', import.meta.url), 'utf8'
  );
  const step = workflow.match(
    /- name: Load original deployed SQL against local Auth-only database and verify signed-in behavior\r?\n([\s\S]*?)(?=\n\s*- name:|$)/
  );
  assert.ok(step, 'expected the historical signed verification step');
  assert.match(step[1],
    /^\s*psql -X -v ON_ERROR_STOP=1 -f scripts\/fixtures\/p1_3_guarded_replay_candidate_pg17\.sql\r?\n\s*node scripts\/test_p1_3_guarded_candidate_local_jwt\.mjs\s*$/m);
  assert.match(step[1],
    /^\s*psql -X -v ON_ERROR_STOP=1 -f scripts\/fixtures\/p1_3_turn_move_reaction_guarded_pg17\.sql\r?\n\s*node scripts\/test_p1_3_turn_move_reaction_local_jwt\.mjs\s*$/m);
  assert.match(step[1],
    /^\s*psql -X -v ON_ERROR_STOP=1 -f scripts\/fixtures\/p1_3_unarmed_reaction_attack_research_pg17\.sql\r?\n\s*node scripts\/test_p1_3_unarmed_reaction_attack_local_jwt\.mjs\s*$/m);
  assert.match(step[1],
    /^\s*psql -X -v ON_ERROR_STOP=1 -f scripts\/fixtures\/p1_3_original_equipped_weapon_research_pg17\.sql\r?\n\s*node scripts\/test_p1_3_original_equipped_weapon_local_jwt\.mjs\s*$/m);
});

test('the #317 guarded spell fixture exercises Cure Wounds through the candidate entry point', () => {
  const script = readFileSync(
    new URL('../../scripts/test_p1_3_guarded_candidate_local_jwt.mjs', import.meta.url), 'utf8'
  );
  const seed = readFileSync(
    new URL('../../scripts/fixtures/p1_3_legacy_real_jwt_local_pg17.sql', import.meta.url), 'utf8'
  );
  const fixture = readFileSync(
    new URL('../../scripts/fixtures/p1_3_guarded_replay_candidate_pg17.sql', import.meta.url), 'utf8'
  );
  assert.match(script, /const ccast=\([^)]*\)=>who\.rpc\("p13_candidate_cast_spell_v1",/);
  assert.match(script, /spell1=id\(3011\),spell2=id\(3015\)/);
  for (const assignment of [3011, 3015]) {
    const row = new RegExp('p13_auth_uuid\\(' + assignment + '\\),public\\.p13_auth_uuid\\(\\d+\\),public\\.p13_auth_uuid\\(2011\\)');
    assert.match(seed, row);
  }
  assert.match(seed, /p13_auth_uuid\(2011\),'cure-wounds\|xphb'/);
  assert.match(fixture, /v_result:=public\.encounter_cast_spell_v9\(\s*p_caster_id,p_assignment_id,p_target_id,p_slot_level,p_request_id\);/);
});

test('the #317 signed direct-v9 denial matches the disposable grant assertion', () => {
  const fixture = readFileSync(
    new URL('../../scripts/fixtures/p1_3_guarded_replay_candidate_pg17.sql', import.meta.url), 'utf8'
  );
  const script = readFileSync(
    new URL('../../scripts/test_p1_3_guarded_candidate_local_jwt.mjs', import.meta.url), 'utf8'
  );
  assert.match(fixture, /REVOKE ALL ON FUNCTION public\.encounter_cast_spell_v9\(uuid,uuid,uuid,integer,uuid\)\s+FROM PUBLIC,anon,authenticated;/);
  assert.match(fixture, /IF has_function_privilege\('authenticated','public\.encounter_cast_spell_v9\(uuid,uuid,uuid,integer,uuid\)','EXECUTE'\)[\s\S]*?THEN RAISE EXCEPTION 'P13 invalid public function grants'; END IF;/);
  assert.match(script, /const original=await c\.client\.rpc\("encounter_cast_spell_v9",\{[^}]+\}\);\s*assert\.ok\(original\.error\);assert\.equal\(original\.error\.code,"42501"\);/);
});

test('the #317 disposable seed installs legacy wrappers before resetting spell RPC grants', () => {
  const seed = readFileSync(
    new URL('../../scripts/fixtures/p1_3_legacy_real_jwt_local_pg17.sql', import.meta.url), 'utf8'
  );
  const install = seed.indexOf('\\i scripts/fixtures/p1_3_legacy_v9_to_v1_live_source_pg16.sql');
  const reset = seed.indexOf('REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC,anon,authenticated;');
  assert.ok(install >= 0 && reset > install, 'expected legacy wrappers to exist before the schema-wide reset');
  const spellGrants = [...seed.slice(reset).matchAll(
    /^GRANT EXECUTE ON FUNCTION public\.(encounter_cast_spell_\w+)\([^)]*\)\s+TO authenticated;/gim
  )].map(([, name]) => name);
  assert.deepEqual(spellGrants, ['encounter_cast_spell_v9']);
});

test('the #317 guarded fixture grants the candidate entries and checks direct core-action denial', () => {
  const fixture = readFileSync(
    new URL('../../scripts/fixtures/p1_3_guarded_replay_candidate_pg17.sql', import.meta.url), 'utf8'
  );
  const script = readFileSync(
    new URL('../../scripts/test_p1_3_guarded_candidate_local_jwt.mjs', import.meta.url), 'utf8'
  );
  assert.match(fixture, /GRANT EXECUTE ON FUNCTION public\.p13_candidate_cast_spell_v1\(uuid,uuid,uuid,integer,uuid\)\s+TO authenticated;/);
  assert.match(fixture, /GRANT EXECUTE ON FUNCTION public\.p13_candidate_core_action_v1\(uuid,text,uuid\)\s+TO authenticated;/);
  assert.match(fixture, /REVOKE ALL ON FUNCTION public\.encounter_use_core_action_v1\(uuid,text,uuid\)\s+FROM PUBLIC,anon,authenticated;/);
  assert.match(fixture, /has_function_privilege\('authenticated','public\.encounter_use_core_action_v1\(uuid,text,uuid\)','EXECUTE'\)/);
  assert.match(script, /const bypass=await c\.client\.rpc\("encounter_use_core_action_v1",\{[^}]+\}\);\s*assert\.ok\(bypass\.error\);assert\.equal\(bypass\.error\.code,"42501"\);/);
});

test('the #317 guarded fixture binds distinct spell and core-action replay fields', () => {
  const fixture = readFileSync(
    new URL('../../scripts/fixtures/p1_3_guarded_replay_candidate_pg17.sql', import.meta.url), 'utf8'
  );
  assert.match(fixture, /v_intent:=jsonb_build_object\(\s*'family','spell_single','version','candidate-v1','legacyHandler','v9',\s*'assignmentId',p_assignment_id,'targetId',p_target_id,\s*'slotLevel',p_slot_level,'spellKey',v_spell_key\s*\);\s*v_guard:=private\.p13_guard_enter_v1\(\s*p_request_id,p_caster_id,p_target_id,'spell_single',v_intent\);/);
  assert.match(fixture, /v_intent:=jsonb_build_object\(\s*'family','core_action','version','candidate-v1','action',p_action\s*\);\s*v_guard:=private\.p13_guard_enter_v1\(\s*p_request_id,p_participant_id,NULL,'core_action',v_intent\);/);
  assert.match(fixture, /OR v_prev\.family IS DISTINCT FROM p_family\s+OR v_prev\.canonical_intent IS DISTINCT FROM p_intent\s+THEN RAISE EXCEPTION 'P13_REQUEST_CONFLICT'/);
});

test('the archived #317 guard rejects an unverifiable legacy request before adoption', () => {
  const fixture = readFileSync(
    new URL('../../scripts/fixtures/p1_3_guarded_replay_candidate_pg17.sql', import.meta.url), 'utf8'
  );
  assert.match(fixture,
    /IF EXISTS\(SELECT 1 FROM public\.encounter_command_requests WHERE request_id=p_request\)\s+THEN RAISE EXCEPTION 'P13_REQUEST_REJECTED' USING ERRCODE='42501'; END IF;\s+INSERT INTO private\.p13_guarded_commands\(/);
});

test('the historical #317 script distinguishes End Turn and reaction replay denials', () => {
  const script = readFileSync(
    new URL('../../scripts/test_p1_3_turn_move_reaction_local_jwt.mjs', import.meta.url), 'utf8'
  );
  assert.match(script, /fail\(await end\(mover\.who,id\(1030\),endId\),\/P13_REQUEST_REJECTED\/,\s*"Formerly visible next participant now hidden"\);/);
  assert.match(script, /fail\(await end\(mover\.who,id\(1030\),endId\),\/P13_ACCESS_DENIED\/,\s*"Revoked End Turn original requester"\);/);
  assert.match(script, /fail\(await react\(reactor\.who,windowId,"pass",null,passId\),\/P13_ACCESS_DENIED\/,\s*"Revoked reaction original requester"\);/);
});

test('the historical reaction Pass and unarmed attack route mover visibility through the shared replay guard', () => {
  const reaction = readFileSync(
    new URL('../../scripts/fixtures/p1_3_turn_move_reaction_guarded_pg17.sql', import.meta.url), 'utf8'
  );
  const guard = readFileSync(
    new URL('../../scripts/fixtures/p1_3_guarded_replay_candidate_pg17.sql', import.meta.url), 'utf8'
  );
  assert.match(reaction, /SELECT reactor_participant_id,mover_participant_id INTO v_actor,v_mover\s+FROM public\.encounter_reaction_windows WHERE id=p_window_id;/);
  assert.match(reaction, /v_guard:=private\.p13_guard_enter_v1\(\s*p_request_id,v_actor,v_mover,'reaction',v_intent\);\s*IF v_guard->>'kind'='replay' THEN RETURN v_guard->'result'; END IF;/);
  assert.match(guard, /IF p_target IS NOT NULL AND v_target\.is_hidden\s+AND NOT public\.is_admin\(v_uid\) AND v_target\.controller_user_id IS DISTINCT FROM v_uid\s+THEN RAISE EXCEPTION 'P13_REQUEST_REJECTED' USING ERRCODE='42501'; END IF;\s+SELECT \* INTO v_prev FROM private\.p13_guarded_commands/);
  const unarmed = readFileSync(
    new URL('../../scripts/fixtures/p1_3_unarmed_reaction_attack_research_pg17.sql', import.meta.url), 'utf8'
  );
  assert.match(unarmed, /'choice','attack','weaponInstanceId',p_inventory_item_id\);\s*(?:--[^\n]*\n\s*)+v_guard:=private\.p13_guard_enter_v1\(\s*p_request_id,v_actor,v_mover,'reaction',v_intent\);\s*IF v_guard->>'kind'='replay' THEN RETURN v_guard->'result'; END IF;/);
});

test('archived unarmed and equipped reactions preserve opposite inventory input requirements', () => {
  const unarmed = readFileSync(new URL('../../scripts/fixtures/p1_3_unarmed_reaction_attack_research_pg17.sql', import.meta.url), 'utf8');
  const equipped = readFileSync(new URL('../../scripts/fixtures/p1_3_original_equipped_weapon_research_pg17.sql', import.meta.url), 'utf8');
  assert.match(unarmed, /IF p_inventory_item_id IS NOT NULL\s+THEN RAISE EXCEPTION 'P13_GM_ASSISTED_WEAPON_ATTACK'/);
  assert.match(unarmed, /v_result:=public\.encounter_resolve_opportunity_reaction_v1\(\s*p_window_id,'attack',NULL,p_request_id\);/);
  assert.match(equipped, /IF p_window_id IS NULL OR p_inventory_item_id IS NULL OR p_request_id IS NULL\s+THEN RAISE EXCEPTION 'P13_INVALID_WEAPON_REQUEST'/);
  assert.match(equipped, /'choice','attack','weaponInstanceId',p_inventory_item_id\);\s*v_guard:=private\.p13_guard_enter_v1\(/);
  assert.match(equipped, /v_result:=public\.encounter_resolve_opportunity_reaction_v1\(\s*p_window_id,'attack',p_inventory_item_id,p_request_id\);/);
});

test('archived reaction budget rejection precedes damage and window resolution', () => {
  const resolver = readFileSync(new URL('../../scripts/fixtures/p1_3_turn_move_reaction_live_pg17.sql', import.meta.url), 'utf8');
  const attack = readFileSync(new URL('../../scripts/fixtures/p1_3_reaction_attack_damage_live_pg17.sql', import.meta.url), 'utf8');
  const body = resolver.slice(resolver.indexOf('CREATE OR REPLACE FUNCTION public.encounter_resolve_opportunity_reaction_v1('));
  assert.match(body, /insert into public\.encounter_command_requests\([\s\S]*?if p_choice='attack' then\s*v_attack:=public\.encounter_opportunity_attack_internal_v1\([^;]+;\s*end if;[\s\S]*?update public\.encounter_reaction_windows set status='resolved'/);
  assert.match(attack, /if not v_r\.reaction_available then raise exception 'Reaction already spent'; end if;[\s\S]*?v_damage:=public\.encounter_apply_damage_internal_v1\([^;]+;\s*update public\.encounter_participants set reaction_available=false/);
});

test('the archived unarmed wrapper stores a result only after the original resolver returns', () => {
  const wrapper = readFileSync(
    new URL('../../scripts/fixtures/p1_3_unarmed_reaction_attack_research_pg17.sql', import.meta.url), 'utf8'
  );
  const guard = readFileSync(
    new URL('../../scripts/fixtures/p1_3_guarded_replay_candidate_pg17.sql', import.meta.url), 'utf8'
  );
  assert.match(guard, /INSERT INTO private\.p13_guarded_commands\([\s\S]*?\) VALUES\(p_request,v_e\.id,p_actor,v_uid,p_family,p_intent\);\s*RETURN jsonb_build_object\('kind','new'\);/);
  assert.match(wrapper, /v_guard:=private\.p13_guard_enter_v1\(\s*p_request_id,v_actor,v_mover,'reaction',v_intent\);[\s\S]*?v_result:=public\.encounter_resolve_opportunity_reaction_v1\(\s*p_window_id,'attack',NULL,p_request_id\);\s*UPDATE private\.p13_guarded_commands SET result=v_result WHERE request_id=p_request_id;/);
});

for (const fixture of [
  'p1_3_turn_move_reaction_guarded_pg17.sql',
  'p1_3_unarmed_reaction_attack_research_pg17.sql',
  'p1_3_original_equipped_weapon_research_pg17.sql',
]) {
  test(`archived reaction checks the locked window before resolving or storing a result (${fixture})`, () => {
    const source = readFileSync(new URL(`../../scripts/fixtures/${fixture}`, import.meta.url), 'utf8');
    const wrapper = source.slice(source.lastIndexOf('v_guard:=private.p13_guard_enter_v1('));
    assert.match(wrapper, /'reaction',v_intent\);\s*IF v_guard->>'kind'='replay' THEN RETURN v_guard->'result'; END IF;\s*SELECT \* INTO v_window FROM public\.encounter_reaction_windows\s+WHERE id=p_window_id FOR UPDATE;\s*IF NOT FOUND OR v_window\.status<>'pending'\s*THEN RAISE EXCEPTION 'P13_WINDOW_RESOLVED' USING ERRCODE='22023'; END IF;/);
    assert.match(wrapper, /RAISE EXCEPTION 'P13_WINDOW_RESOLVED'[\s\S]*?v_result:=public\.encounter_resolve_opportunity_reaction_v1\([^;]+;\s*UPDATE private\.p13_guarded_commands\s+SET result=v_result WHERE request_id=p_request_id;/);
  });
}

test('the archived equipped attack rejects a missing weapon profile before rolling or spending the reaction', () => {
  const source = readFileSync(
    new URL('../../scripts/fixtures/p1_3_reaction_attack_damage_live_pg17.sql', import.meta.url), 'utf8'
  );
  const attack = source.slice(source.lastIndexOf('v_profile:=public.encounter_weapon_profile_internal_v1('));
  assert.match(attack, /^v_profile:=public\.encounter_weapon_profile_internal_v1\(v_r\.id,p_inventory_item_id\);\s*if v_profile is null then raise exception 'Selected opportunity weapon is not equipped or unsupported'; end if;/);
  const denial = attack.indexOf("raise exception 'Selected opportunity weapon is not equipped or unsupported'");
  for (const operation of [
    'v_attack_roll:=private.encounter_resolve_attack_roll_v1(',
    'v_damage:=public.encounter_apply_damage_internal_v1(',
    'update public.encounter_participants set reaction_available=false',
  ]) {
    assert.ok(attack.indexOf(operation) > denial, `Expected ${operation} after weapon profile validation`);
  }
});

test('the archived opportunity attack rejects a ranged profile before reach validation and the attack roll', () => {
  const source = readFileSync(
    new URL('../../scripts/fixtures/p1_3_reaction_attack_damage_live_pg17.sql', import.meta.url), 'utf8'
  );
  const attack = source.slice(source.lastIndexOf('v_profile:=public.encounter_weapon_profile_internal_v1('));
  const rangedDenial = /if coalesce\(\(v_profile->>'isRanged'\)::boolean,false\) then raise exception 'Opportunity attacks require a melee weapon or Unarmed Strike'; end if;/;
  const denialPosition = attack.search(rangedDenial);
  assert.ok(denialPosition >= 0, 'Expected an explicit ranged-profile denial');
  assert.ok(attack.indexOf("v_reach:=coalesce((v_profile->>'reachFt')::integer,5)") > denialPosition);
  assert.ok(attack.indexOf('v_attack_roll:=private.encounter_resolve_attack_roll_v1(') > denialPosition);
});

test('the archived equipped attack uses profile reach and rejects distances above it before rolling', () => {
  const source = readFileSync(
    new URL('../../scripts/fixtures/p1_3_reaction_attack_damage_live_pg17.sql', import.meta.url), 'utf8'
  );
  const attack = source.slice(source.lastIndexOf('v_profile:=public.encounter_weapon_profile_internal_v1('));
  const reachGuard = /v_reach:=coalesce\(\(v_profile->>'reachFt'\)::integer,5\);\s*if v_dist_ft>v_reach then raise exception 'Target is beyond the selected weapon reach'; end if;/;
  const guardPosition = attack.search(reachGuard);
  assert.ok(guardPosition >= 0, 'Expected the profile reach, five-foot fallback, and strict distance comparison');
  assert.ok(attack.indexOf('v_attack_roll:=private.encounter_resolve_attack_roll_v1(') > guardPosition);
});

test('the archived weapon profile derives reach from the property array', () => {
  const profile = readFileSync(
    new URL('../../scripts/fixtures/p1_3_original_weapon_profile_live_pg17.sql', import.meta.url), 'utf8'
  );
  assert.match(profile, /v_reach integer := 5;/);
  assert.match(profile, /if exists\(select 1 from jsonb_array_elements_text\(case when jsonb_typeof\(v_payload->'property'\)='array' then v_payload->'property' else '\[\]'::jsonb end\) p\(value\) where split_part\(value,'\|',1\)='R'\) then v_reach:=10; end if;/);
  assert.match(profile, /return jsonb_build_object\([^;]*'reachFt',v_reach,/);
});

test('the archived profile preserves explicit thrown range separately from melee reach', () => {
  const profile = readFileSync(
    new URL('../../scripts/fixtures/p1_3_original_weapon_profile_live_pg17.sql', import.meta.url), 'utf8'
  );
  assert.match(profile, /v_is_thrown:=exists\([^;]+where split_part\(value,'\|',1\)='T'\);/);
  assert.match(profile, /if v_range ~ '\^\[0-9\]\+\/\[0-9\]\+\$' then v_normal_range:=split_part\(v_range,'\/',1\)::integer; v_long_range:=split_part\(v_range,'\/',2\)::integer;/);
  assert.match(profile, /if not v_is_ranged and not v_is_thrown then v_normal_range:=v_reach; v_long_range:=v_reach; end if;/);
  assert.match(profile, /'reachFt',v_reach,'normalRangeFt',v_normal_range,'longRangeFt',v_long_range,'isRanged',v_is_ranged,'isThrown',v_is_thrown/);
});

test('archived opportunity and ordinary attacks apply different distance limits to thrown melee weapons', () => {
  const opportunity = readFileSync(
    new URL('../../scripts/fixtures/p1_3_reaction_attack_damage_live_pg17.sql', import.meta.url), 'utf8'
  );
  const ordinary = readFileSync(
    new URL('../../scripts/fixtures/p1_3_weapon_attack_live_source_pg16.sql', import.meta.url), 'utf8'
  );
  const equipped = opportunity.match(/if p_inventory_item_id is not null then v_profile:=[^\n]+/);
  assert.ok(equipped, 'Expected an equipped opportunity attack branch');
  assert.match(equipped[0], /v_reach:=coalesce\(\(v_profile->>'reachFt'\)::integer,5\); if v_dist_ft>v_reach then raise exception 'Target is beyond the selected weapon reach';/);
  assert.doesNotMatch(equipped[0], /isThrown|normalRangeFt|longRangeFt/);
  assert.match(ordinary, /elsif v_dist_ft<=v_reach then v_long_disadvantage:=false; elsif v_is_thrown then if v_dist_ft>v_long then raise exception 'Target is beyond the thrown weapon''s long range'; end if; v_long_disadvantage:=v_dist_ft>v_normal;/);
});

test('the archived ordinary weapon attack sends Dodge and long range as one disadvantage flag', () => {
  const source = readFileSync(
    new URL('../../scripts/fixtures/p1_3_weapon_attack_live_source_pg16.sql', import.meta.url), 'utf8'
  );
  assert.match(source, /v_base_disadvantage:=coalesce\(v_t\.dodging,false\) or v_long_disadvantage;\s*v_attack_roll:=private\.encounter_resolve_attack_roll_v1\(v_a\.id,v_t\.id,v_base_disadvantage\);/);
  assert.match(source, /v_disadvantage:=coalesce\(\(v_attack_roll->>'disadvantage'\)::boolean,false\);/);
});

test('the archived attack-roll helper cancels Guiding Bolt advantage against base disadvantage', () => {
  const source = readFileSync(
    new URL('../../scripts/fixtures/p1_3_original_attack_roll_live_pg17.sql', import.meta.url), 'utf8'
  );
  assert.match(source, /fx\.effect_key='guiding_bolt_next_attack_advantage'[\s\S]*?if found then\s*v_advantage:=true;/);
  assert.match(source, /v_any_disadvantage:=v_base_disadvantage or v_vicious_disadvantage;\s*v_canceled:=v_advantage and v_any_disadvantage;\s*v_effective_advantage:=v_advantage and not v_any_disadvantage;\s*v_effective_disadvantage:=v_any_disadvantage and not v_advantage;/);
  assert.match(source, /v_roll2 integer:=null;/);
  assert.match(source, /if v_effective_advantage or v_effective_disadvantage then v_roll2:=floor\(random\(\)\*20\)::integer\+1; end if;/);
  assert.match(source, /when v_effective_disadvantage then least\(v_roll1,v_roll2\)\s*else v_roll1/);
});

test('the archived roll helper consumes Guiding Bolt before computing cancellation', () => {
  const source = readFileSync(
    new URL('../../scripts/fixtures/p1_3_original_attack_roll_live_pg17.sql', import.meta.url), 'utf8'
  );
  assert.match(source, /if found then\s*v_advantage:=true;\s*v_adv_effect_id:=v_adv_fx\.id;\s*v_adv_effect_source:=v_adv_fx\.source_participant_id;\s*delete from public\.encounter_timed_effects where id=v_adv_fx\.id;\s*end if;[\s\S]*?v_canceled:=v_advantage and v_any_disadvantage;/);
  assert.match(source, /'advantageCanceledByDisadvantage',v_canceled,\s*'guidingBoltEffectConsumed',v_adv_effect_id is not null,'guidingBoltEffectId',v_adv_effect_id/);
});

test('historical Guiding Bolt replay checks preserve the effect-consumption count', () => {
  const source = readFileSync(
    new URL('../../scripts/test_p1_3_original_roll_timed_effect_local_jwt.mjs', import.meta.url), 'utf8'
  );
  assert.match(source, /const logs=n=>num\("[^\n]+event_type='effect_consumed'"\);/);
  assert.match(source, /const retry=await attack\(reactor\.who,20,advId\);\s*assert\.ifError\(retry\.error\);assert\.deepEqual\(retry\.data,adv\.data\);\s*assert\.equal\(fx\(20\),0\);assert\.equal\(logs\(20\),1\);/);
  assert.match(source, /assert\.ifError\(a\.error\);assert\.ifError\(b\.error\);assert\.deepEqual\(a\.data,b\.data\);\s*inspect\(a,23\);assert\.equal\(fx\(23\),0\);assert\.equal\(logs\(23\),1\);/);
});

test('the archived Guiding Bolt consumption log preserves effect and participant identity', () => {
  const source = readFileSync(
    new URL('../../scripts/fixtures/p1_3_original_attack_roll_live_pg17.sql', import.meta.url), 'utf8'
  );
  assert.match(source, /v_adv_effect_id:=v_adv_fx\.id;\s*v_adv_effect_source:=v_adv_fx\.source_participant_id;/);
  const event = source.match(/if found and v_adv_effect_id is not null then\s*insert into public\.encounter_combat_log\([\s\S]*?\);\s*end if;/);
  assert.ok(event, 'Expected a Guiding Bolt consumption log insert');
  assert.match(event[0], /v_e\.turn_index,v_adv_effect_source,v_t\.id,'effect_consumed'/);
  assert.match(event[0], /'effectId',v_adv_effect_id,'effectKey','guiding_bolt_next_attack_advantage',\s*'sourceParticipantId',v_adv_effect_source,'attackerParticipantId',v_a\.id,\s*'targetParticipantId',v_t\.id/);
});

test('the archived Vicious Mockery consumption event targets the affected attacker', () => {
  const source = readFileSync(
    new URL('../../scripts/fixtures/p1_3_original_attack_roll_live_pg17.sql', import.meta.url), 'utf8'
  );
  assert.match(source, /where fx\.participant_id=v_a\.id\s+and fx\.effect_key='vicious_mockery_next_attack_disadvantage'/);
  assert.match(source, /v_dis_effect_id:=v_dis_fx\.id;\s*v_dis_effect_source:=v_dis_fx\.source_participant_id;/);
  const event = source.match(/if found and v_dis_effect_id is not null then\s*insert into public\.encounter_combat_log\([\s\S]*?\);\s*end if;/);
  assert.ok(event, 'Expected a Vicious Mockery consumption log insert');
  assert.match(event[0], /v_e\.turn_index,v_dis_effect_source,v_a\.id,'effect_consumed'/);
  assert.match(event[0], /'effectId',v_dis_effect_id,'effectKey','vicious_mockery_next_attack_disadvantage',\s*'sourceParticipantId',v_dis_effect_source,'attackerParticipantId',v_a\.id,\s*'targetParticipantId',v_t\.id/);
});

test('the archived roll helper selects one active effect of each kind in timestamp and ID order', () => {
  const source = readFileSync(
    new URL('../../scripts/fixtures/p1_3_original_attack_roll_live_pg17.sql', import.meta.url), 'utf8'
  );
  const selection = /select \* into (v_adv_fx|v_dis_fx)\s+from public\.encounter_timed_effects fx\s+where fx\.participant_id=(v_t|v_a)\.id\s+and fx\.effect_key='([^']+)'\s+and fx\.remaining_target_turn_starts>0\s+order by fx\.created_at,fx\.id\s+limit 1 for update;\s*if found then[\s\S]*?delete from public\.encounter_timed_effects where id=\1\.id;\s*end if;/g;
  assert.deepEqual(Array.from(source.matchAll(selection), match => match.slice(1)), [
    ['v_adv_fx', 'v_t', 'guiding_bolt_next_attack_advantage'],
    ['v_dis_fx', 'v_a', 'vicious_mockery_next_attack_disadvantage'],
  ]);
});

test('the archived target-turn trigger expires the final tick before decrementing longer effects', () => {
  const source = readFileSync(
    new URL('../../scripts/fixtures/p1_3_turn_expiry_live_source_pg16.sql', import.meta.url), 'utf8'
  );
  assert.match(source, /if new\.active_participant_id is null or new\.active_participant_id is not distinct from old\.active_participant_id then return new; end if;/);
  const targetExpiry = /for v_fx in select \* from public\.encounter_timed_effects where encounter_id=new\.id and expiry_trigger='target_turn_start' and participant_id=new\.active_participant_id and remaining_target_turn_starts=1 for update loop[\s\S]*?'effect_expired'[\s\S]*?delete from public\.encounter_timed_effects where id=v_fx\.id;\s*end loop;/;
  const expiry = source.match(targetExpiry);
  assert.ok(expiry, 'Expected target-scoped expiry and deletion at one remaining tick');
  const decrement = /update public\.encounter_timed_effects set remaining_target_turn_starts=remaining_target_turn_starts-1,[^;]+where encounter_id=new\.id and expiry_trigger='target_turn_start' and participant_id=new\.active_participant_id and remaining_target_turn_starts>1;/;
  assert.ok(source.search(decrement) > expiry.index, 'Expected longer effects to decrement after expiry');
});

test('the archived source-turn trigger refreshes the affected participant speed after deleting the effect', () => {
  const source = readFileSync(
    new URL('../../scripts/fixtures/p1_3_turn_expiry_live_source_pg16.sql', import.meta.url), 'utf8'
  );
  assert.match(source, /expiry_trigger='source_turn_start' and source_participant_id=new\.active_participant_id and remaining_target_turn_starts=1 for update loop\s*delete from public\.encounter_timed_effects where id=v_fx\.id;\s*select greatest\(0,public\.encounter_canonical_speed_ft_v1\(p\.character_id\)-private\.encounter_timed_speed_penalty_ft_v1\(p\.id\)\) into v_speed from public\.encounter_participants p where p\.id=v_fx\.participant_id;\s*update public\.encounter_participants set speed_ft=v_speed,[^;]+where id=v_fx\.participant_id;/);
});

test('the archived speed helper uses the largest active penalty on the affected participant', () => {
  const source = readFileSync(
    new URL('../../scripts/fixtures/p1_3_turn_expiry_live_source_pg16.sql', import.meta.url), 'utf8'
  );
  const helper = source.match(/CREATE OR REPLACE FUNCTION private\.encounter_timed_speed_penalty_ft_v1\(p_participant_id uuid\)[^$]+\$function\$([\s\S]*?)\$function\$/);
  assert.ok(helper, 'Expected the original timed speed penalty helper');
  assert.match(helper[1], /^\s*select greatest\(0,coalesce\(max\(case when coalesce\(e\.metadata->>'speedPenaltyFt',''\) ~ '\^\[0-9\]\+\$' then \(e\.metadata->>'speedPenaltyFt'\)::integer else 0 end\),0\)\)::integer\s+from public\.encounter_timed_effects e where e\.participant_id=p_participant_id and e\.remaining_target_turn_starts>0;\s*$/);
});

test('archived Ray of Frost writes the timed speed penalty on a hit and preserves speed on a miss', () => {
  const source = readFileSync(
    new URL('../../scripts/fixtures/p1_3_spell_v11_guiding_bolt_source_pg16.sql', import.meta.url), 'utf8'
  );
  const hit = source.match(/if v_hit then\s+for v_i in 1\.\.v_dice_count loop[\s\S]*?elsif v_key='ray-of-frost\|xphb' then([\s\S]*?)elsif v_key='chill-touch\|xphb' then/);
  assert.ok(hit, 'Expected the archived Ray of Frost hit branch');
  assert.match(hit[1], /encounter_apply_source_turn_start_effect_v1\(\s*v_t\.id,v_c\.id,'ray_of_frost_speed_reduction',1,\s*jsonb_build_object\('spellKey',v_spell\.spell_key,'spell',v_spell\.name,'speedPenaltyFt',10\)\s*\);/);
  assert.match(hit[1], /v_speed_after:=greatest\(0,public\.encounter_canonical_speed_ft_v1\(v_t\.character_id\)-private\.encounter_timed_speed_penalty_ft_v1\(v_t\.id\)\);\s*update public\.encounter_participants set speed_ft=v_speed_after,[^;]+where id=v_t\.id;/);

  const miss = source.match(/end if;\s+else\s+(if v_key='ray-of-frost\|xphb' then[\s\S]*?)\n  end if;\s+v_result:=/);
  assert.ok(miss, 'Expected the archived spell miss branch');
  assert.match(miss[1], /if v_key='ray-of-frost\|xphb' then v_speed_after:=v_speed_before; end if;/);
  assert.doesNotMatch(miss[1], /encounter_apply_source_turn_start_effect_v1|update public\.encounter_participants/);
});

test('the archived source-turn writer refreshes one effect per target and key', () => {
  const source = readFileSync(
    new URL('../../sql/20260728_06_tactical_ray_of_frost.sql', import.meta.url), 'utf8'
  );
  const writer = source.match(/create or replace function private\.encounter_apply_source_turn_start_effect_v1\([^$]+\$function\$([\s\S]*?)\$function\$/);
  assert.ok(writer, 'Expected the archived source-turn effect writer');
  const refresh = writer[1].match(/on conflict\(participant_id,effect_key\) do update set([\s\S]*?)returning id into v_id;/);
  assert.ok(refresh, 'Expected reapplication to return the existing target and effect key row ID');
  assert.deepEqual(refresh[1].trim().split(/,\s*\n\s*/), [
    'source_participant_id=excluded.source_participant_id',
    'remaining_target_turn_starts=excluded.remaining_target_turn_starts',
    "expiry_trigger='source_turn_start'",
    'metadata=excluded.metadata',
    'applied_round=excluded.applied_round',
    'applied_turn_index=excluded.applied_turn_index',
    "updated_at=timezone('utc',now())",
  ]);
  assert.match(writer[1], /'effectId',v_id,'targetId',v_t\.id,'sourceId',v_s\.id,'effectKey',v_key/);
});

test('the archived source-turn trigger uses the stored source for both ticking and expiry attribution', () => {
  const source = readFileSync(
    new URL('../../scripts/fixtures/p1_3_turn_expiry_live_source_pg16.sql', import.meta.url), 'utf8'
  );
  const finalTick = source.match(/expiry_trigger='source_turn_start' and source_participant_id=new\.active_participant_id and remaining_target_turn_starts=1 for update loop([\s\S]*?)end loop;/);
  assert.ok(finalTick, 'Expected the incoming source participant to own the final tick');
  assert.match(finalTick[1], /values\(new\.id,new\.round,new\.turn_index,new\.active_participant_id,v_fx\.participant_id,'effect_expired'/);
  assert.match(finalTick[1], /'expiry','source_turn_start','sourceParticipantId',new\.active_participant_id\)\);/);
  assert.match(source, /update public\.encounter_timed_effects set remaining_target_turn_starts=remaining_target_turn_starts-1,[^;]+where encounter_id=new\.id and expiry_trigger='source_turn_start' and source_participant_id=new\.active_participant_id and remaining_target_turn_starts>1;/);
});

test('the original Shocking Grasp adapter writes target-turn suppression only on a hit', () => {
  const source = readFileSync(
    new URL('../../sql/20260728_05_tactical_shocking_grasp.sql', import.meta.url), 'utf8'
  );
  const resolution = source.match(/if v_hit then\s+for v_i in 1\.\.v_dice_count loop[^\n]+\n([\s\S]*?)\n  else\n([\s\S]*?)\n  end if;/);
  assert.ok(resolution, 'Expected the original spell hit and miss branches');
  assert.match(resolution[1], /encounter_apply_target_turn_start_effect_v1\(\s*v_t\.id,v_c\.id,'opportunity_attack_suppressed',1,\s*jsonb_build_object\('spellKey',v_spell\.spell_key,'spell',v_spell\.name,'reason','Shocking Grasp'\)\s*\);/);
  assert.doesNotMatch(resolution[2], /encounter_apply_target_turn_start_effect_v1|opportunity_attack_suppressed/);
});

test('the archived movement path excludes suppressed reactors through zero threat reach', () => {
  const spell = readFileSync(
    new URL('../../sql/20260728_05_tactical_shocking_grasp.sql', import.meta.url), 'utf8'
  );
  const move = readFileSync(
    new URL('../../scripts/fixtures/p1_3_turn_move_reaction_live_pg17.sql', import.meta.url), 'utf8'
  );
  const reach = spell.match(/create or replace function public\.encounter_threat_reach_ft_internal_v1\([\s\S]*?\$function\$;/);
  assert.ok(reach, 'Expected the original threat reach helper');
  assert.match(reach[0], /if private\.encounter_has_timed_effect_v1\(v_p\.id,'opportunity_attack_suppressed'\) then return 0; end if;\s*for v_row/);
  assert.match(move, /v_reach:=public\.encounter_threat_reach_ft_internal_v1\(v_reactor\.id\);[^\n]+\n\s*if v_reach>0 and v_from_dist<=v_reach and v_to_dist>v_reach then[\s\S]*?insert into public\.encounter_reaction_windows\(/);
});

test('the archived resolver checks attack suppression before resolving a pending window', () => {
  const fixtures = new URL('../../scripts/fixtures/', import.meta.url);
  const resolve = readFileSync(new URL('p1_3_turn_move_reaction_live_pg17.sql', fixtures), 'utf8');
  const attack = readFileSync(new URL('p1_3_reaction_attack_damage_live_pg17.sql', fixtures), 'utf8');
  assert.match(resolve, /if p_choice='attack' then\s*v_attack:=public\.encounter_opportunity_attack_internal_v1\(v_r\.id,v_m\.id,p_inventory_item_id\);\s*end if;\s*v_result:=[^;]+;\s*update public\.encounter_reaction_windows set status='resolved'/);
  assert.match(attack, /if private\.encounter_has_timed_effect_v1\(v_r\.id,'opportunity_attack_suppressed'\) then raise exception 'Opportunity attacks are suppressed until this participant''s next turn starts'; end if;/);
  assert.match(attack, /'Opportunity attacks are suppressed until this participant''s next turn starts';[\s\S]*?update public\.encounter_participants set reaction_available=false/);
});

test('the original suppression lookup requires the requested participant, normalized key, and positive duration', () => {
  const source = readFileSync(
    new URL('../../sql/20260728_05_tactical_shocking_grasp.sql', import.meta.url), 'utf8'
  );
  const lookup = source.match(/create or replace function private\.encounter_has_timed_effect_v1\([^$]+\$function\$([\s\S]*?)\$function\$/);
  assert.ok(lookup, 'Expected the original timed-effect lookup');
  assert.match(lookup[1], /^\s*select exists\(\s*select 1\s+from public\.encounter_timed_effects e\s+where e\.participant_id=p_participant_id\s+and e\.effect_key=lower\(btrim\(coalesce\(p_effect_key,''\)\)\)\s+and e\.remaining_target_turn_starts>0\s*\);\s*$/);
  assert.match(source, /remaining_target_turn_starts integer not null default 1 check \(remaining_target_turn_starts > 0\)/);
});

test('target-turn expiry stays bound to changes of the encounter active participant', () => {
  const original = readFileSync(
    new URL('../../sql/20260728_05_tactical_shocking_grasp.sql', import.meta.url), 'utf8'
  );
  const archived = readFileSync(
    new URL('../../scripts/fixtures/p1_3_turn_expiry_live_source_pg16.sql', import.meta.url), 'utf8'
  );
  const binding = /create trigger encounter_timed_effects_turn_start_expiry\s+after update of active_participant_id on public\.encounters\s+for each row\s+when \(\(?old\.active_participant_id is distinct from new\.active_participant_id\)?\)\s+execute function private\.expire_encounter_timed_effects_on_turn_start_v1\(\);/i;
  assert.match(original, binding);
  assert.match(archived, binding);

  const originalFinalTick = original.match(/for v_fx in\s+select \* from public\.encounter_timed_effects\s+where encounter_id=new\.id\s+and participant_id=new\.active_participant_id\s+and remaining_target_turn_starts=1\s+for update\s+loop([\s\S]*?)end loop;/);
  assert.ok(originalFinalTick, 'Expected final-tick effects on the incoming participant');
  assert.match(originalFinalTick[1], /delete from public\.encounter_timed_effects where id=v_fx\.id;/);
});

test('the turn transition resets the incoming reaction before updating the active participant', () => {
  const paths = [
    '../../sql/20260728_06_tactical_ray_of_frost.sql',
    '../../scripts/fixtures/p1_3_turn_move_reaction_live_pg17.sql',
  ];
  for (const path of paths) {
    const source = readFileSync(new URL(path, import.meta.url), 'utf8');
    assert.match(source, /update public\.encounter_participants set disengaged=false,movement_bonus_ft=0,updated_at=timezone\('utc',now\(\)\) where id=v_p\.id;\s*update public\.encounter_participants set [^;]*\breaction_available=true,[^;]* where id=v_next_id;\s*update public\.encounters set active_participant_id=v_next_id,[^;]* where id=v_e\.id;/, path);
  }
});

test('the archived single-participant wrap can advance the round without firing turn-start expiry', () => {
  const fixtures = new URL('../../scripts/fixtures/', import.meta.url);
  const turn = readFileSync(new URL('p1_3_turn_move_reaction_live_pg17.sql', fixtures), 'utf8');
  const expiry = readFileSync(new URL('p1_3_turn_expiry_live_source_pg16.sql', fixtures), 'utf8');
  assert.match(turn, /count\(\*\) over\(\) cnt\s+from public\.encounter_participants p where p\.encounter_id=v_e\.id and not p\.is_defeated\s*\) select rn,cnt into v_current_pos,v_count from ordered where id=v_p\.id;/);
  assert.match(turn, /v_next_pos:=case when v_current_pos>=v_count then 1 else v_current_pos\+1 end;[\s\S]*?select id into v_next_id from ordered where rn=v_next_pos;\s*v_round:=case when v_next_pos=1 then greatest\(1,v_e\.round\)\+1 else greatest\(1,v_e\.round\) end;/);
  assert.match(turn, /update public\.encounters set active_participant_id=v_next_id,round=v_round,turn_index=v_next_pos-1,/);
  assert.match(expiry, /AFTER UPDATE OF active_participant_id ON public\.encounters FOR EACH ROW WHEN \(\(old\.active_participant_id IS DISTINCT FROM new\.active_participant_id\)\)/);
});

test('archived source-turn-end effects tick before the next participant is selected', () => {
  const source = readFileSync(
    new URL('../../scripts/fixtures/p1_3_turn_move_reaction_live_pg17.sql', import.meta.url), 'utf8'
  );
  const expiry = source.match(/for v_fx in select \* from public\.encounter_timed_effects where encounter_id=v_e\.id and expiry_trigger='source_turn_end' and source_participant_id=v_p\.id and remaining_target_turn_starts=1 for update loop([\s\S]*?)end loop;/);
  assert.ok(expiry, 'Expected a final-tick loop for the outgoing source');
  assert.match(expiry[1], /delete from public\.encounter_timed_effects where id=v_fx\.id;/);
  const afterExpiry = source.slice(expiry.index + expiry[0].length);
  assert.match(afterExpiry, /^\s*update public\.encounter_timed_effects set remaining_target_turn_starts=remaining_target_turn_starts-1,[^;]+where encounter_id=v_e\.id and expiry_trigger='source_turn_end' and source_participant_id=v_p\.id and remaining_target_turn_starts>1;\s*with ordered as \(/);
});

test('the archived end-turn replay returns before ticking either turn-end expiry mode', () => {
  const source = readFileSync(
    new URL('../../scripts/fixtures/p1_3_turn_move_reaction_live_pg17.sql', import.meta.url), 'utf8'
  );
  const endTurn = source.match(/CREATE OR REPLACE FUNCTION public\.encounter_end_turn_v1\([^$]+\$function\$([\s\S]*?)\$function\$/);
  assert.ok(endTurn, 'Expected the archived end-turn function');
  const replay = endTurn[1].match(/on conflict\(request_id\) do nothing;\s*get diagnostics v_inserted=row_count;\s*if v_inserted=0 then[\s\S]*?return coalesce\(v_existing.result,jsonb_build_object\('duplicate',true\)\);\s*end if;/);
  assert.ok(replay, 'Expected replay to return the saved result');
  for (const mode of ['target_turn_end', 'source_turn_end']) {
    const effectTick = endTurn[1].indexOf(`expiry_trigger='${mode}'`);
    assert.ok(effectTick >= replay.index + replay[0].length, `Expected ${mode} ticking after the replay return`);
  }
  assert.match(endTurn[1], /update public\.encounter_command_requests set result=v_result where request_id=p_request_id;\s*return v_result;/);
});

test('archived turn-end expiry logs preserve the source and affected participant', () => {
  const source = readFileSync(
    new URL('../../scripts/fixtures/p1_3_turn_move_reaction_live_pg17.sql', import.meta.url), 'utf8'
  );
  const events = /expiry_trigger='(target_turn_end|source_turn_end)' and (participant_id|source_participant_id)=v_p\.id and remaining_target_turn_starts=1 for update loop\s*insert into public\.encounter_combat_log\(encounter_id,round,turn_index,actor_participant_id,target_participant_id,event_type,summary,detail\)\s*values\(v_e\.id,v_e\.round,v_e\.turn_index,([\w.]+),([\w.]+),'effect_expired',[^\n]+jsonb_build_object\('effectId',v_fx\.id,'effectKey',v_fx\.effect_key,'expiry','\1','sourceParticipantId',([\w.]+)\)\);/g;
  assert.deepEqual(Array.from(source.matchAll(events), match => match.slice(1)), [
    ['target_turn_end', 'participant_id', 'v_fx.source_participant_id', 'v_p.id', 'v_fx.source_participant_id'],
    ['source_turn_end', 'source_participant_id', 'v_p.id', 'v_fx.participant_id', 'v_p.id'],
  ]);
});

test('the archived source-turn-end event preserves the original Chill Touch expiry insert', () => {
  const paths = [
    '../../sql/20260728_07_tactical_chill_touch.sql',
    '../../scripts/fixtures/p1_3_turn_move_reaction_live_pg17.sql',
  ];
  const inserts = paths.map(path => {
    const source = readFileSync(new URL(path, import.meta.url), 'utf8');
    const events = Array.from(source.matchAll(/insert into public\.encounter_combat_log\([^;]+;/g));
    const expiry = events.filter(event => event[0].includes("'expiry','source_turn_end'"));
    assert.equal(expiry.length, 1, path);
    return expiry[0][0].replace(/\)\s+values\s*\(/, ') values(').replace(/\(\s*|\s*\)/g, token => token.trim()).replace(/,\s*\n\s*/g, ',');
  });
  assert.equal(inserts[1], inserts[0]);
});

test('the original healing helper resumes capped healing when no active Chill Touch block remains', () => {
  const source = readFileSync(
    new URL('../../sql/20260728_07_tactical_chill_touch.sql', import.meta.url), 'utf8'
  );
  const healing = source.match(/create or replace function public\.encounter_apply_healing_internal_v1\([^$]+\$function\$([\s\S]*?)\$function\$/i);
  assert.ok(healing, 'Expected the original healing helper');
  const block = healing[1].match(/select \* into v_block\s+from public\.encounter_timed_effects e\s+where e\.participant_id=v_t\.id\s+and e\.effect_key='chill_touch_no_healing'\s+and e\.remaining_target_turn_starts>0[^;]+;\s*if found then\s*return jsonb_build_object\([\s\S]*?'healing',0,[\s\S]*?'healingPrevented',true,[\s\S]*?\);\s*end if;/);
  assert.ok(block, 'Expected an early return only when the target has an active healing block');
  assert.match(healing[1].slice(block.index + block[0].length), /^\s*v_after:=least\(v_max,v_before\+p_amount\);\s*v_applied:=greatest\(0,v_after-v_before\);\s*update public\.encounter_participants\s+set current_hp=v_after,[^;]+where id=v_t\.id;\s*return jsonb_build_object\([\s\S]*?'healing',v_applied,[\s\S]*?'healingPrevented',false/);
});

test('archived healing spells preserve the Chill Touch prevention attribution in their nested result', () => {
  const original = readFileSync(
    new URL('../../sql/20260728_07_tactical_chill_touch.sql', import.meta.url), 'utf8'
  );
  assert.match(original, /'preventionEffectId',v_block\.id,\s*'preventionEffectKey',v_block\.effect_key,\s*'preventionSourceId',v_block\.source_participant_id/);

  const callers = ['p1_3_legacy_v9_to_v1_live_source_pg16.sql', 'p1_3_public_cast_v13_source_pg16.sql'];
  for (const caller of callers) {
    const source = readFileSync(new URL(`../../scripts/fixtures/${caller}`, import.meta.url), 'utf8');
    assert.match(source, /v_healing:=public\.encounter_apply_healing_internal_v1\(v_t\.id,v_heal_total\);\s*v_result:=jsonb_build_object\([^;]*'healing',v_healing,[^;]*\);/, caller);
  }
});

test('archived healing spell logs and receipts preserve the healing result and post-spend slot balance', () => {
  const fixtures = ['p1_3_legacy_v9_to_v1_live_source_pg16.sql', 'p1_3_public_cast_v13_source_pg16.sql'];
  for (const fixture of fixtures) {
    const source = readFileSync(new URL(`../../scripts/fixtures/${fixture}`, import.meta.url), 'utf8');
    const result = source.match(/v_result:=jsonb_build_object\([^;]*'healing',v_healing,[^;]*\);([\s\S]*?)return v_result;/);
    assert.ok(result, fixture);
    assert.match(result[1], /^\s*update public\.encounter_spell_slots set slots_remaining=slots_remaining-1,[^;]*where id=v_slot\.id;\s*v_result:=v_result\|\|jsonb_build_object\('slotRemaining',v_slot\.slots_remaining-1,'slotMax',v_slot\.slots_max,'slotRechargeKey',v_slot\.recharge_key\);/);
    assert.match(result[1], /insert into public\.encounter_combat_log\(encounter_id,round,turn_index,actor_participant_id,target_participant_id,event_type,summary,detail\)\s*values\(v_e\.id,v_e\.round,v_e\.turn_index,v_c\.id,v_t\.id,'spell_cast',[^;]*,v_result\);\s*update public\.encounters set [^;]+;\s*update public\.encounter_command_requests set result=v_result where request_id=p_request_id;\s*$/);
  }
});

test('archived Cure Wounds requires exactly one available slot pool before healing', () => {
  const source = readFileSync(
    new URL('../../scripts/fixtures/p1_3_legacy_v9_to_v1_live_source_pg16.sql', import.meta.url), 'utf8'
  );
  const selection = source.match(/select count\(\*\) into v_slot_count\s+from public\.encounter_spell_slots s\s+where (s\.participant_id=v_c\.id and s\.slot_level=p_slot_level and s\.slots_remaining>0);\s*if v_slot_count=0 then raise exception 'No remaining spell slot at the selected level'; end if;\s*if v_slot_count>1 then raise exception 'Multiple eligible spell-slot pools are not automated yet'; end if;\s*select \* into v_slot\s+from public\.encounter_spell_slots s\s+where \1\s+for update;\s*if v_dist_ft>5 then raise exception 'Cure Wounds requires a target within 5 feet'; end if;/);
  assert.ok(selection, 'Expected the same available-slot predicate for the count and locked selection');
});

test('original and archived Healing Word reject missing or ambiguous slot pools before healing', () => {
  const paths = [
    '../../sql/20260730_03_tactical_healing_word.sql',
    '../../scripts/fixtures/p1_3_public_cast_v13_source_pg16.sql',
  ];
  const guard = /select count\(\*\) into v_slot_count\s+from public\.encounter_spell_slots s\s+where (s\.participant_id=v_c\.id and s\.slot_level=p_slot_level and s\.slots_remaining>0);\s*if v_slot_count=0 then raise exception 'No remaining spell slot at the selected level'; end if;\s*if v_slot_count>1 then raise exception 'Multiple eligible spell-slot pools are not automated yet'; end if;\s*select \* into v_slot\s+from public\.encounter_spell_slots s\s+where \1\s+for update;/;
  for (const path of paths) {
    const source = readFileSync(new URL(path, import.meta.url), 'utf8');
    const selection = source.match(guard);
    const healing = source.indexOf('v_healing:=public.encounter_apply_healing_internal_v1');
    assert.ok(selection && healing >= selection.index + selection[0].length, path);
  }
});

test('archived Healing Word retains the original slot-per-turn guard body and calls it before spending', () => {
  const original = readFileSync(new URL('../../sql/20260730_03_tactical_healing_word.sql', import.meta.url), 'utf8');
  const archived = readFileSync(new URL('../../scripts/fixtures/p1_3_public_cast_v13_source_pg16.sql', import.meta.url), 'utf8');
  const definition = /create or replace function private\.encounter_enforce_spell_slot_cast_turn_v1\([^$]+(\$(?:function)?\$)([\s\S]*?)\1;/i;
  const originalGuard = original.match(definition);
  const archivedGuard = archived.match(definition);
  assert.ok(originalGuard && archivedGuard, 'Expected both slot-per-turn guard definitions');
  assert.equal(archivedGuard[2].trim(), originalGuard[2].trim());
  assert.match(archived, /perform private\.encounter_enforce_spell_slot_cast_turn_v1\(v_c\.id,v_assignment\.id,p_request_id\);\s*select count\(\*\) into v_slot_count/);
});

test('archived Healing Word writes the slot and turn data its guard reads', () => {
  const source = readFileSync(new URL('../../scripts/fixtures/p1_3_public_cast_v13_source_pg16.sql', import.meta.url), 'utf8');
  const result = source.match(/v_result:=jsonb_build_object\(('requestId',p_request_id,[^;]*'slotLevel',p_slot_level,[^;]*)\);/);
  assert.ok(result, 'Expected the cast result to carry the submitted request ID and validated slot level');
  const afterResult = source.slice(result.index + result[0].length);
  assert.match(afterResult, /^\s*update public\.encounter_spell_slots set slots_remaining=slots_remaining-1,[^;]*;[^\n]*\n\s*insert into public\.encounter_combat_log\(encounter_id,round,turn_index,actor_participant_id,target_participant_id,event_type,summary,detail\)\s*values\(v_e\.id,v_e\.round,v_e\.turn_index,v_c\.id,v_t\.id,'spell_cast',[^;]*,v_result\);/);
  assert.match(source, /l\.actor_participant_id=v_p\.id\s+and l\.event_type='spell_cast'\s+and coalesce\(nullif\(l\.detail->>'slotLevel',''\)::integer,0\)>0\s+and coalesce\(l\.detail->>'requestId',''\)<>v_request_text/);
});

test('archived v11 logs null slot level for cantrips and spends slots only for Guiding Bolt', () => {
  const source = readFileSync(
    new URL('../../scripts/fixtures/p1_3_spell_v11_guiding_bolt_source_pg16.sql', import.meta.url), 'utf8'
  );
  assert.match(source, /'slotLevel',case when v_key='guiding-bolt\|xphb' then p_slot_level else null end,/);
  assert.match(source, /if v_key='guiding-bolt\|xphb' then\s*update public\.encounter_spell_slots set slots_remaining=slots_remaining-1,[^;]+where id=v_slot\.id;\s*v_result:=v_result\|\|jsonb_build_object\('slotRemaining',[^;]+;\s*end if;/);
  assert.match(source, /insert into public\.encounter_combat_log\([^;]*'spell_cast',[\s\S]*?end,\s*v_result\s*\);/);
});

test('archived Guiding Bolt validates the requested slot level before selecting a pool', () => {
  const source = readFileSync(
    new URL('../../scripts/fixtures/p1_3_spell_v11_guiding_bolt_source_pg16.sql', import.meta.url), 'utf8'
  );
  assert.match(source, /if v_key='guiding-bolt\|xphb' then\s*if p_slot_level is null or p_slot_level<1 or p_slot_level>9 then raise exception 'Choose a legal Guiding Bolt spell slot level'; end if;\s*select count\(\*\) into v_slot_count\s+from public\.encounter_spell_slots s\s+where s\.participant_id=v_c\.id and s\.slot_level=p_slot_level and s\.slots_remaining>0;/);
});

test('original and archived Guiding Bolt build radiant d6 damage from the selected slot level', () => {
  const paths = [
    '../../sql/20260729_04_tactical_guiding_bolt.sql',
    '../../scripts/fixtures/p1_3_spell_v11_guiding_bolt_source_pg16.sql',
  ];
  for (const path of paths) {
    const source = readFileSync(new URL(path, import.meta.url), 'utf8');
    assert.match(source, /v_die_size:=6; v_damage_type:='radiant'; v_dice_count:=4\+greatest\(0,p_slot_level-1\);[\s\S]*?if v_crit then v_dice_count:=v_dice_count\*2; end if;\s*if v_hit then\s*for v_i in 1\.\.v_dice_count loop v_damage_roll:=v_damage_roll\+floor\(random\(\)\*v_die_size\)::integer\+1; end loop;/, path);
    assert.match(source, /'damageDice',v_dice_count::text\|\|'d'\|\|v_die_size::text/, path);
  }
});

test('archived Guiding Bolt spends the selected slot even when the attack misses', () => {
  const source = readFileSync(
    new URL('../../scripts/fixtures/p1_3_spell_v11_guiding_bolt_source_pg16.sql', import.meta.url), 'utf8'
  );
  const miss = source.match(/end if;\s*else\s*(if v_key='ray-of-frost\|xphb' then[^\n]+\s*v_damage:=jsonb_build_object\([^;]+\);)\s*end if;\s*v_result:=jsonb_build_object\([^;]+\);/);
  assert.ok(miss, 'Expected the miss branch to converge on the shared result');
  assert.match(miss[1], /'rawDamage',0,[^;]*'damage',0/);
  assert.doesNotMatch(miss[1], /encounter_apply_source_turn_end_effect_v1/);
  const afterResult = source.slice(miss.index + miss[0].length);
  assert.match(afterResult, /^\s*if v_key='guiding-bolt\|xphb' then\s*update public\.encounter_spell_slots set slots_remaining=slots_remaining-1,[^;]+where id=v_slot\.id;/);
});

test('original and archived Guiding Bolt agree on the source-turn-end duration', () => {
  const paths = [
    '../../sql/20260729_04_tactical_guiding_bolt.sql',
    '../../scripts/fixtures/p1_3_spell_v11_guiding_bolt_source_pg16.sql',
  ];
  for (const path of paths) {
    const source = readFileSync(new URL(path, import.meta.url), 'utf8');
    assert.match(source, /elsif v_key='guiding-bolt\|xphb' then\s*v_effect:=private\.encounter_apply_source_turn_end_effect_v1\(\s*v_t\.id,v_c\.id,'guiding_bolt_next_attack_advantage',2,/, path);
    assert.match(source, /'nextAttackAdvantageUntil',case when v_key='guiding-bolt\|xphb' and v_hit then 'source_next_turn_end' else null end,\s*'timedEffect',v_effect/, path);
  }
});

test('Guiding Bolt writes descriptive metadata while the archived roll helper selects by effect key', () => {
  const writer = readFileSync(new URL('../../sql/20260729_04_tactical_guiding_bolt.sql', import.meta.url), 'utf8');
  const reader = readFileSync(new URL('../../scripts/fixtures/p1_3_original_attack_roll_live_pg17.sql', import.meta.url), 'utf8');
  const effect = writer.match(/encounter_apply_source_turn_end_effect_v1\(\s*v_t\.id,v_c\.id,'([^']+)',2,\s*jsonb_build_object\('spellKey',v_spell\.spell_key,'spell',v_spell\.name,'nextAttackAdvantage',true\)\s*\);/);
  assert.ok(effect, 'Expected the original effect key and metadata');
  const selection = reader.match(/select \* into v_adv_fx\s+from public\.encounter_timed_effects fx\s+where fx\.participant_id=v_t\.id\s+and fx\.effect_key='([^']+)'\s+and fx\.remaining_target_turn_starts>0\s+order by fx\.created_at,fx\.id\s+limit 1 for update;\s*if found then\s*v_advantage:=true;/);
  assert.ok(selection, 'Expected active row selection without a metadata predicate');
  assert.equal(selection[1], effect[1]);
});

test('archived v11 reports effective roll advantage separately from a newly applied Guiding Bolt effect', () => {
  const fixtures = new URL('../../scripts/fixtures/', import.meta.url);
  const cast = readFileSync(new URL('p1_3_spell_v11_guiding_bolt_source_pg16.sql', fixtures), 'utf8');
  const roll = readFileSync(new URL('p1_3_original_attack_roll_live_pg17.sql', fixtures), 'utf8');
  assert.match(roll, /'guidingBoltAdvantage',v_advantage,[^;]*'advantage',v_effective_advantage/);
  assert.match(cast, /v_advantage:=coalesce\(\(v_attack_roll->>'advantage'\)::boolean,false\);/);
  assert.match(cast, /'advantage',v_advantage,[^;]*'guidingBoltAdvantage',coalesce\(\(v_attack_roll->>'guidingBoltAdvantage'\)::boolean,false\),[^;]*'nextAttackAdvantageApplied',v_key='guiding-bolt\|xphb' and v_hit,/);
});

test('archived v11 preserves the shared roll helper’s nullable second roll', () => {
  const fixtures = new URL('../../scripts/fixtures/', import.meta.url);
  const cast = readFileSync(new URL('p1_3_spell_v11_guiding_bolt_source_pg16.sql', fixtures), 'utf8');
  const roll = readFileSync(new URL('p1_3_original_attack_roll_live_pg17.sql', fixtures), 'utf8');
  assert.match(roll, /v_roll2 integer:=null;/);
  assert.match(roll, /if v_effective_advantage or v_effective_disadvantage then v_roll2:=floor\(random\(\)\*20\)::integer\+1; end if;/);
  assert.match(roll, /'firstRoll',v_roll1,'secondRoll',v_roll2/);
  assert.match(cast, /v_roll2:=nullif\(v_attack_roll->>'secondRoll',''\)::integer;/);
  assert.match(cast, /'roll',v_roll,'secondRoll',v_roll2,'advantage',v_advantage/);
});

test('archived v11 resolves natural outcomes from the selected d20', () => {
  const fixtures = new URL('../../scripts/fixtures/', import.meta.url);
  const cast = readFileSync(new URL('p1_3_spell_v11_guiding_bolt_source_pg16.sql', fixtures), 'utf8');
  const roll = readFileSync(new URL('p1_3_original_attack_roll_live_pg17.sql', fixtures), 'utf8');
  assert.match(roll, /v_roll:=case\s+when v_effective_advantage then greatest\(v_roll1,v_roll2\)\s+when v_effective_disadvantage then least\(v_roll1,v_roll2\)\s+else v_roll1\s+end;/);
  assert.match(cast, /v_roll:=coalesce\(\(v_attack_roll->>'roll'\)::integer,1\);[^]*?v_crit:=v_roll=20;\s*v_hit:=case when v_roll=1 then false when v_crit then true else v_total>=v_target_ac end;\s*if v_crit then v_dice_count:=v_dice_count\*2; end if;/);
});

test('archived v11 reports the cover-adjusted AC it uses for ordinary rolls', () => {
  const source = readFileSync(
    new URL('../../scripts/fixtures/p1_3_spell_v11_guiding_bolt_source_pg16.sql', import.meta.url), 'utf8'
  );
  assert.match(source, /v_total:=v_roll\+v_attack_bonus;\s*v_target_ac:=(coalesce\(v_t\.armor_class,10\))\+(coalesce\(\(v_targeting->>'coverAcBonus'\)::integer,0\));\s*v_crit:=v_roll=20;\s*v_hit:=case when v_roll=1 then false when v_crit then true else v_total>=v_target_ac end;[\s\S]*?'baseTargetAc',\1,'coverAcBonus',\2,'targetAc',v_target_ac,/);
});

test('original targeting supplies numeric cover and archived v11 rejects blocked line of sight', () => {
  const targeting = readFileSync(new URL('../../sql/20260727_09_los_cover_saves_damage.sql', import.meta.url), 'utf8');
  const cast = readFileSync(new URL('../../scripts/fixtures/p1_3_spell_v11_guiding_bolt_source_pg16.sql', import.meta.url), 'utf8');
  const helper = targeting.match(/create or replace function public\.encounter_targeting_context_internal_v1\([^$]+(\$(?:function)?\$)([\s\S]*?)\1;/i);
  assert.ok(helper, 'Expected the original targeting-context helper');
  assert.match(helper[2], /'hasLineOfSight',not v_blocked,/);
  assert.match(helper[2], /'coverAcBonus',case when v_blocked then 0 when v_cover='three_quarters' then 5 when v_cover='half' then 2 else 0 end,/);
  assert.match(cast, /v_targeting:=public\.encounter_targeting_context_internal_v1\(v_c\.id,v_t\.id\);\s*if not coalesce\(\(v_targeting->>'hasLineOfSight'\)::boolean,false\) then raise exception 'Target is blocked by total cover or line-of-sight obstruction'; end if;/);
});

test('original targeting retains the strongest partial cover along the line', () => {
  const source = readFileSync(
    new URL('../../sql/20260727_09_los_cover_saves_damage.sql', import.meta.url), 'utf8'
  );
  assert.match(source, /if v_obj\.cover_level='three_quarters' then v_cover_rank:=greatest\(v_cover_rank,2\);\s*elsif v_obj\.cover_level='half' then v_cover_rank:=greatest\(v_cover_rank,1\); end if;\s*end loop;\s*exit when v_blocked;\s*end loop;\s*if v_cover_rank=2 then v_cover:='three_quarters';\s*elsif v_cover_rank=1 then v_cover:='half'; end if;/);
});

test('original targeting reports the first blocking cell and its ordered blocker', () => {
  const source = readFileSync(
    new URL('../../sql/20260727_09_los_cover_saves_damage.sql', import.meta.url), 'utf8'
  );
  assert.match(source, /where map_id=v_e\.map_id and q=v_q and r=v_r\s+order by case cover_level when 'total' then 3 when 'three_quarters' then 2 when 'half' then 1 else 0 end desc, blocks_los desc, id\s+loop\s+if v_obj\.blocks_los or v_obj\.cover_level='total' then\s*v_blocked:=true; v_block_object:=v_obj\.id; v_block_q:=v_q; v_block_r:=v_r; exit;/);
  assert.match(source, /end loop;\s*exit when v_blocked;\s*end loop;/);
  assert.match(source, /'blockingObjectId',v_block_object,\s*'blockingHex',case when v_blocked then jsonb_build_object\('q',v_block_q,'r',v_block_r\) else null end/);
});

test('original targeting skips only the first hex when checking cover and obstruction', () => {
  const source = readFileSync(
    new URL('../../sql/20260727_09_los_cover_saves_damage.sql', import.meta.url), 'utf8'
  );
  assert.match(source, /if v_n=0 then return jsonb_build_array\(jsonb_build_object\('q',p_q1,'r',p_r1\)\); end if;/);
  assert.match(source, /for v_i in 0\.\.v_n loop\s*v_t := v_i::double precision \/ v_n::double precision;\s*v_x := p_q1 \+ \(p_q2-p_q1\)\*v_t;\s*v_z := p_r1 \+ \(p_r2-p_r1\)\*v_t;/);
  assert.match(source, /v_line := public\.encounter_hex_line_internal_v1\(v_a\.q,v_a\.r,v_t\.q,v_t\.r\);\s*for v_cell in select value from jsonb_array_elements\(v_line\) loop\s*v_index := v_index\+1;\s*if v_index=1 then continue; end if;\s*v_q := \(v_cell->>'q'\)::integer; v_r := \(v_cell->>'r'\)::integer;\s*for v_obj in\s*select id,blocks_los,cover_level from public\.encounter_map_objects\s*where map_id=v_e\.map_id and q=v_q and r=v_r/);
});

test('original hex line rounding resolves equal axis errors in x, y, z order', () => {
  const source = readFileSync(
    new URL('../../sql/20260727_09_los_cover_saves_damage.sql', import.meta.url), 'utf8'
  );
  assert.match(source, /v_dx := abs\(v_rx-v_x\); v_dy := abs\(v_ry-v_y\); v_dz := abs\(v_rz-v_z\);/);
  assert.match(source, /if v_dx>=v_dy and v_dx>=v_dz then v_rx := -v_ry-v_rz;\s*elsif v_dy>=v_dz then v_ry := -v_rx-v_rz;\s*else v_rz := -v_rx-v_ry; end if;\s*if v_last_q is distinct from v_rx or v_last_r is distinct from v_rz then\s*v_result := v_result \|\| jsonb_build_array\(jsonb_build_object\('q',v_rx,'r',v_rz\)\);/);
});

test('the shared #309 and #312 hex line migration suppresses adjacent duplicate hexes', () => {
  const migration = readFileSync(new URL('../../sql/20260727_09_los_cover_saves_damage.sql', import.meta.url));
  const blob = createHash('sha1').update('blob ' + migration.length + '\0').update(migration).digest('hex');
  assert.equal(blob, '711c3fee3138450b184cd95096138fca31de7e0e');

  const source = migration.toString('utf8');
  const start = source.indexOf('create or replace function public.encounter_hex_line_internal_v1(');
  assert.ok(start >= 0, 'expected the historical hex line helper');
  const body = source.slice(start).split('$function$;')[0];
  assert.match(body, /v_last_q integer := null; v_last_r integer := null;/);
  assert.match(body, /if v_last_q is distinct from v_rx or v_last_r is distinct from v_rz then\s*v_result := v_result \|\| jsonb_build_array\(jsonb_build_object\('q',v_rx,'r',v_rz\)\);\s*v_last_q := v_rx; v_last_r := v_rz;\s*end if;\s*end loop;\s*return v_result;/);
});

function readEldritchBlastArchive(path) {
  const archive = 'a24006624380570bd693a768e97a0c689f1d42b5';
  const archiveRoot = process.env.DNDNEXT_SPELL_ARCHIVE_ROOT;
  return archiveRoot
    ? readFileSync(archiveRoot + '/' + path)
    : execFileSync('git', ['show', archive + ':' + path], { cwd: new URL('../..', import.meta.url) });
}

test('archived Eldritch Blast uses directional sight and cover from shared targeting', () => {
  const bytes = readEldritchBlastArchive('sql/candidates/20261029_eldritch_blast_atomic_candidate.sql');
  const blob = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
  assert.equal(blob, 'a41e34c545e7c84c607b383061847b048fa1a764');

  const source = bytes.toString('utf8');
  const beamStart = source.indexOf('for v_i in 1..v_beams loop');
  assert.ok(beamStart >= 0, 'expected the per-beam loop');
  const beam = source.slice(beamStart).split('v_raw:=0;')[0];
  assert.match(beam, /v_target_id:=p_target_ids\[v_i\];[\s\S]*?v_targeting:=public\.encounter_targeting_context_internal_v1\(v_c\.id,v_target_id\);\s*if not coalesce\(\(v_targeting->>'hasLineOfSight'\)::boolean,false\)\s*or coalesce\(\(v_targeting->>'distanceFt'\)::integer,99999\)>120 then\s*raise exception '[^']+';\s*end if;\s*(?:--[^\n]*\n\s*)*v_base_disadvantage:=exists/);
  assert.match(beam, /encounter_targeting_context_internal_v1\(near\.id,v_c\.id\)\s*->>'hasLineOfSight'\)::boolean,false\)\s*\);\s*v_roll_data:=private\.encounter_resolve_attack_roll_v1\(\s*v_c\.id,v_target_id,v_base_disadvantage\s*\)/);
  assert.match(beam, /v_target_ac:=coalesce\(v_t\.armor_class,10\)\+coalesce\(\(v_targeting->>'coverAcBonus'\)::integer,0\);[\s\S]*?v_total>=v_target_ac/);
});

test('the historical signed fixture checks directional nearby disadvantage', () => {
  const bytes = readEldritchBlastArchive('scripts/test_eldritch_blast_local_auth.mjs');
  const blob = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
  assert.equal(blob, '18a1add79e10876332ecb7febd39085dabce42ea');

  const source = bytes.toString('utf8');
  const start = source.indexOf('const onlyDis=');
  const end = source.indexOf('db("delete from public.encounter_map_objects where id=public.fixture_uuid(1002)")', start);
  assert.ok(start >= 0 && end > start, 'expected the visible control and caster-hex screen case');
  const pair = source.slice(start, end);
  assert.match(pair, /assert\.ifError\(onlyDis\.error\);\s*const dr=onlyDis\.data\.beams\[0\]\.attackRoll;\s*assert\.equal\(dr\.baseDisadvantage,true\);/);
  assert.match(pair, /'screen',0,0,'total',true\)"\);[\s\S]*?const cantSee=await[\s\S]*?assert\.ifError\(cantSee\.error\);\s*assert\.equal\(cantSee\.data\.beams\[0\]\.attackRoll\.baseDisadvantage,false,/);
});

test('archived Eldritch Blast includes the 24th hex and excludes the 25th by range', () => {
  const candidate = readEldritchBlastArchive('sql/candidates/20261029_eldritch_blast_atomic_candidate.sql').toString('utf8');
  const targeting = readFileSync(new URL('../../sql/20260727_09_los_cover_saves_damage.sql', import.meta.url), 'utf8');
  const range = candidate.match(/or coalesce\(\(v_targeting->>'distanceFt'\)::integer,(\d+)\)\s*>\s*(\d+) then\s*raise exception 'Eldritch Blast target is out of range or behind total cover'/);
  const distance = targeting.match(/'distanceHex',v_dist_hex,'distanceFt',v_dist_hex\*(\d+)/);
  assert.ok(range, 'expected the strict range rejection in the archived candidate');
  assert.ok(distance, 'expected the shared hex-to-feet conversion');
  const [missingDistance, limit] = range.slice(1).map(Number);
  const feetPerHex = Number(distance[1]);
  assert.equal(feetPerHex * 24, 120);
  assert.equal(feetPerHex * 25, 125);
  assert.equal(limit, 120);
  assert.equal(feetPerHex * 24 > limit, false);
  assert.equal(feetPerHex * 25 > limit, true);
  assert.ok(missingDistance > limit, 'missing distance must fail the range check');
});

test('the signed total-cover denial covers one beam while archived damage runs inside the beam loop', () => {
  const fixture = readEldritchBlastArchive('scripts/test_eldritch_blast_local_auth.mjs').toString('utf8');
  const coverStart = fixture.indexOf('// Total cover rejects the command atomically');
  const coverEnd = fixture.indexOf('console.log(', coverStart);
  assert.ok(coverStart >= 0 && coverEnd > coverStart);
  const cover = fixture.slice(coverStart, coverEnd);
  assert.match(fixture, /const req=uuid=>\(\{p_caster_id:actor,p_assignment_id:assignment,p_target_ids:\[target\],p_request_id:uuid\}\);/);
  assert.match(fixture.slice(fixture.indexOf('assert.equal(activation.status'), coverStart), /set class_level=3 where character_id=public\.fixture_uuid\(31\)/);
  assert.match(cover, /const wall=await a\.client\.rpc\("encounter_cast_eldritch_blast_candidate_v1",req\(deniedId\)\);\s*assert.ok\(wall.error,/);
  assert.match(cover, /assertNoEldritchCombatMutation\(beforeWall,[\s\S]*?"Total-cover rollback"\);/);
  assert.match(cover, /assert.equal\(Number\(db\("select count\(\*\) from public\.encounter_command_requests "[\s\S]*?\)\),0,"Total-cover denial wrote a command"\);/);

  const candidate = readEldritchBlastArchive('sql/candidates/20261029_eldritch_blast_atomic_candidate.sql').toString('utf8');
  assert.match(candidate, /when v_level>=5 then 2 else 1 end;/);
  const loop = candidate.match(/for v_i in 1\.\.v_beams loop([\s\S]*?)\n  end loop;\s*update public\.encounter_participants\s*set action_available=false/);
  assert.ok(loop, 'expected beam resolution before consuming the caster action');
  assert.match(loop[1], /raise exception 'Eldritch Blast target is out of range or behind total cover';[\s\S]*?v_damage:=public\.encounter_apply_damage_internal_v1\(v_target_id,v_raw,'force'\);/);
});

test('the historical rollback helper detects each observed state change', async () => {
  const bytes = readEldritchBlastArchive('scripts/lib/eldritchBlastSignedInAssertions.mjs');
  const blob = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
  assert.equal(blob, 'ac8243452d2d880f4274744316d81ee7beaa4034');

  const { assertNoEldritchCombatMutation } = await import('data:text/javascript;base64,' + bytes.toString('base64'));
  const before = {
    version: 7,
    actionAvailable: true,
    targetState: { target: { hp: 20, tempHp: 3 } },
    logs: [],
  };
  const cases = [
    ['encounter version', { version: 8 }],
    ['Action availability', { actionAvailable: false }],
    ['target HP', { targetState: { target: { hp: 18, tempHp: 3 } } }],
    ['target temporary HP', { targetState: { target: { hp: 20, tempHp: 0 } } }],
    ['request-matched combat log', { logs: [{ id: 'log', detail: { requestId: 'fixture' } }] }],
  ];

  assert.doesNotThrow(() => assertNoEldritchCombatMutation(before, structuredClone(before), 'unchanged'));
  for (const [label, change] of cases) {
    assert.throws(() => assertNoEldritchCombatMutation(before, { ...before, ...change }, label),
      { code: 'ERR_ASSERTION' }, label);
  }
});

test('the historical Eldritch Blast fixture checks effect removal and replay event count', () => {
  const bytes = readEldritchBlastArchive('scripts/test_eldritch_blast_local_auth.mjs');
  const blob = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
  assert.equal(blob, '18a1add79e10876332ecb7febd39085dabce42ea');

  const source = bytes.toString('utf8');
  const start = source.indexOf('const bothId=randomUUID()');
  const end = source.indexOf('// Advantage-only', start);
  assert.ok(start >= 0 && end > start, 'expected the combined effects case and replay');
  const combined = source.slice(start, end);
  assert.match(combined, /assert.equal\(roll.guidingBoltEffectConsumed,true\);\s*assert.equal\(roll.viciousMockeryEffectConsumed,true\);/);
  const replay = combined.indexOf('const replayBoth=');
  assert.ok(replay > 0, 'expected the same-request replay');
  const firstCast = combined.slice(0, replay);
  const replayChecks = combined.slice(replay);
  assert.match(firstCast, /assert.equal\(Number\(db\("select count\(\*\) from public.encounter_timed_effects where id in "\s*\+\s*"\(public.fixture_uuid\(1301\),public.fixture_uuid\(1302\)\)"\)\),0\);/);
  const consumptionCount = /assert.equal\(Number\(db\("select count\(\*\) from public.encounter_combat_log "\s*\+\s*"where event_type='effect_consumed'"\)\),2[,)]/;
  assert.match(firstCast, consumptionCount);
  assert.match(replayChecks, /req\(bothId\)\);\s*assert.ifError\(replayBoth.error\);assert.deepEqual\(replayBoth.data,both.data\);/);
  assert.match(replayChecks, consumptionCount);
});

test('the signed Eldritch Blast targeting fixture preserves both archived consumption inserts', () => {
  const bytes = readEldritchBlastArchive('scripts/fixtures/eldritch_blast_production_targeting_pg17.sql');
  const blob = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
  assert.equal(blob, '3d862dd2d13207dcc953698fc9b32bff2889655e');

  const archived = readFileSync(
    new URL('../../scripts/fixtures/p1_3_original_attack_roll_live_pg17.sql', import.meta.url), 'utf8'
  );
  const eventBlocks = /if found and v_(?:adv|dis)_effect_id is not null then\s*insert into public\.encounter_combat_log\([\s\S]*?\n\s*end if;/g;
  const signedEvents = bytes.toString('utf8').match(eventBlocks);
  const archivedEvents = archived.match(eventBlocks);
  assert.equal(signedEvents?.length, 2);
  assert.equal(archivedEvents?.length, 2);
  assert.deepEqual(
    signedEvents.map(block => block.split('\n').map(line => line.trim()).join('\n')),
    archivedEvents.map(block => block.split('\n').map(line => line.trim()).join('\n'))
  );
});

test('the signed targeting fixture and archived roll helper select the same eligible timed effects', () => {
  const fixture = readEldritchBlastArchive('scripts/fixtures/eldritch_blast_production_targeting_pg17.sql').toString('utf8');
  const archived = readFileSync(
    new URL('../../scripts/fixtures/p1_3_original_attack_roll_live_pg17.sql', import.meta.url), 'utf8'
  );
  const selection = /select \* into v_(?:adv|dis)_fx\s+from public\.encounter_timed_effects fx\s+where fx\.participant_id=(v_t|v_a)\.id\s+and fx\.effect_key='([^']+)'\s+and fx\.remaining_target_turn_starts\s*>\s*0\s+order by fx\.created_at,\s*fx\.id\s+limit 1 for update;/g;
  const archivedSelections = [...archived.matchAll(selection)];
  const fixtureSelections = [...fixture.matchAll(selection)];
  assert.deepEqual(archivedSelections.map(match => match.slice(1)), [
    ['v_t', 'guiding_bolt_next_attack_advantage'],
    ['v_a', 'vicious_mockery_next_attack_disadvantage'],
  ]);
  assert.deepEqual(
    fixtureSelections.map(match => match[0].replace(/\s+/g, ' ')),
    archivedSelections.map(match => match[0].replace(/\s+/g, ' '))
  );
});

test('the signed fixture defaults effect counters while spell writes specify turn-end expiry', () => {
  const generator = readEldritchBlastArchive('scripts/fixtures/generate_eldritch_blast_local_auth_fixture.mjs');
  const blob = createHash('sha1').update('blob ' + generator.length + '\0').update(generator).digest('hex');
  assert.equal(blob, '068915cbb42ec53a238b7b8782171d4cea70fbd6');
  assert.match(generator.toString('utf8'), /create table public\.encounter_timed_effects\([\s\S]*?remaining_target_turn_starts integer not null default 1,\s*created_at timestamptz not null default now\(\)\s*\);/);

  const fixture = readEldritchBlastArchive('scripts/test_eldritch_blast_local_auth.mjs').toString('utf8');
  assert.match(fixture, /"\(id,encounter_id,participant_id,source_participant_id,effect_key\) values "\s*\+[\s\S]*?'guiding_bolt_next_attack_advantage'\),"[\s\S]*?'vicious_mockery_next_attack_disadvantage'\)"\);/);

  const guidingBolt = readFileSync(new URL('../../sql/20260729_04_tactical_guiding_bolt.sql', import.meta.url), 'utf8');
  const viciousMockery = readFileSync(new URL('../../sql/20260730_02_tactical_vicious_mockery.sql', import.meta.url), 'utf8');
  assert.match(guidingBolt, /encounter_apply_source_turn_end_effect_v1\(\s*v_t.id,v_c.id,'guiding_bolt_next_attack_advantage',2,/);
  assert.match(viciousMockery, /encounter_apply_target_turn_end_effect_v1\(\s*v_t.id,v_c.id,'vicious_mockery_next_attack_disadvantage',1,/);
  assert.match(viciousMockery, /expiry_trigger='source_turn_end' and source_participant_id=v_p.id and remaining_target_turn_starts=1/);
  assert.match(viciousMockery, /expiry_trigger='target_turn_end' and participant_id=v_p.id and remaining_target_turn_starts=1/);
});

test('original end turn deletes final-count effects before decrementing each matching expiry mode', () => {
  const bytes = readFileSync(new URL('../../sql/20260730_02_tactical_vicious_mockery.sql', import.meta.url));
  const blob = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
  assert.equal(blob, '19dfdcbee1d57d6c8e9c0bde1793e8d1ab8af3b7');

  const expiryPass = /for v_fx in select \* from public\.encounter_timed_effects where (encounter_id=v_e\.id and expiry_trigger='(target_turn_end|source_turn_end)' and (participant_id|source_participant_id)=v_p\.id) and remaining_target_turn_starts=1 for update loop[^;]*;\s*delete from public\.encounter_timed_effects where id=v_fx\.id;\s*end loop;\s*update public\.encounter_timed_effects set remaining_target_turn_starts=remaining_target_turn_starts-1,[^;]* where \1 and remaining_target_turn_starts>1;/g;
  const passes = [...bytes.toString('utf8').matchAll(expiryPass)];
  assert.deepEqual(passes.map(match => match.slice(2)), [
    ['target_turn_end', 'participant_id'],
    ['source_turn_end', 'source_participant_id'],
  ]);
});

test('historical signed End Turn case 75 asserts final-count expiry while Phase 1Q records a separate survivor', () => {
  const fixture = readFileSync(new URL('../../scripts/fixtures/p1_3_turn_move_reaction_guarded_pg17.sql', import.meta.url), 'utf8');
  const script = readFileSync(new URL('../../scripts/test_p1_3_turn_move_reaction_local_jwt.mjs', import.meta.url), 'utf8');
  const receipt = readFileSync(new URL('../Tactical_Encounter_Phase1Q_Chill_Touch_Status.md', import.meta.url), 'utf8');
  const seed = fixture.match(/INSERT INTO public\.encounter_timed_effects\([\s\S]*?\);/g);
  assert.equal(seed?.length, 1);
  assert.match(seed[0], /remaining_target_turn_starts\)\s*VALUES\(public\.p13_auth_uuid\(903\),public\.p13_auth_uuid\(1030\),\s*public\.p13_auth_uuid\(1031\),'target_turn_end','test_expiring_effect',1\);/);

  const start = script.indexOf('// End Turn must expire condition/effect');
  const end = script.indexOf('console.log("PASS 75:', start);
  assert.ok(start >= 0 && end > start, 'expected the signed final-count End Turn case');
  const case75 = script.slice(start, end);
  assert.ok(case75.includes(`assert.equal(number("SELECT count(*) FROM public.encounter_timed_effects WHERE participant_id='"+id(1030)+"'"),0);`));
  const replayStart = case75.indexOf('const endReplay=');
  assert.ok(replayStart > 0, 'expected exact End Turn replay');
  const firstExecution = case75.slice(0, replayStart);
  const replayChecks = case75.slice(replayStart);
  assert.match(firstExecution, /event_type IN \('condition_expired','effect_expired'\)"\),2\);/);
  assert.match(replayChecks, /const endReplay=await end\(mover\.who,id\(1030\),endId\);\s*assert\.ifError\(endReplay\.error\);assert\.deepEqual\(endReplay\.data,endResult\.data\);/);
  assert.doesNotMatch(replayChecks, /condition_expired|effect_expired|encounter_timed_effects/);
  assert.match(receipt, /current turn end decrements 2→1, and the end of the caster's next turn expires it/);
});

test('signed End Turn uses a wrapper that returns cached results before calling the original handler', () => {
  const fixture = readFileSync(new URL('../../scripts/fixtures/p1_3_turn_move_reaction_guarded_pg17.sql', import.meta.url));
  const blob = createHash('sha1').update('blob ' + fixture.length + '\0').update(fixture).digest('hex');
  assert.equal(blob, 'cf7914e95a1b9b36243689426c86cfb4fc12e7bd');
  const script = readFileSync(new URL('../../scripts/test_p1_3_turn_move_reaction_local_jwt.mjs', import.meta.url), 'utf8');
  assert.match(script, /const end=\(who,actor,request\)=>who.rpc\("p13_candidate_end_turn_v1",\{/);

  const wrapper = fixture.toString('utf8').match(/FUNCTION public\.p13_candidate_end_turn_v1\([\s\S]*?AS \$endturn\$([\s\S]*?)END \$endturn\$/);
  assert.ok(wrapper, 'expected the guarded End Turn wrapper');
  const replay = wrapper[1].match(/v_guard:=private\.p13_guard_enter_v1\(\s*p_request_id,p_participant_id,NULL,'end_turn',v_intent\);\s*IF v_guard->>'kind'='replay' THEN[\s\S]*?RETURN v_guard->'result';\s*END IF;/);
  assert.ok(replay, 'expected the wrapper to return the cached guard result');
  assert.doesNotMatch(replay[0], /encounter_end_turn_v1\(/);
  assert.match(wrapper[1].slice(replay.index + replay[0].length), /v_result:=public\.encounter_end_turn_v1\(p_participant_id,p_request_id\);\s*UPDATE private\.p13_guarded_commands SET result=v_result WHERE request_id=p_request_id;\s*RETURN v_result;/);
});

test('fresh guarded End Turn stores the original handler result under the same request in both ledgers', () => {
  const fixture = readFileSync(new URL('../../scripts/fixtures/p1_3_turn_move_reaction_guarded_pg17.sql', import.meta.url), 'utf8');
  const original = readFileSync(new URL('../../scripts/fixtures/p1_3_turn_move_reaction_live_pg17.sql', import.meta.url), 'utf8');
  const guard = readFileSync(new URL('../../scripts/fixtures/p1_3_guarded_replay_candidate_pg17.sql', import.meta.url), 'utf8');

  const wrapper = fixture.match(/AS \$endturn\$([\s\S]*?)END \$endturn\$/);
  const handler = original.match(/FUNCTION public\.encounter_end_turn_v1\([^$]+\$function\$([\s\S]*?)\$function\$/);
  assert.ok(wrapper && handler, 'expected the historical End Turn wrapper and handler');
  assert.match(guard, /INSERT INTO private\.p13_guarded_commands\(\s*request_id,encounter_id,actor_id,requested_by,family,canonical_intent\s*\) VALUES\(p_request,v_e\.id,p_actor,v_uid,p_family,p_intent\);/);
  assert.match(handler[1], /insert into public\.encounter_command_requests\([^)]*\)\s*select p_request_id,p\.encounter_id,p\.id,'end_turn',v_uid/);
  assert.match(handler[1], /v_result:=jsonb_build_object\('requestId',p_request_id,'nextParticipantId',v_next_id,[^;]+\);\s*update public\.encounter_command_requests set result=v_result where request_id=p_request_id;\s*return v_result;/);
  assert.match(wrapper[1], /v_result:=public\.encounter_end_turn_v1\(p_participant_id,p_request_id\);\s*UPDATE private\.p13_guarded_commands SET result=v_result WHERE request_id=p_request_id;\s*RETURN v_result;/);
});

test('historical End Turn ledger assertions belong to the successful handoff race', () => {
  const script = readFileSync(new URL('../../scripts/test_p1_3_turn_move_reaction_local_jwt.mjs', import.meta.url), 'utf8');
  const raceStart = script.indexOf('const [raceMove,raceEnd]=');
  const raceEnd = script.indexOf('console.log("PASS 78:', raceStart);
  assert.ok(raceStart >= 0 && raceEnd > raceStart, 'expected the signed End Turn and Move race');
  const race = script.slice(raceStart, raceEnd);
  assert.match(race, /end\(mover.who,raceActor,randomUUID\(\)\)\s*\]\);\s*assert\.ifError\(raceEnd\.error\);/);
  assert.ok(race.includes(`assert.equal(number("SELECT count(*) FROM public.encounter_command_requests WHERE encounter_id='"+prior+"' AND command_type='end_turn'"),1);`));
  assert.doesNotMatch(race, /p13_guarded_commands/);

  const probeStart = script.indexOf('const probes=[');
  const probeEnd = script.indexOf('console.log("PASS 81:', probeStart);
  assert.ok(probeStart > raceEnd && probeEnd > probeStart, 'expected the separate anonymous denial');
  const probes = script.slice(probeStart, probeEnd);
  assert.match(probes, /await end\(anon,id\(1040\),randomUUID\(\)\),/);
  assert.match(probes, /assert\.equal\(probe\.error\.code,"42501"\);/);
  assert.doesNotMatch(probes, /encounter_command_requests|p13_guarded_commands/);
});

test('archived End Turn rejects a pending mover reaction after request registration and before expiry', () => {
  const bytes = readFileSync(new URL('../../scripts/fixtures/p1_3_turn_move_reaction_live_pg17.sql', import.meta.url));
  const blob = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
  assert.equal(blob, 'a68db51080e97da134b1985fb2a14b03323ad94d');
  const handler = bytes.toString('utf8').match(/FUNCTION public\.encounter_end_turn_v1\([^$]+\$function\$([\s\S]*?)\$function\$/);
  assert.ok(handler, 'expected the archived End Turn handler');

  const registration = handler[1].indexOf('insert into public.encounter_command_requests');
  const pending = handler[1].match(/if exists\(select 1 from public\.encounter_reaction_windows w where w\.encounter_id=v_e\.id and w\.mover_participant_id=v_p\.id and w\.status='pending'\) then raise exception 'Resolve the pending reaction before ending the turn'; end if;/);
  const expiry = handler[1].indexOf('for v_c in select * from public.encounter_conditions');
  assert.ok(registration >= 0 && pending, 'expected registration and encounter-scoped rejection');
  assert.ok(registration < pending.index && pending.index < expiry);
});

test('the signed turnflow script reaches End Turn only after resolving its pending window', () => {
  const script = readFileSync(new URL('../../scripts/test_p1_3_turn_move_reaction_local_jwt.mjs', import.meta.url));
  const blob = createHash('sha1').update('blob ' + script.length + '\0').update(script).digest('hex');
  assert.equal(blob, 'a3cef4efadf826c765c8032497e7953e50dfebe5');
  const source = script.toString('utf8');
  const pending = source.indexOf('const windowId=first.data.reactionWindowId;');
  const resolved = source.indexOf('const pass=await react(reactor.who,windowId,"pass",null,passId);', pending);
  const endTurn = source.indexOf('const endResult=await end(mover.who,id(1030),endId);', resolved);
  assert.ok(pending >= 0 && resolved > pending && endTurn > resolved);
  const pendingWindow = source.slice(pending, resolved);
  assert.match(pendingWindow, /status='pending'/);
  assert.doesNotMatch(pendingWindow, /await end\(/);
  assert.match(source.slice(resolved, endTurn), /assert\.ifError\(pass\.error\);[\s\S]*?,"resolved"\);/);
});

test('archived Move returns and stores the selected or newly inserted reaction window ID', () => {
  const source = readFileSync(new URL('../../scripts/fixtures/p1_3_turn_move_reaction_live_pg17.sql', import.meta.url), 'utf8');
  const pending = source.match(/select id into v_window_id from public\.encounter_reaction_windows w where [^;]+ and w\.status='pending' limit 1;/);
  const insertion = source.match(/if v_window_id is null then insert into public\.encounter_reaction_windows\([^;]+ returning id into v_window_id; end if;/);
  const response = source.match(/'reactionRequired',true,'reactionWindowId',v_window_id,'reactorParticipantId',v_reactor\.id,'blockedStep',jsonb_build_object\('q',v_q,'r',v_r\)\);\s*update public\.encounter_command_requests set result=v_result where request_id=p_request_id;\s*return v_result;/);
  assert.ok(pending && insertion && response, 'expected pending lookup, fallback insert, and saved response');
  assert.ok(pending.index < insertion.index && insertion.index < response.index);
});

test('archived Move matches the same transition for pending reuse and resolved or cancelled skips', () => {
  const bytes = readFileSync(new URL('../../scripts/fixtures/p1_3_turn_move_reaction_live_pg17.sql', import.meta.url));
  const blob = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
  assert.equal(blob, 'a68db51080e97da134b1985fb2a14b03323ad94d');
  const source = bytes.toString('utf8');
  const skip = source.match(/if exists\(select 1 from public\.encounter_reaction_windows w where ([^;]+?) and w\.status in \('resolved','cancelled'\)\) then continue; end if;/);
  const pending = source.match(/select id into v_window_id from public\.encounter_reaction_windows w where ([^;]+?) and w\.status='pending' limit 1;/);
  assert.ok(skip && pending, 'expected distinct status checks for the same transition');
  assert.ok(skip.index < pending.index, 'expected the skip before the pending lookup');
  assert.equal(pending[1], skip[1]);
  assert.deepEqual(skip[1].split(' and '), [
    'w.encounter_id=v_encounter.id', 'w.mover_participant_id=v_participant.id',
    'w.reactor_participant_id=v_reactor.id', 'w.round=v_encounter.round',
    'w.turn_index=v_encounter.turn_index', 'w.from_q=v_prev_q',
    'w.from_r=v_prev_r', 'w.to_q=v_q', 'w.to_r=v_r',
  ]);
});

test('archived reaction window creation defaults to pending and the resolver writes resolved', () => {
  const migration = readFileSync(new URL('../../sql/20260727_10_reaction_opportunity_windows.sql', import.meta.url), 'utf8');
  const fixture = readFileSync(new URL('../../scripts/fixtures/p1_3_turn_move_reaction_live_pg17.sql', import.meta.url), 'utf8');
  assert.match(migration, /status text not null default 'pending' check \(status in \('pending','resolved','cancelled'\)\)/);
  for (const source of [migration, fixture]) {
    const statusWrites = [...source.matchAll(/update public\.encounter_reaction_windows set status='([^']+)'/gi)];
    assert.deepEqual(statusWrites.map(match => match[1]), ['resolved']);
  }
});

test('archived Move pending-window lookup matches the migration unique index', () => {
  const migration = readFileSync(new URL('../../sql/20260727_10_reaction_opportunity_windows.sql', import.meta.url), 'utf8');
  const move = readFileSync(new URL('../../scripts/fixtures/p1_3_turn_move_reaction_live_pg17.sql', import.meta.url), 'utf8');
  const index = migration.match(/create unique index if not exists encounter_reaction_windows_pending_edge_uidx\s+on public\.encounter_reaction_windows\(([^)]+)\)\s+where status='pending';/);
  const lookup = move.match(/select id into v_window_id from public\.encounter_reaction_windows w where (.+) and w\.status='pending' limit 1;/);
  assert.ok(index && lookup, 'expected the pending-only unique index and lookup');
  const lookupColumns = lookup[1].split(' and ').map(predicate => predicate.match(/^w\.(\w+)=/)?.[1]);
  assert.deepEqual(lookupColumns.sort(), index[1].split(',').map(column => column.trim()).sort());
});

test('historical signed turnflow fixture uses an ID primary key without the migration pending index', () => {
  const fixture = readFileSync(new URL('../../scripts/fixtures/p1_3_turn_move_reaction_guarded_pg17.sql', import.meta.url), 'utf8');
  const handler = readFileSync(new URL('../../scripts/fixtures/p1_3_turn_move_reaction_live_pg17.sql', import.meta.url), 'utf8');
  const table = fixture.match(/CREATE TABLE public\.encounter_reaction_windows\(([\s\S]*?)\n\);/);
  assert.ok(table, 'expected inline reaction-window table');
  assert.match(table[1], /id uuid PRIMARY KEY DEFAULT gen_random_uuid\(\)/);
  assert.doesNotMatch(table[1], /\bUNIQUE\b/i);
  assert.deepEqual(fixture.match(/^\\i .*$/gm), [
    '\\i scripts/fixtures/p1_3_turn_move_reaction_live_pg17.sql',
  ]);
  for (const source of [fixture, handler]) {
    assert.doesNotMatch(source, /create\s+unique\s+index[^;]+on\s+public\.encounter_reaction_windows\b/i);
  }
});

test('both archived Move bodies reject an existing mover window before step lookup', () => {
  for (const path of [
    '../../sql/20260727_10_reaction_opportunity_windows.sql',
    '../../scripts/fixtures/p1_3_turn_move_reaction_live_pg17.sql',
  ]) {
    const source = readFileSync(new URL(path, import.meta.url), 'utf8');
    const gate = source.match(/if exists\(select 1 from public\.encounter_reaction_windows w where w\.encounter_id=v_encounter\.id and w\.mover_participant_id=v_participant\.id and w\.status='pending'\) then raise exception 'Resolve the pending reaction before continuing movement'; end if;/);
    assert.ok(gate, path);
    const lookup = source.indexOf('select id into v_window_id from public.encounter_reaction_windows');
    assert.ok(lookup > gate.index + gate[0].length, path);
  }
});

test('signed pending-window Move checks reuse the original request ID', () => {
  const script = readFileSync(new URL('../../scripts/test_p1_3_turn_move_reaction_local_jwt.mjs', import.meta.url), 'utf8');
  const pending = script.indexOf('const windowId=first.data.reactionWindowId;');
  const pass = script.indexOf('const pass=await react(', pending);
  assert.ok(pending >= 0 && pass > pending);
  const moves = [...script.slice(pending, pass).matchAll(/await move\([^\n]+,([\w]+)\)/g)];
  assert.deepEqual(moves.map(match => match[1]), ['firstMoveId', 'firstMoveId']);
  assert.match(script.slice(pass), /const resume=await move\(mover\.who,id\(1030\),path,randomUUID\(\)\);\s*assert\.ifError\(resume\.error\);/);
});

test('signed Move checks a blocked step and then movement after Pass', () => {
  const script = readFileSync(new URL('../../scripts/test_p1_3_turn_move_reaction_local_jwt.mjs', import.meta.url), 'utf8');
  assert.match(script, /assert\.equal\(first\.data\.reactionRequired,true\);\s*assert\.equal\(first\.data\.blockedStep\.q,-1\);/);
  assert.match(script, /const windowId=first\.data\.reactionWindowId;/);
  assert.match(script, /assert\.equal\(resume\.data\.reactionRequired,false\);\s*assert\.equal\(resume\.data\.q,-1\);/);
  assert.ok(script.includes(`assert.equal(db("SELECT movement_spent_ft FROM public.encounter_participants WHERE id='"+id(1030)+"'"),"5");`));
});

test('archived partial Move stores and returns movement spent before the blocked step', () => {
  const source = readFileSync(new URL('../../scripts/fixtures/p1_3_turn_move_reaction_live_pg17.sql', import.meta.url), 'utf8');
  const spend = source.match(/v_spent:=coalesce\(v_participant\.movement_spent_ft,0\);[\s\S]*?v_step_cost:=ceil\(5\*coalesce\(v_multiplier,1\)\)::integer;[\s\S]*?update public\.encounter_participants set q=v_prev_q,r=v_prev_r,[^;]*movement_spent_ft=v_spent[^;]*;[\s\S]*?'movementSpentFt',v_spent,'remainingFt',greatest\(0,v_allowance-v_spent\),'partialMove',v_prior_steps>0,'reactionRequired',true[^;]*;[^\n]*return v_result;\s*end if;\s*end loop;\s*end if;\s*v_spent:=v_spent\+v_step_cost;/);
  assert.ok(spend, 'expected accumulated spend in the early return before the current step charge');
  assert.equal([...spend[0].matchAll(/v_spent\s*:=/g)].length, 2);
});

test('archived Move and the migration use the same completed-step rule for partialMove', () => {
  for (const path of [
    '../../scripts/fixtures/p1_3_turn_move_reaction_live_pg17.sql',
    '../../sql/20260727_10_reaction_opportunity_windows.sql',
  ]) {
    const source = readFileSync(new URL(path, import.meta.url), 'utf8');
    const counter = [...source.matchAll(/v_prior_steps integer:=0|v_prior_steps:=v_prior_steps\+1/g)];
    assert.deepEqual(counter.map(match => match[0]), ['v_prior_steps integer:=0', 'v_prior_steps:=v_prior_steps+1']);
    const interrupted = source.indexOf("'partialMove',v_prior_steps>0,'reactionRequired',true");
    assert.ok(interrupted > counter[0].index && interrupted < counter[1].index);
    assert.match(source, /v_prev_q:=v_q; v_prev_r:=v_r; v_prior_steps:=v_prior_steps\+1;/);
  }
});

test('archived Move and the migration use the same terrain step cost and allowance check', () => {
  for (const path of [
    '../../sql/20260727_10_reaction_opportunity_windows.sql',
    '../../scripts/fixtures/p1_3_turn_move_reaction_live_pg17.sql',
  ]) {
    const source = readFileSync(new URL(path, import.meta.url), 'utf8');
    assert.match(source, /select coalesce\(h\.movement_multiplier,1\) into v_multiplier from public\.encounter_hex_overrides h where h\.map_id=v_encounter\.map_id and h\.q=v_q and h\.r=v_r;\s*v_step_cost:=ceil\(5\*coalesce\(v_multiplier,1\)\)::integer;\s*if v_spent\+v_step_cost>v_allowance then\s*raise exception 'Movement exceeds remaining Speed';\s*end if;/, path);
  }
});

test('the signed turnflow fixture exercises the default terrain cost', () => {
  const setup = readFileSync(new URL('../../scripts/fixtures/p1_3_turn_move_reaction_guarded_pg17.sql', import.meta.url), 'utf8');
  const handler = readFileSync(new URL('../../scripts/fixtures/p1_3_turn_move_reaction_live_pg17.sql', import.meta.url), 'utf8');
  const script = readFileSync(new URL('../../scripts/test_p1_3_turn_move_reaction_local_jwt.mjs', import.meta.url), 'utf8');
  assert.match(setup, /CREATE TABLE public\.encounter_hex_overrides\([^;]+movement_multiplier numeric/);
  for (const source of [setup, handler, script]) {
    assert.doesNotMatch(source, /(?:insert\s+into|copy|update)\s+public\.encounter_hex_overrides\b/i);
  }
  assert.ok(script.includes(`assert.equal(db("SELECT movement_spent_ft FROM public.encounter_participants WHERE id='"+id(1030)+"'"),"5");`));
});

test('both archived Move sources check terrain blocking before step cost', () => {
  for (const path of [
    '../../sql/20260727_10_reaction_opportunity_windows.sql',
    '../../scripts/fixtures/p1_3_turn_move_reaction_live_pg17.sql',
  ]) {
    const source = readFileSync(new URL(path, import.meta.url), 'utf8');
    const blocked = source.match(/h\.terrain_type='blocked'\)\s*or exists\(select 1 from public\.encounter_map_objects o where o\.map_id=v_encounter\.map_id and o\.q=v_q and o\.r=v_r and o\.blocks_movement\) then raise exception 'Movement path is blocked'; end if;/);
    assert.ok(blocked, path);
    assert.ok(source.indexOf('v_step_cost:=', blocked.index) > blocked.index + blocked[0].length, path);
  }
});

test('synthetic visibility acceptance requires a private denial and unchanged state', () => {
  const snapshot = {
    participants: [{ id: 'actor', hp: 12, actionAvailable: false }, { id: 'target', hp: 8, temporaryHp: 2 }],
    effects: [{ id: 'effect' }],
    resources: { slots: 1 },
    encounterVersion: 4,
    activeParticipant: 'actor',
    combatLog: [{ id: 'cast' }],
    originalLedger: [{ id: 'original', result: { damage: 4 } }],
    guardedLedger: [{ id: 'original', result: { damage: 4 } }],
  };
  const visibleResult = { damage: 4 };
  const assertPrivateDenial = (observation) => {
    assert.deepEqual(observation.response, { code: 'DENIED' });
    assert.deepEqual(observation.after, snapshot);
  };
  const denial = { response: { code: 'DENIED' }, after: structuredClone(snapshot) };
  assert.doesNotThrow(() => assertPrivateDenial(denial));
  assert.throws(() => assertPrivateDenial({ ...denial, response: visibleResult }), { code: 'ERR_ASSERTION' });
  const mutations = {
    participants: [{ ...snapshot.participants[0], actionAvailable: true }, snapshot.participants[1]],
    effects: [],
    resources: { slots: 0 },
    encounterVersion: 5,
    activeParticipant: 'target',
    combatLog: [],
    originalLedger: [],
    guardedLedger: [],
  };
  for (const [field, changedValue] of Object.entries(mutations)) {
    assert.throws(() => assertPrivateDenial({
      ...denial,
      after: { ...denial.after, [field]: changedValue },
    }), { code: 'ERR_ASSERTION' }, field);
  }
  for (const field of ['hp', 'temporaryHp']) {
    const [actor, target] = snapshot.participants;
    assert.throws(() => assertPrivateDenial({
      ...denial,
      after: { ...denial.after, participants: [actor, { ...target, [field]: 0 }] },
    }), { code: 'ERR_ASSERTION' }, field);
  }
});
