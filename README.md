# Networking Concepts

A free, static learning site that teaches networking visually, from Ethernet to BGP.
There are **33 concepts in 8 tracks**. Each concept page has:

- an **animated, step-through diagram** (play, pause, previous/next step, speed control)
- *What it is* and *How it works* in plain language, plus an analogy
- a **Basic** example you can run on a laptop and an **Intermediate** example (servers, cloud, Kubernetes)
- common pitfalls and "Check yourself" questions
- **Learn first / Unlocks / Related** cross-links, and an interactive **concept map**
- **voice narration** (browser speech, prefers an Indian English female voice): a *Listen to this lesson* button with Pause, Resume and Stop, optional spoken diagram steps, and a speaker button in the top bar to turn narration on or off, choose the voice and set the speed
- links to the **official sources** (IETF RFCs, IEEE 802, ISO/ITU, IANA, NIST)

It has no build step, no framework and no external CDN. It is plain HTML, CSS and JS and runs anywhere.

## Run locally

```bash
python3 -m http.server 8000 -d site
# open http://localhost:8000
```

## Deploy to GitHub Pages

1. Create a repository and push this folder to the default branch (`develop` or `main`).
2. In the repository, go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
3. Push. `.github/workflows/pages.yml` validates the content and then publishes `site/`.
   The site appears at `https://<user>.github.io/<repo>/`.

`.github/workflows/links.yml` checks every reference URL weekly, so dead RFC or vendor links get caught.

## Project layout

```
site/
  index.html                 shell: top bar, sidebar, <main>
  assets/css/styles.css      dark/light theme, layout, diagram styles
  assets/js/engine.js        ScenePlayer: renders and animates a scene (pure data → SVG)
  assets/js/app.js           hash router, pages, search, concept map, progress
  assets/data/tracks.js      track order (= learning order)
  assets/data/c-*.js         concept content, one file per group of tracks
scripts/validate.mjs         content checks (run in CI)
docs/CONTEXT.md              architecture decisions and the scene schema
```

## Add or edit a concept

Add an `NC.add({...})` block to the right `site/assets/data/c-*.js` file:

```js
NC.add({
  id: 'qos', track: 'edge', title: 'QoS', layer: 'Layer 3', level: 'Intermediate',
  summary: 'One sentence. Use [[id]] or [[id|custom text]] to link other concepts.',
  prereqs: ['ip-address'],          // must be in the same or an earlier track
  related: ['tcp'],
  what: `<p>…</p>`, how: `<p>…</p>`, analogy: '…',
  basic: { title: '…', html: `<pre><code>…</code></pre>` },
  intermediate: { title: '…', html: `…` },
  pitfalls: ['…'], check: [{ q: '…', a: '…' }],
  refs: [{ t: 'RFC 2474: DiffServ', u: 'https://www.rfc-editor.org/rfc/rfc2474' }],
  scene: { /* see docs/CONTEXT.md */ }
});
```

Then run `node scripts/validate.mjs`. It fails on unknown ids, broken `[[links]]`, prerequisite cycles, prerequisites in later tracks, scene nodes that don't exist, clipped labels and non-HTTPS references.

Inside template literals, escape backslashes as `\\` and write `<` as `&lt;` in code samples.

## Conventions

- Examples use documentation address space only (192.0.2.0/24, 198.51.100.0/24, 203.0.113.0/24, 2001:db8::/32, ASNs 64496–64511) or RFC 1918 private ranges.
- Learner progress and the theme choice are stored in `localStorage`. Nothing is sent anywhere.
- The site respects `prefers-reduced-motion`.

## Lesson audio with ElevenLabs (voice: Amelia)

"Listen to this lesson" plays a pre-generated MP3 when one exists in `site/audio/`, and otherwise falls back to the browser's built-in voice. Diagram steps always use the browser voice.

1. Add your key as a repository secret: **Settings → Secrets and variables → Actions → New repository secret**, named `ELEVENLABS_API_KEY`. Never put the key in site code.
2. Go to **Actions → "Generate lesson audio" → Run workflow**. The default budget is 9,000 characters, which fits the free plan's 10k credits per month.
3. The workflow commits the MP3s and `site/audio/manifest.json`, then redeploys the site. It also runs on the 2nd of every month and continues where it stopped.

Only lessons whose text changed are regenerated. All 33 lessons together are about 47k characters.
Free-plan audio is for non-commercial use only and must credit ElevenLabs. The site shows "Voice: Amelia · ElevenLabs" next to the player and on the About page.
To preview what would be generated without using credits: `node scripts/tts-elevenlabs.mjs --dry-run`.
