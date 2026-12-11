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

## Narration audio (Azure AI Speech)

Every lesson ("Listen to this lesson") and every diagram step plays a pre-recorded MP3 from `site/audio/`, all in one voice: **Ananya** (`en-IN-AnanyaNeural`). There is no browser text-to-speech and no voice picker. Narration is on by default, and visitors can mute it with the speaker button or change the speed (0.75×–2×). Both choices are remembered in their browser.

- Secrets: `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION` (`centralindia`). The key never reaches the site.
- To regenerate after editing content, go to **Actions → "Generate narration audio (Azure AI Speech)" → Run workflow**. Only changed text is re-recorded, and the site redeploys automatically.
- To change the site's voice, run the workflow with a different `voice` value. Everything is re-recorded (about 130k characters, within the free 0.5M chars/month).
- To preview without using any quota: `node scripts/tts.mjs --dry-run`.
