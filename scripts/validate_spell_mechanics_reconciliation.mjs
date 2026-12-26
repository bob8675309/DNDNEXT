import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const inventory = 'scripts/data/spell_mechanics_coverage.json';
const report = 'docs/research/SPELL_MECHANICS_RECONCILIATION_2026-12-25.md';
const read = p => readFileSync(p, 'utf8');
const blob = p => execFileSync('git', ['hash-object', p], {encoding: 'utf8'}).trim();
assert.equal(blob(inventory), 'f3a9396d303ad4fb17772c644b10fe793fa50567');
const baseline = JSON.parse(read(inventory));
const esc = s => s.replaceAll('|', '\\|');
function validate(text) {
  assert.equal(baseline.executable, false);
  const rows = text.split('\n');
  const actualFamilies = rows.filter(s => /^\| M\d{2} \|/.test(s));
  const actualSpells = rows.filter(s => /^\| `[a-z0-9-]+\\\|XPHB` \|/.test(s));
  assert.equal(actualFamilies.length, 31);
  assert.equal(actualSpells.length, 39);
  for (const [i, m] of baseline.mechanics.entries()) {
    assert.ok(actualFamilies[i].startsWith(`| ${m.id} | ${esc(m.family)} | ${esc(m.evidence)} | `), m.id);
    assert.ok(actualFamilies[i].endsWith(`Original gap: ${esc(m.gap)} |`), m.id);
  }
  for (const [i, s] of baseline.spells.entries()) {
    assert.ok(actualSpells[i].startsWith(`| \`${esc(s.key)}\` | ${s.mechanics.join(', ')} | ${esc(s.evidence)} | `), s.key);
  }
  const witnesses = rows.filter(s => /^\| [A-Za-z]+ \| \[scripts\/validate_/.test(s));
  assert.equal(witnesses.length, 15);
  const seen = new Set();
  const aliases = new Set();
  for (const row of witnesses) {
    const match = row.match(/^\| ([A-Za-z]+) \| \[(scripts\/validate_[a-z_0-9]+\.mjs)\]\(\.\.\/\.\.\/\2\) `([a-f0-9]{40})` \|$/);
    assert.ok(match, row);
    assert.ok(!seen.has(match[2]), match[2]); seen.add(match[2]);
    assert.ok(!aliases.has(match[1]), match[1]); aliases.add(match[1]);
    assert.equal(blob(match[2]), match[3], match[2]);
  }
  for (const row of actualFamilies) {
    const tail = row.slice(row.indexOf(' | ', row.indexOf(' | ', row.indexOf(' | ', 2) + 3) + 3) + 3);
    const evidence = tail.split(' | ')[0];
    // Baseline columns contain escaped pipes if ever needed; this audit uses
    // the original frozen table labels, with no embedded delimiter.
    assert.ok(evidence === 'None' || evidence.split(', ').every(x => aliases.has(x)), row);
  }
  assert.ok(text.includes('No representative spell is newly authorized for generic Creator execution'));
}
const text = read(report);
validate(text);
for (const mutation of [
  s => s.replace(/^\| M01 .*\n/m, ''),
  s => s.replace('| M02 |', '| M01 |'),
  s => s.replace(/^\| `acid-splash.*\n/m, ''),
  s => s.replace('M03, M07, M11, M12, M15', 'M02, M07, M11, M12, M15'),
  s => s.replace('acid-splash\\|XPHB', 'acid-splash\\|PHB'),
  s => s.replace('No representative spell is newly authorized for generic Creator execution', 'Every spell is approved'),
  s => s.replace(/(`)[a-f0-9]{40}(` \|)/, '$1'+'0'.repeat(40)+'$2'),
]) assert.throws(() => validate(mutation(text)), assert.AssertionError);
console.log('PASS immutable baseline, 31 family rows, 39 source-qualified spell mappings, 15 pinned shadow witnesses and seven reconciliation mutation controls');
