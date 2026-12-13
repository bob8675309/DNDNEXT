import { execFileSync } from 'node:child_process';
import { types } from 'node:util';

const isOid = value => typeof value === 'string' && /^[0-9a-f]{40}$/.test(value);
const isPath = value => typeof value === 'string' &&
  /^[A-Za-z0-9_.@/\[\]-]+$/.test(value) &&
  value.split('/').every(part => part && part !== '.' && part !== '..');

function copyArrayEntries(value) {
  if (types.isProxy(value) || !Array.isArray(value)) return null;
  const entries = [];
  for (let index = 0; index < value.length; index++) {
    const entry = Object.getOwnPropertyDescriptor(value, index);
    if (!entry || !Object.hasOwn(entry, 'value')) return null;
    entries.push(entry.value);
  }
  return entries;
}

const recordFields = ['path', 'blob', 'mode', 'edges', 'unresolved', 'dynamicUnknown', 'generatedUnknown', 'reviewed'];

const envelopeFields = ['cwd', 'commit', 'tree', 'roots', 'records'];

function copyDataFields(value, fields) {
  if (!value || typeof value !== 'object' || types.isProxy(value) || Array.isArray(value)) return null;
  const record = Object.create(null);
  for (const field of fields) {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    if (descriptor && !Object.hasOwn(descriptor, 'value')) return null;
    record[field] = descriptor?.value;
  }
  return record;
}

// Bind explicit review records to committed objects. Review completeness is
// scoped to the supplied inventory and cannot establish runtime closure.
export function readDependencyEvidence(input) {
  const issues = [];
  const nodes = new Map();
  let validatedRevision;
  const result = () => ({
    ...validatedRevision,
    inventoryValid: issues.length === 0,
    issues,
    nodes: [...nodes.values()],
    closureProven: false,
    bypassAuthorized: false,
    recommendation: 'full',
  });
  const envelope = copyDataFields(input, envelopeFields);
  const { cwd, commit, tree, roots: suppliedRoots, records: suppliedRecords } = envelope ?? {};
  const roots = copyArrayEntries(suppliedRoots);
  const records = copyArrayEntries(suppliedRecords);
  if (!isOid(commit) || !isOid(tree) || !roots || !roots.length ||
      !roots.every(isPath) || new Set(roots).size !== roots.length ||
      !records) {
    issues.push({ kind: 'ambiguous-input' });
    return result();
  }

  const git = (args, input) => execFileSync('git', ['--no-replace-objects', ...args], {
    cwd, input, encoding: 'utf8', stdio: [input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe'], maxBuffer: 8 * 1024 * 1024,
  });
  let inventory;
  try {
    if (git(['cat-file', '-t', commit]).trim() !== 'commit' ||
        git(['rev-parse', '--verify', commit + '^{tree}']).trim() !== tree) {
      issues.push({ kind: 'tree-mismatch' });
      return result();
    }
    inventory = new Map();
    for (const entry of git(['ls-tree', '-r', '-t', '-z', '--full-tree', tree]).split('\0')) {
      if (!entry) continue;
      const separator = entry.indexOf('\t');
      const path = entry.slice(separator + 1);
      if (inventory.has(path)) {
        issues.push({ kind: 'ambiguous-tree-path', path });
        return result();
      }
      inventory.set(path, entry.slice(0, separator));
    }
    validatedRevision = { commit, tree };
  } catch {
    issues.push({ kind: 'missing-or-unreadable-object', object: commit });
    return result();
  }

  const pinnedBlobs = new Set();
  const candidates = records.map(suppliedRecord => {
    const record = copyDataFields(suppliedRecord, recordFields);
    const edges = copyArrayEntries(record?.edges);
    const unresolved = copyArrayEntries(record?.unresolved);
    if (!record || !isPath(record.path) || !isOid(record.blob) ||
        !['100644', '100755'].includes(record.mode) ||
        !edges || !edges.every(isPath) ||
        new Set(edges).size !== edges.length ||
        !unresolved ||
        !unresolved.every(value => typeof value === 'string' && value.trim()) ||
        typeof record.dynamicUnknown !== 'boolean' || typeof record.generatedUnknown !== 'boolean') {
      return null;
    }
    const { path, blob, mode } = record;
    const pinMatches = inventory.get(path) === mode + ' blob ' + blob;
    if (pinMatches) pinnedBlobs.add(blob);
    return { record, edges, unresolved, pinMatches };
  });

  const objectTypes = new Map();
  if (pinnedBlobs.size) {
    const ids = [...pinnedBlobs];
    try {
      const output = git(['cat-file', '--batch-check=%(objectname) %(objecttype)'], ids.join('\n') + '\n');
      const lines = output.split('\n');
      if (lines.length !== ids.length + 1 || lines.pop() !== '') throw new Error('Invalid batch length');
      for (const [index, id] of ids.entries()) {
        const match = /^([a-f0-9]{40}) (blob|commit|tree|tag|missing)$/.exec(lines[index]);
        if (match?.[1] !== id) throw new Error('Invalid batch response');
        objectTypes.set(id, match[2]);
      }
    } catch {
      objectTypes.clear();
    }
  }

  for (const candidate of candidates) {
    if (!candidate || nodes.has(candidate.record.path)) {
      issues.push({ kind: 'ambiguous-input' });
      continue;
    }
    const { record, edges, unresolved, pinMatches } = candidate;
    const { path, blob, mode, dynamicUnknown, generatedUnknown } = record;
    if (!pinMatches) {
      issues.push({ kind: 'path-pin-mismatch', path });
      continue;
    }
    const type = objectTypes.get(blob);
    if (!type || type === 'missing') {
      issues.push({ kind: 'missing-or-unreadable-object', path, object: blob });
      continue;
    }
    if (type !== 'blob') {
      issues.push({ kind: 'object-type-mismatch', path, object: blob, type });
      continue;
    }
    nodes.set(path, { path, blob, mode, edges, reviewed: record.reviewed === true,
      unresolved, dynamicUnknown, generatedUnknown });
    if (record.reviewed !== true) issues.push({ kind: 'incomplete-review', path });
    for (const detail of unresolved) issues.push({ kind: 'unresolved-import', path, detail });
    if (dynamicUnknown) issues.push({ kind: 'dynamic-edge', path });
    if (generatedUnknown) issues.push({ kind: 'generated-dependency', path });
  }
  for (const path of roots) {
    if (!nodes.has(path)) issues.push({ kind: 'missing-root', path });
  }
  for (const { path, edges } of nodes.values()) {
    for (const target of edges) {
      if (!nodes.has(target)) issues.push({ kind: 'missing-edge-target', path, target });
    }
  }
  // Check reachability only after validating the graph's paths and edges.
  if (issues.length === 0) {
    const reachable = new Set();
    const pending = [...roots];
    while (pending.length) {
      const path = pending.pop();
      if (reachable.has(path)) continue;
      reachable.add(path);
      for (const target of nodes.get(path).edges) pending.push(target);
    }
    for (const path of nodes.keys()) {
      if (!reachable.has(path)) issues.push({ kind: 'unreachable-record', path });
    }
  }
  return result();
}
