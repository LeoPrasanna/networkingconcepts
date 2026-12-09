#!/usr/bin/env node
// Pre-generates "Listen to this lesson" MP3s with ElevenLabs (voice: Amelia) and records them in site/audio/manifest.json.
// The API key is read from the environment and never reaches the website.
//
//   ELEVENLABS_API_KEY=...  node scripts/tts-elevenlabs.mjs            # generate within budget
//   node scripts/tts-elevenlabs.mjs --dry-run                          # show what would be generated (no key needed)
//
// Env:
//   ELEVENLABS_VOICE_ID   default ZF6FPAbjXT4488VcRRnw (Amelia)
//   ELEVENLABS_MODEL      default eleven_flash_v2_5 (cheaper per character); eleven_multilingual_v2 = higher quality
//   MAX_CHARS             character budget for this run (default 9000, fits the free 10k credits/month)
//   ONLY                  comma-separated concept ids to (re)generate
//
// Only lessons whose text changed (sha256) are regenerated. Stops cleanly when the budget or quota runs out,
// so a monthly run gradually voices the whole site on the free plan.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'site');
const DRY = process.argv.includes('--dry-run');
const KEY = process.env.ELEVENLABS_API_KEY;
const VOICE = process.env.ELEVENLABS_VOICE_ID || 'ZF6FPAbjXT4488VcRRnw';
const MODEL = process.env.ELEVENLABS_MODEL || 'eleven_flash_v2_5';
const BUDGET = Number(process.env.MAX_CHARS || 9000);
const ONLY = (process.env.ONLY || '').split(',').map(s => s.trim()).filter(Boolean);
if (!DRY && !KEY) { console.error('ELEVENLABS_API_KEY is not set (add it as a repository secret).'); process.exit(1); }

// Load content exactly as the site does.
const html = readFileSync(path.join(root, 'index.html'), 'utf8');
const ctx = { window: {} }; vm.createContext(ctx);
for (const m of html.matchAll(/<script src="(assets\/data\/[^"]+)"/g)) vm.runInContext(readFileSync(path.join(root, m[1]), 'utf8'), ctx);
const NC = ctx.NC;
const order = NC.tracks.flatMap(t => NC.concepts.filter(c => c.track === t.id));
const byId = Object.fromEntries(order.map(c => [c.id, c]));

const ENT = { '&lt;': '<', '&gt;': '>', '&amp;': '&', '&nbsp;': ' ', '&quot;': '"', '&#39;': "'" };
function strip(s) {
  return String(s || '')
    .replace(/<pre[\s\S]*?<\/pre>|<table[\s\S]*?<\/table>/g, ' ')
    .replace(/<\/(p|li|h3|ol|ul)>/g, '. ')
    .replace(/<[^>]+>/g, '')
    .replace(/\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g, (m, id, t) => t || (byId[id] ? byId[id].title : id))
    .replace(/&[a-z#0-9]+;/g, e => ENT[e] || ' ');
}
function tidy(t) {
  return t.replace(/→/g, ' to ').replace(/←/g, ' from ').replace(/↔/g, ' and ').replace(/×/g, ' times ')
    .replace(/≈/g, ' about ').replace(/\be\.g\./gi, 'for example').replace(/\bi\.e\./gi, 'that is')
    .replace(/[✓✗✕★•]|\u{1F512}/gu, ' ').replace(/\.\s*\./g, '.').replace(/\s+/g, ' ').trim();
}
function lessonText(c) {
  const parts = [c.title + '.', strip(c.summary), 'What it is. ' + strip(c.what), 'How it works. ' + strip(c.how)];
  if (c.analogy) parts.push('Here is an analogy. ' + strip(c.analogy));
  if (c.pitfalls?.length) parts.push('Common pitfalls. ' + c.pitfalls.map(strip).join(' '));
  return tidy(parts.join(' '));
}

const manPath = path.join(root, 'audio', 'manifest.json');
const manifest = existsSync(manPath) ? JSON.parse(readFileSync(manPath, 'utf8')) : { voice: 'Amelia', voiceId: VOICE, model: MODEL, credit: 'Narration voice: Amelia by ElevenLabs (elevenlabs.io)', lessons: {} };
manifest.voiceId = VOICE; manifest.model = MODEL;

let used = 0, made = 0, skipped = 0;
const todo = order.filter(c => !ONLY.length || ONLY.includes(c.id));
for (const c of todo) {
  const text = lessonText(c);
  const hash = createHash('sha256').update(VOICE + MODEL + text).digest('hex').slice(0, 16);
  const cur = manifest.lessons[c.id];
  if (cur && cur.hash === hash && existsSync(path.join(root, cur.file))) { skipped++; continue; }
  if (used + text.length > BUDGET) { console.log(`Budget reached (${used}/${BUDGET} chars). Next run continues from "${c.id}".`); break; }
  if (DRY) { console.log(`would generate ${c.id}: ${text.length} chars`); used += text.length; continue; }

  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}?output_format=mp3_44100_64`, {
    method: 'POST',
    headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
    body: JSON.stringify({ text, model_id: MODEL, voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0.2, use_speaker_boost: true } })
  });
  if (!res.ok) {
    const body = await res.text();
    console.error(`ElevenLabs ${res.status} for ${c.id}: ${body.slice(0, 300)}`);
    if (res.status === 401 || res.status === 402 || res.status === 429 || /quota/i.test(body)) { console.log('Stopping: quota/auth/rate limit. Progress so far is saved.'); break; }
    continue;
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const file = `audio/${c.id}.mp3`;
  mkdirSync(path.join(root, 'audio'), { recursive: true });
  writeFileSync(path.join(root, file), buf);
  manifest.lessons[c.id] = { file, hash, chars: text.length, bytes: buf.length };
  writeFileSync(manPath, JSON.stringify(manifest, null, 1) + '\n');
  used += text.length; made++;
  console.log(`✓ ${c.id}: ${text.length} chars → ${file} (${Math.round(buf.length / 1024)} KB)`);
}
const total = order.length, have = Object.keys(manifest.lessons).filter(id => byId[id]).length;
console.log(`Done. generated=${made} up-to-date=${skipped} chars-used=${used}. Lessons voiced: ${have}/${total}.`);
if (!DRY && made) writeFileSync(manPath, JSON.stringify(manifest, null, 1) + '\n');
