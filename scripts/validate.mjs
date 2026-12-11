#!/usr/bin/env node
// Validates site content: ids, cross-links, prerequisites, scenes, references.
// Usage: node scripts/validate.mjs   (exit code 1 on any error)
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'site');
const html = readFileSync(path.join(root, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="(assets\/data\/[^"]+)"/g)].map(m => m[1]);
const ctx = { window: {} };
vm.createContext(ctx);
for (const s of scripts) vm.runInContext(readFileSync(path.join(root, s), 'utf8'), ctx, { filename: s });
const NC = ctx.NC;

const errors = [];
for (const e of (NC._sceneErr || [])) errors.push(`[scene text] ${e}`);
for (const id of Object.keys(NC._explain || {})) if (!NC.concepts.some(c => c.id === id)) errors.push(`[${id}] explanation for unknown concept`);
const err = (id, msg) => errors.push(`[${id}] ${msg}`);
const trackIdx = Object.fromEntries(NC.tracks.map((t, i) => [t.id, i]));
const ids = new Set();
for (const c of NC.concepts) {
  if (ids.has(c.id)) err(c.id, 'duplicate id');
  ids.add(c.id);
}
const linkRe = /\[\[([a-z0-9-]+)(?:\|[^\]]+)?\]\]/g;
const required = ['id', 'track', 'title', 'layer', 'level', 'summary', 'what', 'how', 'basic', 'intermediate', 'refs', 'scene'];

for (const c of NC.concepts) {
  for (const k of required) if (!c[k]) err(c.id, `missing field "${k}"`);
  if (!(c.track in trackIdx)) err(c.id, `unknown track "${c.track}"`);
  for (const p of c.prereqs || []) {
    if (!ids.has(p)) err(c.id, `unknown prereq "${p}"`);
    else {
      const pc = NC.concepts.find(x => x.id === p);
      if (trackIdx[pc.track] > trackIdx[c.track]) err(c.id, `prereq "${p}" is in a later track`);
      if (p === c.id) err(c.id, 'lists itself as prereq');
    }
  }
  for (const r of c.related || []) if (!ids.has(r)) err(c.id, `unknown related "${r}"`);
  const ex = (NC._explain || {})[c.id];
  if (!ex || ex.length < 3) err(c.id, 'missing beginner explanation (NC.explain) with at least 3 sections');
  (ex || []).forEach((sct, i) => { if (!Array.isArray(sct) || !sct[0] || !sct[1]) err(c.id, `explanation section ${i + 1} malformed`); });
  // cross-links in every string field
  const blob = JSON.stringify(c) + JSON.stringify(ex || []);
  for (const m of blob.matchAll(linkRe)) if (!ids.has(m[1])) err(c.id, `broken [[${m[1]}]] link`);
  // references
  if (!c.refs || !c.refs.length) err(c.id, 'no official references');
  for (const r of c.refs || []) if (!/^https:\/\//.test(r.u)) err(c.id, `reference not https: ${r.u}`);
  // scene integrity
  const s = c.scene || {};
  const nodes = new Set((s.nodes || []).map(n => n.id));
  const H = s.h || 360;
  for (const n of s.nodes || []) {
    if (n.x < 0 || n.x > 800 || n.y < 0 || n.y > H) err(c.id, `node "${n.id}" outside canvas`);
    if (n.kind !== 'bar' && n.y + 64 > H) err(c.id, `node "${n.id}" label clipped (y+64 > h=${H})`);
  }
  for (const l of s.links || []) for (const e of [l[0], l[1]]) if (!nodes.has(e)) err(c.id, `link to unknown node "${e}"`);
  if (!s.steps || s.steps.length < 3) err(c.id, 'scene needs at least 3 steps');
  if (!s.intro) err(c.id, 'scene has no intro');
  (s.steps || []).forEach((st, i) => {
    if (!st.caption) err(c.id, `step ${i + 1} has no caption`);
    for (const p of st.packets || []) for (const e of p.path || []) if (!nodes.has(e)) err(c.id, `step ${i + 1} path uses unknown node "${e}"`);
    for (const k of Object.keys(st.set || {})) if (!nodes.has(k)) err(c.id, `step ${i + 1} sets unknown node "${k}"`);
    for (const k of st.hl || []) if (!nodes.has(k)) err(c.id, `step ${i + 1} highlights unknown node "${k}"`);
    if (st.say && !nodes.has(st.say.at)) err(c.id, `step ${i + 1} speech bubble on unknown node "${st.say.at}"`);
    if (!st.t) err(c.id, `step ${i + 1} has no title`);
  });
}
// prerequisite cycles
const visiting = new Set(), done = new Set();
const byId = Object.fromEntries(NC.concepts.map(c => [c.id, c]));
function dfs(id, trail) {
  if (done.has(id)) return;
  if (visiting.has(id)) { errors.push(`prereq cycle: ${[...trail, id].join(' → ')}`); return; }
  visiting.add(id);
  for (const p of (byId[id]?.prereqs || [])) dfs(p, [...trail, id]);
  visiting.delete(id); done.add(id);
}
NC.concepts.forEach(c => dfs(c.id, []));

if (errors.length) {
  console.error(`✗ ${errors.length} problem(s):\n  ` + errors.join('\n  '));
  process.exit(1);
}
console.log(`✓ ${NC.concepts.length} concepts across ${NC.tracks.length} tracks validated.`);
