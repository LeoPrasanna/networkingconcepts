/* Networking Concepts — router, pages, search, concept map, progress. */
(function () {
  'use strict';
  var NC = window.NC;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
  };

  // ---------- index ----------
  var byId = {}, trackById = {}, order = [];
  NC.tracks.forEach(function (t, i) { t.idx = i; trackById[t.id] = t; });
  NC.tracks.forEach(function (t) { NC.concepts.forEach(function (c) { if (c.track === t.id) order.push(c); }); });
  order.forEach(function (c, i) { c.n = i + 1; c.unlocks = []; byId[c.id] = c; });
  order.forEach(function (c) { (c.prereqs || []).forEach(function (p) { if (byId[p]) byId[p].unlocks.push(c.id); }); });
  var done = new Set(store.get('nc.done', []));
  var player = null;
  var N = window.Narrator;
  var AUDIO = null, audioEl = null;   // pre-generated ElevenLabs lesson MP3s (audio/manifest.json), if any
  fetch('audio/manifest.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; })
    .then(function (m) { AUDIO = m; var r = route(); if (m && r.page === 'c' && byId[r.id] && $('#listen')) wireListen(byId[r.id]); })
    .catch(function () { /* no audio: browser voice is used */ });
  function stopAudio() { if (audioEl) { audioEl.pause(); audioEl.src = ''; audioEl = null; } }
  var main = $('#main'), side = $('#side');

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function link(html) {
    return String(html || '').replace(/\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g, function (m, id, txt) {
      var c = byId[id];
      return c ? '<a class="xref" href="#/c/' + id + '" title="' + esc(c.summary.replace(/\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g, function (m2, i2, t2) { return t2 || (byId[i2] ? byId[i2].title : i2); })) + '">' + (txt || c.title) + '</a>' : (txt || id);
    });
  }
  function plain(s) { return String(s || '').replace(/\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g, function (m, id, t) { return t || (byId[id] ? byId[id].title : id); }); }
  function chip(id) {
    var c = byId[id]; if (!c) return '';
    return '<a class="chip' + (done.has(id) ? ' done' : '') + '" href="#/c/' + id + '" style="--tc:' + trackById[c.track].color + '"><span class="n">' + c.n + '</span>' + esc(c.title) + '</a>';
  }
  function saveDone() { store.set('nc.done', Array.from(done)); }

  // ---------- sidebar ----------
  function renderSide() {
    var q = ($('#q') && $('#q').value || '').trim().toLowerCase();
    var html = '';
    NC.tracks.forEach(function (t) {
      var list = order.filter(function (c) { return c.track === t.id; });
      var shown = list.filter(function (c) {
        if (!q) return true;
        return (c.title + ' ' + c.id + ' ' + plain(c.summary) + ' ' + (c.aka || []).join(' ')).toLowerCase().indexOf(q) !== -1;
      });
      if (!shown.length) return;
      var d = list.filter(function (c) { return done.has(c.id); }).length;
      html += '<div class="trk" style="--tc:' + t.color + '"><a class="trk-h" href="#/t/' + t.id + '"><span class="dot"></span>' + esc(t.title) + '<span class="trk-prog">' + d + '/' + list.length + '</span></a><ul>' +
        shown.map(function (c) {
          return '<li><a href="#/c/' + c.id + '" data-id="' + c.id + '"><span class="num">' + c.n + '</span><span class="t">' + esc(c.title) + '</span>' + (done.has(c.id) ? '<span class="ck" aria-label="learned">&#10003;</span>' : '') + '</a></li>';
        }).join('') + '</ul></div>';
    });
    $('#nav').innerHTML = html || '<p class="empty">No concept matches “' + esc(q) + '”.</p>';
    markActive();
  }
  function markActive() {
    var r = route();
    document.querySelectorAll('#nav a[data-id]').forEach(function (a) { a.classList.toggle('active', r.page === 'c' && a.getAttribute('data-id') === r.id); });
  }

  // ---------- pages ----------
  function progressBar() {
    var pct = Math.round(done.size / order.length * 100);
    return '<div class="prog"><div class="prog-bar"><span style="width:' + pct + '%"></span></div><span>' + done.size + ' of ' + order.length + ' concepts learned</span></div>';
  }

  function renderHome() {
    var nextUp = order.find(function (c) { return !done.has(c.id); }) || order[0];
    main.innerHTML =
      '<section class="hero"><div class="hero-main">' +
      '<p class="eyebrow">Networking 101 → 201</p>' +
      '<h1>Learn networking from the cable to the cloud.</h1>' +
      '<p class="lead">' + order.length + ' concepts, each with an animated diagram you can step through, a plain-language explanation, a basic and an intermediate example, and a link to the official standard (RFC, IEEE, ISO).</p>' +
      '<div class="cta"><a class="btn primary" href="#/c/' + nextUp.id + '">' + (done.size ? 'Continue: ' + esc(nextUp.title) : 'Start with #1 · ' + esc(order[0].title)) + ' →</a><a class="btn" href="#/map">Explore the concept map</a></div>' +
      progressBar() + '</div>' +
      '<aside class="visit-card" id="visits" hidden aria-live="polite"><span class="vc-live"><i></i>Live count</span><b class="vc-num">…</b><span class="vc-label">visits from learners</span><span class="vc-sub">and counting</span></aside></section>' +
      '<section class="how"><div class="card"><h3>1 · Follow the path</h3><p>Tracks are ordered so every concept only depends on what came before. “Learn first” on each page tells you what to read beforehand.</p></div>' +
      '<div class="card"><h3>2 · Watch, then pause</h3><p>Every page has a moving diagram. Use ⏭ to step through one stage at a time and read the caption.</p></div>' +
      '<div class="card"><h3>3 · Try it, check it</h3><p>Run the example commands on your own machine, answer “Check yourself”, then mark the concept as learned.</p></div></section>' +
      '<section class="who"><h2>Where should I start?</h2><div class="who-grid">' +
      '<a class="card" href="#/t/foundations"><b>New to networking</b><span>Start at Foundations and go in order. Plan about 30 minutes per track.</span></a>' +
      '<a class="card" href="#/t/transport"><b>Developer</b><span>Skim tracks 1–3, then dig into Ports, TCP, DNS, HTTP and TLS.</span></a>' +
      '<a class="card" href="#/t/routing"><b>DevOps / SRE / Cloud</b><span>Subnets, routing, NAT, firewalls, VPNs and load balancers. These are the ones that cause incidents.</span></a>' +
      '<a class="card" href="#/c/packet-journey"><b>Interview prep</b><span>Start at the capstone, “What happens when you open a website”, and follow every link out of it.</span></a>' +
      '</div></section>' +
      '<section class="tracks"><h2>Learning path</h2>' +
      NC.tracks.map(function (t) {
        var list = order.filter(function (c) { return c.track === t.id; });
        return '<div class="track-card" style="--tc:' + t.color + '"><div class="tc-head"><span class="tc-n">' + (t.idx + 1) + '</span><div><h3><a href="#/t/' + t.id + '">' + esc(t.title) + '</a></h3><p>' + esc(t.blurb) + '</p></div><span class="tc-lvl">' + esc(t.level) + '</span></div><div class="chips">' + list.map(function (c) { return chip(c.id); }).join('') + '</div></div>';
      }).join('') + '</section>';
  }

  function renderTrack(t) {
    var list = order.filter(function (c) { return c.track === t.id; });
    var prevT = NC.tracks[t.idx - 1], nextT = NC.tracks[t.idx + 1];
    main.innerHTML = '<article class="track-page" style="--tc:' + t.color + '"><nav class="crumbs"><a href="#/">Home</a> / Track ' + (t.idx + 1) + '</nav>' +
      '<h1>' + esc(t.title) + '</h1><p class="lead">' + esc(t.blurb) + '</p>' +
      '<ol class="tlist">' + list.map(function (c) {
        return '<li><a href="#/c/' + c.id + '" class="' + (done.has(c.id) ? 'done' : '') + '"><span class="num">' + c.n + '</span><div><b>' + esc(c.title) + '</b><span>' + esc(plain(c.summary)) + '</span></div><span class="meta">' + esc(c.layer) + ' · ' + c.level + '</span></a></li>';
      }).join('') + '</ol>' +
      '<nav class="pager">' + (prevT ? '<a href="#/t/' + prevT.id + '">← ' + esc(prevT.title) + '</a>' : '<span></span>') + (nextT ? '<a class="r" href="#/t/' + nextT.id + '">' + esc(nextT.title) + ' →</a>' : '') + '</nav></article>';
  }

  function explainOf(c) { return (NC._explain && NC._explain[c.id]) || []; }
  function slug(t) { return 'x-' + t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40); }
  function explainHtml(c) {
    var ex = explainOf(c);
    if (!ex.length) return '<section id="what"><h2>What it is</h2>' + link(c.what) + '</section><section id="how"><h2>How it works</h2>' + link(c.how) + '</section>';
    return '<div class="explain">' + ex.map(function (sct, i) {
      return '<section class="ex-sec" id="' + slug(sct[0]) + '"><h2><span class="ex-n">' + (i + 1) + '</span>' + esc(sct[0]) + '</h2>' + link(sct[1]) + '</section>';
    }).join('') + '</div>';
  }
  function renderConcept(c) {
    var t = trackById[c.track], idx = order.indexOf(c), prev = order[idx - 1], next = order[idx + 1];
    function sec(id, h, body) { return body ? '<section id="' + id + '"><h2>' + h + '</h2>' + link(body) + '</section>' : ''; }
    function ex(id, tag, e) { return e ? '<section id="' + id + '" class="example"><h2><span class="tag ' + tag.toLowerCase() + '">' + tag + '</span>' + esc(e.title) + '</h2>' + link(e.html) + '</section>' : ''; }
    function chips(ids, empty) { return ids && ids.length ? '<div class="chips">' + ids.map(chip).join('') + '</div>' : '<p class="muted">' + empty + '</p>'; }
    var learned = done.has(c.id);
    main.innerHTML =
      '<article class="concept" style="--tc:' + t.color + '">' +
      '<nav class="crumbs"><a href="#/">Home</a> / <a href="#/t/' + t.id + '">' + esc(t.title) + '</a> / ' + esc(c.title) + '</nav>' +
      '<header class="c-head"><div class="badges"><span class="b n">#' + c.n + '</span><span class="b">' + esc(c.layer) + '</span><span class="b lvl ' + c.level.toLowerCase() + '">' + c.level + '</span></div>' +
      '<div class="c-title"><h1>' + esc(c.title) + '</h1><button type="button" class="btn mark' + (learned ? ' on' : '') + '" id="mark">' + (learned ? '&#10003; Learned' : 'Mark as learned') + '</button></div>' +
      '<p class="lead">' + link(c.summary) + '</p>' +
      (N.supported ? '<div class="listen" id="listen"><button type="button" class="btn lbtn" data-l="play"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M7 5l12 7-12 7z" fill="currentColor"/></svg> Listen to this lesson</button><button type="button" class="btn lbtn" data-l="pause" hidden>&#10074;&#10074; Pause</button><button type="button" class="btn lbtn" data-l="resume" hidden>&#9654; Resume</button><button type="button" class="btn lbtn" data-l="stop" hidden>&#9632; Stop</button><span class="lstate" aria-live="polite"></span></div>' : '') +
      '</header>' +
      '<section class="viz" aria-label="Animated diagram"><div id="player"></div></section>' +
      '<div class="c-grid"><div class="c-main">' +
      explainHtml(c) +
      (c.analogy ? '<aside class="analogy"><b>In one picture</b><p>' + link(c.analogy) + '</p></aside>' : '') +
      '<details class="quickref" id="quickref"><summary>Quick reference: tables and technical details</summary>' + link(c.what) + link(c.how) + '</details>' +
      ex('basic', 'Basic', c.basic) +
      ex('intermediate', 'Intermediate', c.intermediate) +
      (c.pitfalls && c.pitfalls.length ? '<section id="pitfalls"><h2>Common pitfalls</h2><ul class="pit">' + c.pitfalls.map(function (p) { return '<li>' + link(p) + '</li>'; }).join('') + '</ul></section>' : '') +
      (c.check && c.check.length ? '<section id="check"><h2>Check yourself</h2>' + c.check.map(function (q) { return '<details class="q"><summary>' + link(q.q) + '</summary><p>' + link(q.a) + '</p></details>'; }).join('') + '</section>' : '') +
      '</div><aside class="c-rail">' +
      '<div class="card"><h3>Learn first</h3>' + chips(c.prereqs, 'Nothing. This is a starting point.') + '</div>' +
      '<div class="card"><h3>Unlocks</h3>' + chips(c.unlocks, 'Nothing depends on this directly.') + '</div>' +
      (c.related && c.related.length ? '<div class="card"><h3>Related</h3>' + chips(c.related) + '</div>' : '') +
      '<div class="card refs"><h3>Official references</h3><ul>' + (c.refs || []).map(function (r) { return '<li><a href="' + esc(r.u) + '" target="_blank" rel="noopener">' + esc(r.t) + ' <span aria-hidden="true">↗</span></a></li>'; }).join('') + '</ul></div>' +
      '<div class="card toc"><h3>On this page</h3>' + explainOf(c).map(function (sct) { return '<a href="#/c/' + c.id + '" data-jump="' + slug(sct[0]) + '">' + esc(sct[0]) + '</a>'; }).join('') +
      '<a href="#/c/' + c.id + '" data-jump="quickref">Quick reference</a><a href="#/c/' + c.id + '" data-jump="basic">Basic example</a><a href="#/c/' + c.id + '" data-jump="intermediate">Intermediate example</a><a href="#/c/' + c.id + '" data-jump="pitfalls">Pitfalls</a><a href="#/c/' + c.id + '" data-jump="check">Check yourself</a></div>' +
      '</aside></div>' +
      '<nav class="pager">' + (prev ? '<a href="#/c/' + prev.id + '"><small>← Previous</small>' + esc(prev.title) + '</a>' : '<span></span>') + (next ? '<a class="r" href="#/c/' + next.id + '"><small>Next →</small>' + esc(next.title) + '</a>' : '') + '</nav>' +
      '</article>';
    player = new window.ScenePlayer($('#player'), c.scene, { autoplay: true, narrator: stepNarrator(c) });
    if (N.supported) wireListen(c);
    $('#mark').addEventListener('click', function () {
      if (done.has(c.id)) done.delete(c.id); else done.add(c.id);
      saveDone();
      var on = done.has(c.id);
      this.classList.toggle('on', on); this.innerHTML = on ? '&#10003; Learned' : 'Mark as learned';
      renderSide();
    });
    main.querySelectorAll('[data-jump]').forEach(function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); var s = document.getElementById(a.getAttribute('data-jump')); if (s) s.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    });
  }

  // Diagram narration for one concept: plays the recorded step MP3 when the manifest has one for this
  // exact step, otherwise falls back to the browser voice.
  function stepNarrator(c) {
    return {
      get enabled() { return N.enabled; },
      get supported() { return N.supported; },
      speak: function (caption) {
        var k = c.scene.steps.findIndex(function (st) { return st.caption === caption; });
        var rec = AUDIO && AUDIO.steps && AUDIO.steps[c.id] && AUDIO.steps[c.id][k];
        return rec ? N.playFile(rec.file) : N.speak(caption);
      },
      cancel: function () { N.cancel(); }
    };
  }
  // ---------- voice: read the lesson aloud ----------
  function lessonText(c) {
    var parts = [c.title + '.', plain(c.summary)];
    document.querySelectorAll('.explain .ex-sec').forEach(function (el) {
      var copy = el.cloneNode(true);
      copy.querySelectorAll('pre, table, .ex-n').forEach(function (x) { x.remove(); });
      var h = copy.querySelector('h2'); var head = h ? h.innerText : ''; if (h) h.remove();
      parts.push(head + '. ' + copy.innerText);
    });
    if (c.pitfalls && c.pitfalls.length) parts.push('Common pitfalls. ' + c.pitfalls.map(plain).join(' '));
    return parts.join('\n');
  }
  function wireListen(c) {
    var old = $('#listen'); if (!old) return;
    var box = old.cloneNode(true); old.parentNode.replaceChild(box, old);
    var st = box.querySelector('.lstate');
    var track = AUDIO && AUDIO.lessons && AUDIO.lessons[c.id];
    var credit = box.querySelector('.lcredit');
    if (track && !credit) { credit = document.createElement('span'); credit.className = 'lcredit'; credit.textContent = 'Voice: ' + (AUDIO.voice || 'Neerja') + (AUDIO.provider === 'azure' ? ' · Azure AI Speech' : ' · ElevenLabs'); box.appendChild(credit); }
    function show(state) {
      box.querySelector('[data-l=play]').hidden = state !== 'idle';
      box.querySelector('[data-l=pause]').hidden = state !== 'speaking';
      box.querySelector('[data-l=resume]').hidden = state !== 'paused';
      box.querySelector('[data-l=stop]').hidden = state === 'idle';
      st.textContent = state === 'speaking' ? 'Reading…' : state === 'paused' ? 'Paused' : '';
      box.classList.toggle('on', state !== 'idle');
    }
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-l]'); if (!b) return;
      var a = b.getAttribute('data-l');
      if (track) {   // recorded narration
        if (a === 'play') {
          if (player && player.playing) player.pause();
          show('speaking');
          N.playFile(track.file).then(function () { if (box.isConnected && !N.paused) show('idle'); });
        } else if (a === 'pause') { N.pause(); show('paused'); }
        else if (a === 'resume') { N.resume(); show('speaking'); }
        else if (a === 'stop') { N.cancel(); show('idle'); }
        return;
      }
      if (a === 'play') {
        if (player && player.playing) player.pause();
        show('speaking');
        N.speak(lessonText(c)).then(function () { if (box.isConnected && !N.paused) show('idle'); });
      } else if (a === 'pause') { N.pause(); show('paused'); }
      else if (a === 'resume') { N.resume(); show('speaking'); }
      else if (a === 'stop') { N.cancel(); show('idle'); }
    });
  }
  function voiceIcon() {
    var b = $('#voice'); b.classList.toggle('on', !!N.enabled); b.classList.toggle('muted', !N.enabled);
  }
  function renderVoicePanel() {
    var p = $('#vpanel'), vs = N.list(), cur = N.current();
    if (!N.supported) { p.innerHTML = '<h3>Voice narration</h3><p class="vnote">This browser doesn’t support speech. Try Chrome, Edge or Safari.</p>'; return; }
    var hint = N.hasIndianFemale() ? '' : '<p class="vnote">' + (N.hasIndian() ? 'Only a male Indian English voice was found on this device.' : 'No Indian English voice is installed on this device, so the closest English voice is used.') +
      ' To add one: <b>Windows</b> Settings → Time &amp; language → Speech → Add voices → English (India). <b>macOS</b> System Settings → Accessibility → Spoken Content → System voice → Manage Voices → English (India). <b>Android</b> Settings → Text-to-speech → Google → Install voice data → English (India). Then reload this page.</p>';
    p.innerHTML = '<h3>Voice narration</h3>' +
      '<label class="vrow"><input type="checkbox" id="v-on"' + (N.enabled ? ' checked' : '') + '> Read diagram steps aloud while they play</label>' +
      '<label class="vlbl" for="v-voice">Voice</label><select id="v-voice">' + (vs.length ? vs.map(function (v) { return '<option value="' + esc(v.name) + '"' + (cur && v.name === cur.name ? ' selected' : '') + '>' + esc(N.describe(v)) + '</option>'; }).join('') : '<option>Loading voices…</option>') + '</select>' +
      '<label class="vlbl" for="v-rate">Speed <span id="v-rate-val">' + N.rate.toFixed(2) + '×</span></label><input type="range" id="v-rate" min="0.7" max="1.3" step="0.05" value="' + N.rate + '">' +
      '<div class="vbtns"><button type="button" class="btn" id="v-test">Test voice</button><button type="button" class="btn" id="v-stop">Stop speaking</button></div>' + hint +
      '<p class="vnote">Each concept page also has a <b>Listen to this lesson</b> button that reads the whole explanation, with Pause and Stop.</p>';
    $('#v-on').addEventListener('change', function () { N.setEnabled(this.checked); voiceIcon(); });
    $('#v-voice').addEventListener('change', function () { N.setVoice(this.value); });
    $('#v-rate').addEventListener('input', function () { N.setRate(+this.value); $('#v-rate-val').textContent = (+this.value).toFixed(2) + '×'; });
    $('#v-test').addEventListener('click', function () { N.speak('Hello! I will explain each networking concept and read every step of the diagrams for you. You can pause or stop me at any time.'); });
    $('#v-stop').addEventListener('click', function () { N.cancel(); stopAudio(); });
  }

  // ---------- concept map ----------
  // Shows only the selected concept's links (prerequisites in, unlocks out), routed through the gaps
  // between boxes so lines never cross a concept. "Show all links" draws the full graph faintly.
  var mapState = { sel: null, all: false, walk: 0 };
  var REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  function ancestors(id) {
    var out = new Set(), stack = (byId[id].prereqs || []).slice();
    while (stack.length) { var p = stack.pop(); if (!out.has(p) && byId[p]) { out.add(p); stack.push.apply(stack, byId[p].prereqs || []); } }
    return out;
  }
  function renderMap(selId) {
    var colW = 186, nodeW = 144, nodeH = 36, rowH = 58, top = 70, left = 24, gapY = rowH - nodeH;
    var cols = NC.tracks.map(function (t) { return order.filter(function (c) { return c.track === t.id; }); });
    var maxRows = Math.max.apply(null, cols.map(function (c) { return c.length; }));
    var W = left + (NC.tracks.length - 1) * colW + nodeW + 24, H = top + maxRows * rowH + 6;
    var pos = {};
    cols.forEach(function (list, ci) { list.forEach(function (c, ri) { pos[c.id] = { x: left + ci * colW, y: top + ri * rowH, col: ci, row: ri }; }); });
    var heads = NC.tracks.map(function (t, ci) {
      return '<g transform="translate(' + (left + ci * colW) + ',22)"><text class="m-head" y="14">' + (ci + 1) + ' · ' + esc(t.short || t.title) + '</text><rect width="' + nodeW + '" height="4" rx="2" y="24" fill="' + t.color + '"/></g>';
    }).join('');
    var nodes = order.map(function (c) {
      var p = pos[c.id], t = trackById[c.track];
      return '<g class="m-node' + (done.has(c.id) ? ' done' : '') + '" data-id="' + c.id + '" tabindex="0" role="button" aria-label="' + esc(c.title) + '" transform="translate(' + p.x + ',' + p.y + ')" style="--tc:' + t.color + '"><rect width="' + nodeW + '" height="' + nodeH + '" rx="10"/><text x="11" y="23"><tspan class="m-n">' + c.n + '</tspan>  ' + esc(c.short || c.title) + (done.has(c.id) ? ' ✓' : '') + '</text></g>';
    }).join('');

    main.innerHTML = '<article class="map-page"><nav class="crumbs"><a href="#/">Home</a> / Concept map</nav><h1>Concept map</h1>' +
      '<p class="lead">Tracks run left to right in learning order. Pick a concept to see what to learn <b class="k-in">first</b> and what it <b class="k-out">unlocks</b>. The panel lists the full path to it.</p>' +
      '<div class="m-tools"><label class="vrow"><input type="checkbox" id="m-all"' + (mapState.all ? ' checked' : '') + '> Show all links (faint)</label>' +
      '<span class="m-legend"><i class="lg sel"></i>Selected <i class="lg in"></i>Learn first <i class="lg out"></i>Unlocks <i class="lg anc"></i>Earlier steps on the path</span></div>' +
      '<p class="m-hint muted">Swipe sideways to see all 8 tracks. The details appear below the map.</p><div class="m-layout"><div class="map-wrap"><svg id="map" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="group" aria-label="Concept map">' +
      '<defs><marker id="arr-in" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="ma-in"/></marker>' +
      '<marker id="arr-out" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="ma-out"/></marker>' +
      '<marker id="arr-faint" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="ma-faint"/></marker></defs>' +
      heads + '<g id="m-edges"></g><g>' + nodes + '</g></svg></div><aside class="m-panel card" id="m-panel" aria-live="polite"></aside></div>' + progressBar() + '</article>';

    var svg = $('#map'), gEdges = $('#m-edges');
    // Orthogonal routing. Every edge gets its own vertical lane in a gutter, and edges that share a box are
    // spread vertically, so lines and arrowheads never sit on top of each other.
    //  - next/later track: leave the source's right edge, run in the gutter LEFT of the target column, enter from the left
    //    (skipped columns are crossed in the empty row gap just above the target row)
    //  - same track: leave the right edge, run down the gutter RIGHT of the column, re-enter the target from the right
    function layoutEdges(list) {
      var outN = {}, inN = {}, outI = {}, inI = {}, lanes = {};
      list.forEach(function (e) { outN[e.a] = (outN[e.a] || 0) + 1; inN[e.b] = (inN[e.b] || 0) + 1; });
      function spread(i, n) { return n > 1 ? (i - (n - 1) / 2) * Math.min(7, 26 / (n - 1)) : 0; }
      function lane(key) { lanes[key] = (lanes[key] || 0) + 1; return lanes[key] - 1; }
      return list.map(function (e) {
        var A = pos[e.a], B = pos[e.b];
        var oi = outI[e.a] = (outI[e.a] || 0) + 1, ii = inI[e.b] = (inI[e.b] || 0) + 1;
        var y1 = A.y + nodeH / 2 + spread(oi - 1, outN[e.a]), y2 = B.y + nodeH / 2 + spread(ii - 1, inN[e.b]);
        var xr = A.x + nodeW, d;
        if (A.col === B.col) {
          var xs = xr + 7 + (lane('R' + A.col) % 4) * 5;
          d = 'M' + xr + ',' + y1 + ' H' + xs + ' V' + y2 + ' H' + (xr + 2);
        } else {
          var xv = B.x - 7 - (lane('L' + B.col) % 4) * 5;
          if (B.col === A.col + 1) d = 'M' + xr + ',' + y1 + ' H' + xv + ' V' + y2 + ' H' + (B.x - 2);
          else {
            var xo = xr + 7 + (lane('R' + A.col) % 4) * 5, ly = B.y - gapY / 2 + ((lane('Y' + B.row + ':' + B.col) % 3) - 1) * 5;
            d = 'M' + xr + ',' + y1 + ' H' + xo + ' V' + ly + ' H' + xv + ' V' + y2 + ' H' + (B.x - 2);
          }
        }
        var eid = 'e-' + e.a + '-' + e.b;
        var out = '<path class="m-halo' + (e.cls === 'faint' ? ' thin' : '') + '" d="' + d + '"/>' +
          '<path id="' + eid + '" class="m-edge ' + e.cls + '" data-a="' + e.a + '" data-b="' + e.b + '" d="' + d + '"' + (e.cls === 'anc' || e.cls === 'faint' ? '' : ' marker-end="url(#arr-' + e.cls + ')"') + '/>';
        if ((e.cls === 'in' || e.cls === 'out') && !REDUCED) {   // a dot that keeps travelling from topic to topic along the link
          out += '<circle class="m-comet ' + e.cls + '" r="4.5"><animateMotion dur="1.8s" repeatCount="indefinite" begin="' + ((oi + ii) % 4) * 0.35 + 's"><mpath href="#' + eid + '"/></animateMotion></circle>';
        }
        return out;
      }).join('');
    }
    function draw(id) {
      var list = [];
      if (mapState.all) order.forEach(function (c) { (c.prereqs || []).forEach(function (p) { list.push({ a: p, b: c.id, cls: 'faint' }); }); });
      var anc = id ? ancestors(id) : new Set();
      if (id) {
        anc.forEach(function (aId) { (byId[aId].prereqs || []).forEach(function (p) { list.push({ a: p, b: aId, cls: 'anc' }); }); });
        (byId[id].prereqs || []).forEach(function (p) { list.push({ a: p, b: id, cls: 'in' }); });
        byId[id].unlocks.forEach(function (u) { list.push({ a: id, b: u, cls: 'out' }); });
      }
      // faint/ancestor lines first so the selected concept's links render on top
      gEdges.innerHTML = layoutEdges(list.filter(function (e) { return e.cls === 'faint' || e.cls === 'anc'; })) +
        layoutEdges(list.filter(function (e) { return e.cls === 'in' || e.cls === 'out'; }));
      svg.classList.toggle('focus', !!id);
      svg.querySelectorAll('.m-node').forEach(function (n) {
        var nid = n.getAttribute('data-id');
        n.classList.toggle('sel', nid === id);
        n.classList.toggle('in', !!id && (byId[id].prereqs || []).indexOf(nid) !== -1);
        n.classList.toggle('out', !!id && byId[id].unlocks.indexOf(nid) !== -1);
        n.classList.toggle('anc', anc.has(nid) && (byId[id].prereqs || []).indexOf(nid) === -1);
      });
      return anc;
    }
    function panel(id) {
      var p = $('#m-panel');
      if (!id) { p.innerHTML = '<div class="mp-a"><h3>Pick a concept</h3><p class="muted">Click or tab to any box above. Its prerequisites, what it unlocks, and the full path to it appear here.</p></div>'; return; }
      var c = byId[id], anc = ancestors(id), path = order.filter(function (x) { return anc.has(x.id); });
      var todo = path.filter(function (x) { return !done.has(x.id); }).length;
      p.innerHTML = '<div class="mp-a"><span class="b n" style="background:' + trackById[c.track].color + ';border-color:' + trackById[c.track].color + '">#' + c.n + '</span> <span class="muted">' + esc(trackById[c.track].title) + '</span>' +
        '<h3>' + esc(c.title) + '</h3><p class="m-sum">' + esc(plain(c.summary)) + '</p><a class="btn primary" href="#/c/' + c.id + '">Open lesson →</a></div>' +
        '<div class="mp-b"><h4>Learn first</h4>' + (c.prereqs && c.prereqs.length ? '<div class="chips">' + c.prereqs.map(chip).join('') + '</div>' : '<p class="muted">Nothing. This is a starting point.</p>') +
        '<h4>Unlocks</h4>' + (c.unlocks.length ? '<div class="chips">' + c.unlocks.map(chip).join('') + '</div>' : '<p class="muted">Nothing depends on it directly.</p>') + '</div>' +
        '<div class="mp-c">' + (path.length ? '<button type="button" class="btn walk" id="m-walk"><svg viewBox="0 0 24 24" width="14" height="14"><path d="M7 5l12 7-12 7z" fill="currentColor"/></svg> Walk the path to ' + esc(c.short || c.title) + '</button>' : '') + '<h4>Full path to here' + (path.length ? ' <span class="muted">(' + path.length + ' concepts' + (todo ? ', ' + todo + ' not yet learned' : ', all learned ✓') + ')</span>' : '') + '</h4>' +
        (path.length ? '<ol class="m-path">' + path.map(function (x) { return '<li class="' + (done.has(x.id) ? 'done' : '') + '"><a href="#/c/' + x.id + '">' + x.n + ' · ' + esc(x.title) + '</a></li>'; }).join('') + '<li class="here">' + c.n + ' · ' + esc(c.title) + '</li></ol>' : '<p class="muted">You can start here.</p>') + '</div>';
    }
    // Walk the learning path: starting concepts light up, then a dot travels along each link into the next
    // concept, which lights up when the dot arrives, until the selected concept is reached.
    function walk(id) {
      var token = ++mapState.walk, set = ancestors(id); set.add(id);
      var seq = order.filter(function (x) { return set.has(x.id); });
      svg.classList.add('walking');
      svg.querySelectorAll('.m-node').forEach(function (n) { n.classList.remove('lit'); });
      var btn = $('#m-walk'); if (btn) { btn.disabled = true; btn.lastChild.textContent = ' Walking…'; }
      var stepMs = REDUCED ? 250 : 950, i = 0;
      function light(cid) { var n = svg.querySelector('.m-node[data-id="' + cid + '"]'); if (n) n.classList.add('lit'); }
      function travel(a, b) {
        var path = document.getElementById('e-' + a + '-' + b); if (!path || REDUCED) return;
        var len = path.getTotalLength(), dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        dot.setAttribute('r', '6'); dot.setAttribute('class', 'm-walker'); gEdges.appendChild(dot);
        var t0 = performance.now(), dur = stepMs * 0.85;
        (function tick(now) {
          if (token !== mapState.walk) { dot.remove(); return; }
          var f = Math.min(1, (now - t0) / dur), pt = path.getPointAtLength(len * (f < .5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2));
          dot.setAttribute('cx', pt.x); dot.setAttribute('cy', pt.y);
          if (f < 1) requestAnimationFrame(tick); else setTimeout(function () { dot.remove(); }, 120);
        })(t0);
      }
      (function next() {
        if (token !== mapState.walk) return;
        if (i >= seq.length) {
          svg.classList.remove('walking');
          if (btn && btn.isConnected) { btn.disabled = false; btn.lastChild.textContent = ' Walk it again'; }
          return;
        }
        var c = seq[i++], from = (c.prereqs || []).filter(function (p) { return set.has(p); });
        if (!from.length) { light(c.id); setTimeout(next, stepMs * 0.45); return; }
        from.forEach(function (p) { travel(p, c.id); });
        setTimeout(function () { light(c.id); next(); }, stepMs);
      })();
    }
    function select(id, keep) {
      if (keep) { mapState.walk++; svg.classList.remove('walking'); svg.querySelectorAll('.m-node.lit').forEach(function (n) { n.classList.remove('lit'); }); }
      if (keep) { mapState.sel = id; try { history.replaceState(null, '', id ? '#/map/' + id : '#/map'); } catch (e) { /* ignore */ } }
      draw(id); panel(id);
      var wb = $('#m-walk'); if (wb && keep) wb.addEventListener('click', function () { walk(id); });
    }
    svg.querySelectorAll('.m-node').forEach(function (n) {
      var id = n.getAttribute('data-id');
      n.addEventListener('mouseenter', function () { if (!svg.classList.contains('walking')) select(id, false); });
      n.addEventListener('click', function () { select(id, true); });
      n.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(id, true); } });
      n.addEventListener('focus', function () { select(id, false); });
    });
    svg.addEventListener('mouseleave', function () { if (!svg.classList.contains('walking')) select(mapState.sel, false); });
    $('#m-all').addEventListener('change', function () { mapState.all = this.checked; draw(mapState.sel); });
    var start = selId && byId[selId] ? selId : (mapState.sel && byId[mapState.sel] ? mapState.sel : null);
    select(start, true);
  }

  function renderAbout() {
    main.innerHTML = '<article class="prose"><nav class="crumbs"><a href="#/">Home</a> / About</nav><h1>About this site</h1>' +
      '<p class="lead">A free, open, visual path through the networking concepts that come up in classes, interviews and production incidents.</p>' +
      '<h2>How each page is built</h2><ul><li><b>Animated diagram</b>: one scenario, broken into steps you can replay.</li><li><b>What it is / How it works</b>: the mental model, in plain language.</li><li><b>Basic example</b>: something you can run on your own laptop today.</li><li><b>Intermediate example</b>: what it looks like on real servers, routers or in the cloud.</li><li><b>Pitfalls and Check yourself</b>: the mistakes people actually make.</li><li><b>Official references</b>: the primary source, not a blog.</li></ul>' +
      '<h2>Who writes the standards?</h2><ul><li><b>IETF RFCs</b>: the internet protocols (IP, TCP, DNS, HTTP, TLS, BGP…). Read them at <a href="https://www.rfc-editor.org/" target="_blank" rel="noopener">rfc-editor.org</a>.</li><li><b>IEEE 802</b>: LAN technologies (Ethernet 802.3, Wi-Fi 802.11, VLANs/bridging 802.1).</li><li><b>ISO / ITU-T</b>: the OSI reference model.</li><li><b>IANA</b>: the registries (port numbers, special address blocks, root zone).</li></ul>' +
      '<h2>Addresses used in examples</h2><p>Examples use the ranges reserved for documentation (192.0.2.0/24, 198.51.100.0/24, 203.0.113.0/24, 2001:db8::/32, ASNs 64496–64511) and private RFC 1918 ranges, so nothing points at a real system.</p>' +
      (AUDIO && Object.keys(AUDIO.lessons || {}).length ? '<h2>Narration</h2><p>' + esc(AUDIO.credit || 'Narration voice: Amelia by ElevenLabs') + '.' + (AUDIO.steps && Object.keys(AUDIO.steps).length ? ' Diagram steps are narrated in the same voice.' : ' Diagram steps use your browser’s built-in voice.') + '</p>' : '') +
      '<h2>Your progress</h2><p>Progress is kept only in this browser. ' + progressBar() + '</p><p><button class="btn" id="reset" type="button">Reset progress</button></p></article>';
    $('#reset').addEventListener('click', function () { done = new Set(); saveDone(); renderSide(); renderAbout(); });
  }

  // ---------- visitor analytics (GoatCounter) ----------
  var GC_SITE = 'https://networkingconcepts.goatcounter.com';
  function trackView(tries) {
    var gc = window.goatcounter;
    if (gc && typeof gc.count === 'function') {
      try { gc.count({ path: location.pathname + location.search + (location.hash || '#/') }); } catch (e) { /* ignore */ }
    } else if ((tries || 0) < 20) {
      setTimeout(function () { trackView((tries || 0) + 1); }, 500);   // script loads async; retry for ~10 s
    }
  }
  function showVisitCount() {
    var box = $('#visits'); if (!box) return;
    fetch(GC_SITE + '/counter/TOTAL.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (!d || !d.count || !$('#visits')) return;
      var b = $('#visits'); b.querySelector('b').textContent = String(d.count); b.hidden = false;
    }).catch(function () { /* blocked or offline: keep it hidden */ });
  }

  // ---------- router ----------
  function route() {
    var h = (location.hash || '#/').slice(1), parts = h.split('/').filter(Boolean);
    return { page: parts[0] || 'home', id: parts[1] };
  }
  function enhance() {
    main.querySelectorAll('pre').forEach(function (pre) {
      if (pre.querySelector('.copy')) return;
      var b = document.createElement('button'); b.type = 'button'; b.className = 'copy'; b.textContent = 'Copy';
      b.addEventListener('click', function () {
        var txt = pre.querySelector('code') ? pre.querySelector('code').innerText : pre.innerText;
        var ok = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 1200); };
        if (navigator.clipboard) navigator.clipboard.writeText(txt).then(ok, function () { b.textContent = 'Select & copy'; }); else b.textContent = 'Select & copy';
      });
      pre.appendChild(b);
    });
  }
  function render() {
    if (player) { player.destroy(); player = null; }
    if (N) N.cancel();
    stopAudio();
    var r = route(), title = 'Networking Concepts';
    if (r.page === 'c' && byId[r.id]) { renderConcept(byId[r.id]); title = byId[r.id].title + ' · ' + title; }
    else if (r.page === 't' && trackById[r.id]) { renderTrack(trackById[r.id]); title = trackById[r.id].title + ' · ' + title; }
    else if (r.page === 'map') { renderMap(r.id); title = 'Concept map · ' + title; }
    else if (r.page === 'about') { renderAbout(); title = 'About · ' + title; }
    else if (r.page === 'home') { renderHome(); showVisitCount(); }
    else main.innerHTML = '<article class="prose"><h1>Page not found</h1><p><a href="#/">Back to the start</a></p></article>';
    document.title = title;
    document.body.classList.remove('nav-open');
    document.body.classList.toggle('wide', r.page === 'map');
    document.querySelectorAll('.topnav a').forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#/' + (r.page === 'home' ? '' : r.page)); });
    enhance(); markActive(); trackView(0);
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }

  // ---------- chrome ----------
  side.innerHTML = '<div class="search"><input id="q" type="search" placeholder="Search concepts  ( / )" aria-label="Search concepts" autocomplete="off"></div><nav id="nav" aria-label="Concepts"></nav>';
  $('#q').addEventListener('input', renderSide);
  $('#q').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { var a = $('#nav a[data-id]'); if (a) { location.hash = a.getAttribute('href'); this.blur(); } }
    if (e.key === 'Escape') { this.value = ''; renderSide(); this.blur(); }
  });
  $('#menu').addEventListener('click', function () { document.body.classList.toggle('nav-open'); });
  $('#scrim').addEventListener('click', function () { document.body.classList.remove('nav-open'); });
  $('#theme').addEventListener('click', function () {
    var cur = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', cur); store.set('nc.theme', cur);
  });
  document.addEventListener('keydown', function (e) {
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'select' || tag === 'textarea' || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === '/') { e.preventDefault(); $('#q').focus(); return; }
    if (e.key === 'Escape') { N.cancel(); stopAudio(); return; }
    var r = route(); if (r.page !== 'c' || !byId[r.id]) return;
    var i = order.indexOf(byId[r.id]);
    if (e.key === 'ArrowRight' && order[i + 1]) location.hash = '#/c/' + order[i + 1].id;
    if (e.key === 'ArrowLeft' && order[i - 1]) location.hash = '#/c/' + order[i - 1].id;
  });
  $('#voice').addEventListener('click', function (e) {
    e.stopPropagation();
    var p = $('#vpanel'), open = p.hidden;
    if (open) renderVoicePanel();
    p.hidden = !open; this.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('click', function (e) {
    var p = $('#vpanel'); if (!p.hidden && !p.contains(e.target)) { p.hidden = true; $('#voice').setAttribute('aria-expanded', 'false'); }
  });
  N.onVoices(function () { if (!$('#vpanel').hidden) renderVoicePanel(); });
  voiceIcon();
  window.addEventListener('hashchange', render);
  renderSide();
  render();
})();
