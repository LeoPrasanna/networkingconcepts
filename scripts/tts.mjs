#!/usr/bin/env node
// Pre-generates narration MP3s and records them in site/audio/manifest.json. API keys come from the
// environment (GitHub Actions secrets) and never reach the website.
//
// Providers
//   azure       Azure AI Speech, default voice en-IN-NeerjaNeural (Indian English, female). Free F0 = 0.5M chars/month,
//               enough for every lesson AND every diagram step in one run.
//               Needs AZURE_SPEECH_KEY and AZURE_SPEECH_REGION (e.g. centralindia).
//   elevenlabs  ElevenLabs, default voice Amelia. Free plan = 10k credits/month, so lessons only, spread over months.
//               Needs ELEVENLABS_API_KEY.
//
//   node scripts/tts.mjs --dry-run              show what would be generated (no key needed)
//   PROVIDER=azure node scripts/tts.mjs         generate
//
// Env: PROVIDER (azure|elevenlabs; default: azure if AZURE_SPEECH_KEY is set), VOICE, MAX_CHARS,
//      INCLUDE_STEPS (1/0; default 1 for azure, 0 for elevenlabs), ONLY (comma-separated concept ids),
//      ELEVENLABS_MODEL (default eleven_flash_v2_5), AZURE_RATE (SSML prosody rate, default -5%).
// Only text that changed (or a changed provider/voice) is regenerated. Stops cleanly at the budget or quota.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'site');
const DRY = process.argv.includes('--dry-run');
const env = process.env;
const PROVIDER = (env.PROVIDER || (env.AZURE_SPEECH_KEY ? 'azure' : 'elevenlabs')).toLowerCase();
const AZ = PROVIDER === 'azure';
const VOICE = env.VOICE || (AZ ? 'en-IN-NeerjaNeural' : 'ZF6FPAbjXT4488VcRRnw');
const VOICE_LABEL = AZ ? VOICE.replace(/^[a-z]{2}-[A-Z]{2}-/, '').replace(/Neural$/, '') : (env.VOICE ? 'ElevenLabs voice' : 'Amelia');
const MODEL = env.ELEVENLABS_MODEL || 'eleven_flash_v2_5';
const BUDGET = Number(env.MAX_CHARS || (AZ ? 450000 : 9000));
const STEPS = (env.INCLUDE_STEPS ?? (AZ ? '1' : '0')) === '1';
const ONLY = (env.ONLY || '').split(',').map(s => s.trim()).filter(Boolean);
const AZ_RATE = env.AZURE_RATE || '-5%';
if (!['azure', 'elevenlabs'].includes(PROVIDER)) { console.error(`Unknown PROVIDER "${PROVIDER}"`); process.exit(1); }
if (!DRY) {
  if (AZ && !(env.AZURE_SPEECH_KEY && env.AZURE_SPEECH_REGION)) { console.error('Set AZURE_SPEECH_KEY and AZURE_SPEECH_REGION (repository secrets).'); process.exit(1); }
  if (!AZ && !env.ELEVENLABS_API_KEY) { console.error('Set ELEVENLABS_API_KEY (repository secret).'); process.exit(1); }
}

// ---------- content (loaded exactly as the site loads it) ----------
const html = readFileSync(path.join(root, 'index.html'), 'utf8');
const ctx = { window: {} }; vm.createContext(ctx);
for (const m of html.matchAll(/<script src="(assets\/data\/[^"]+)"/g)) vm.runInContext(readFileSync(path.join(root, m[1]), 'utf8'), ctx);
const NC = ctx.NC;
const order = NC.tracks.flatMap(t => NC.concepts.filter(c => c.track === t.id));
const byId = Object.fromEntries(order.map(c => [c.id, c]));
const ENT = { '&lt;': '<', '&gt;': '>', '&amp;': '&', '&nbsp;': ' ', '&quot;': '"', '&#39;': "'" };
const strip = s => String(s || '')
  .replace(/<pre[\s\S]*?<\/pre>|<table[\s\S]*?<\/table>/g, ' ')
  .replace(/<\/(p|li|h3|ol|ul)>/g, '. ')
  .replace(/<[^>]+>/g, '')
  .replace(/\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g, (m, id, t) => t || (byId[id] ? byId[id].title : id))
  .replace(/&[a-z#0-9]+;/g, e => ENT[e] || ' ');
const tidy = t => t.replace(/→/g, ' to ').replace(/←/g, ' from ').replace(/↔/g, ' and ').replace(/×/g, ' times ')
  .replace(/≈/g, ' about ').replace(/\be\.g\./gi, 'for example').replace(/\bi\.e\./gi, 'that is')
  .replace(/[✓✗✕★•]|\u{1F512}/gu, ' ').replace(/\.\s*\./g, '.').replace(/\s+/g, ' ').trim();
function lessonText(c) {
  const ex = (NC._explain || {})[c.id] || [];
  const parts = [c.title + '.', strip(c.summary)];
  if (ex.length) ex.forEach(([h, body]) => parts.push(h + '. ' + strip(body)));
  else { parts.push('What it is. ' + strip(c.what), 'How it works. ' + strip(c.how)); if (c.analogy) parts.push('Here is an analogy. ' + strip(c.analogy)); }
  if (c.pitfalls?.length) parts.push('Common pitfalls. ' + c.pitfalls.map(strip).join(' '));
  return tidy(parts.join(' '));
}

// ---------- providers ----------
const xml = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
async function synthAzure(text) {
  const lang = VOICE.slice(0, 5);
  const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${lang}"><voice name="${VOICE}"><prosody rate="${AZ_RATE}">${xml(text)}</prosody></voice></speak>`;
  return fetch(`https://${env.AZURE_SPEECH_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: 'POST',
    headers: { 'Ocp-Apim-Subscription-Key': env.AZURE_SPEECH_KEY, 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3', 'User-Agent': 'networkingconcepts-tts' },
    body: ssml
  });
}
async function synthEleven(text) {
  return fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}?output_format=mp3_44100_64`, {
    method: 'POST',
    headers: { 'xi-api-key': env.ELEVENLABS_API_KEY, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
    body: JSON.stringify({ text, model_id: MODEL, voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0.2, use_speaker_boost: true } })
  });
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
let lastCall = 0;
async function synth(text) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const gap = AZ ? 3200 : 500;                      // Azure F0 allows ~20 requests/minute
    const wait = lastCall + gap - Date.now(); if (wait > 0) await sleep(wait);
    lastCall = Date.now();
    const res = AZ ? await synthAzure(text) : await synthEleven(text);
    if (res.ok) return Buffer.from(await res.arrayBuffer());
    const body = await res.text();
    if ((res.status === 429 || res.status >= 500) && attempt < 3) { const s = Number(res.headers.get('retry-after')) || 15 * (attempt + 1); console.log(`  rate limited, retrying in ${s}s`); await sleep(s * 1000); continue; }
    const fatal = res.status === 401 || res.status === 402 || res.status === 403 || /quota/i.test(body);
    throw Object.assign(new Error(`${PROVIDER} ${res.status}: ${body.slice(0, 300)}`), { fatal });
  }
}

// ---------- manifest ----------
const manPath = path.join(root, 'audio', 'manifest.json');
const manifest = existsSync(manPath) ? JSON.parse(readFileSync(manPath, 'utf8')) : {};
manifest.lessons ||= {}; manifest.steps ||= {};
manifest.provider = PROVIDER; manifest.voice = VOICE_LABEL; manifest.voiceId = VOICE;
manifest.credit = AZ ? `Narration voice: ${VOICE_LABEL} (Microsoft Azure AI Speech)` : `Narration voice: ${VOICE_LABEL} by ElevenLabs (elevenlabs.io)`;
const save = () => { mkdirSync(path.dirname(manPath), { recursive: true }); writeFileSync(manPath, JSON.stringify(manifest, null, 1) + '\n'); };
const hashOf = text => createHash('sha256').update(PROVIDER + VOICE + (AZ ? AZ_RATE : MODEL) + text).digest('hex').slice(0, 16);

// Preflight (Azure): confirm the voice exists in this region before spending ~15 minutes on requests.
if (AZ && !DRY) {
  const r = await fetch(`https://${env.AZURE_SPEECH_REGION}.tts.speech.microsoft.com/cognitiveservices/voices/list`, { headers: { 'Ocp-Apim-Subscription-Key': env.AZURE_SPEECH_KEY } });
  if (!r.ok) {
    // Diagnose: is the key valid for this region (token endpoint), and does the TTS host answer at all?
    const R = env.AZURE_SPEECH_REGION.trim();
    const tok = await fetch(`https://${R}.api.cognitive.microsoft.com/sts/v1.0/issueToken`, { method: 'POST', headers: { 'Ocp-Apim-Subscription-Key': env.AZURE_SPEECH_KEY.trim(), 'Content-Length': '0' } }).then(x => x.status).catch(e => 'ERR ' + e.message);
    const anon = await fetch(`https://${R}.tts.speech.microsoft.com/cognitiveservices/voices/list`).then(x => x.status).catch(e => 'ERR ' + e.message);
    const ci = await fetch(`https://centralindia.tts.speech.microsoft.com/cognitiveservices/voices/list`).then(x => x.status).catch(e => 'ERR ' + e.message);
    console.error(`Diagnostics: region length=${env.AZURE_SPEECH_REGION.length} (trimmed ${R.length}), key length=${env.AZURE_SPEECH_KEY.length}; token endpoint=${tok}; TTS host without key=${anon}; centralindia TTS host without key=${ci}`);
    console.error(`Preflight failed: voices/list returned ${r.status} ${(await r.text()).slice(0, 200)}. Check AZURE_SPEECH_KEY and that AZURE_SPEECH_REGION matches the resource.`); process.exit(1);
  }
  const voices = await r.json();
  const inVoices = voices.filter(v => v.Locale === 'en-IN').map(v => `${v.ShortName} (${v.Gender})`);
  console.log(`Region ${env.AZURE_SPEECH_REGION} offers ${voices.length} voices. en-IN: ${inVoices.join(', ') || 'none'}`);
  if (!voices.some(v => v.ShortName === VOICE)) { console.error(`Voice ${VOICE} is not available in ${env.AZURE_SPEECH_REGION}. Pick one of the en-IN voices above, or create the Speech resource in another region.`); process.exit(1); }
}

// Jobs in learning order: each lesson, then its diagram steps.
const jobs = [];
for (const c of order.filter(c => !ONLY.length || ONLY.includes(c.id))) {
  jobs.push({ id: c.id, kind: 'lesson', text: lessonText(c), file: `audio/${c.id}.mp3` });
  if (STEPS) c.scene.steps.forEach((st, k) => jobs.push({ id: c.id, kind: 'step', k, text: tidy(st.caption), file: `audio/steps/${c.id}-${k + 1}.mp3` }));
}
const current = j => j.kind === 'lesson' ? manifest.lessons[j.id] : (manifest.steps[j.id] || [])[j.k];
let used = 0, made = 0, fresh = 0, stop = false, fails = 0;
for (const j of jobs) {
  if (stop) break;
  const hash = hashOf(j.text), cur = current(j);
  if (cur && cur.hash === hash && existsSync(path.join(root, cur.file))) { fresh++; continue; }
  if (used + j.text.length > BUDGET) { console.log(`Budget reached (${used}/${BUDGET} chars). The next run continues from ${j.id}${j.kind === 'step' ? ' step ' + (j.k + 1) : ''}.`); break; }
  if (DRY) { used += j.text.length; made++; continue; }
  try {
    const buf = await synth(j.text);
    mkdirSync(path.dirname(path.join(root, j.file)), { recursive: true });
    writeFileSync(path.join(root, j.file), buf);
    const rec = { file: j.file, hash, chars: j.text.length };
    if (j.kind === 'lesson') manifest.lessons[j.id] = rec;
    else { manifest.steps[j.id] ||= []; manifest.steps[j.id][j.k] = rec; }
    save();
    used += j.text.length; made++; fails = 0;
    console.log(`✓ ${j.file} (${j.text.length} chars, ${Math.round(buf.length / 1024)} KB)`);
  } catch (e) {
    console.error(`✗ ${j.file}: ${e.message}`);
    if (e.fatal) { console.log('Stopping (auth/quota). Everything generated so far is saved.'); stop = true; }
    else if (++fails >= 5) { console.log('Stopping after 5 failures in a row. Everything generated so far is saved.'); stop = true; process.exitCode = 1; }
  }
}
const lessons = order.filter(c => manifest.lessons[c.id]).length;
const steps = order.reduce((n, c) => n + (manifest.steps[c.id] || []).filter(Boolean).length, 0);
const totalSteps = order.reduce((n, c) => n + c.scene.steps.length, 0);
console.log(`${DRY ? '[dry run] would generate' : 'Generated'} ${made} file(s), ${used} chars (${PROVIDER}, ${VOICE}). Up to date: ${fresh}.`);
console.log(`Coverage: lessons ${lessons}/${order.length}, diagram steps ${steps}/${totalSteps}.`);
if (!DRY && made) save();
