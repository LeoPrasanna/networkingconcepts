/* Networking Concepts — animated scene player.
 * A scene is pure data (see docs/CONTEXT.md):
 *   { h, intro, nodes:[{id,x,y,label,sub,icon,kind:'bar',w}],
 *     links:[[a,b,{label,dashed}]], zones:[{x,y,w,h,label,c}],
 *     steps:[{caption, packets:[{path:[ids],label,c,drop}], set:{id:sub}, hl:[ids], down:[[a,b]], up:[[a,b]]}] }
 * Canvas is 800 wide; h defaults to 360.
 */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  // 24x24 stroke icons
  var ICONS = {
    pc: 'M3 4h18v11H3z M8 20h8 M12 15v5',
    laptop: 'M5 5h14v10H5z M2 19h20 M5 15l-3 4 M19 15l3 4',
    phone: 'M8 2h8v20H8z M11 18h2',
    server: 'M4 3h16v7H4z M4 14h16v7H4z M7 6.5h3 M7 17.5h3',
    switch: 'M2 8h20v8H2z M5 12h2 M9 12h2 M13 12h2 M17 12h2',
    router: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0 M7 10h10l-3-3 M17 14H7l3 3',
    globe: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0 M3 12h18 M12 3c3.5 3 3.5 15 0 18 M12 3c-3.5 3-3.5 15 0 18',
    cloud: 'M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 1.5A3.5 3.5 0 0 0 7 18z',
    shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z M9 12l2 2 4-4',
    lb: 'M12 3v6 M12 9L5 15 M12 9l7 6 M12 9v6 M3 15h4v5H3z M10 15h4v5h-4z M17 15h4v5h-4z',
    dns: 'M5 3h14v18H5z M8 8h8 M8 12h8 M8 16h5',
    ap: 'M2 9a15 15 0 0 1 20 0 M5 12.5a10 10 0 0 1 14 0 M8.5 16a5 5 0 0 1 7 0 M12 19.5v.5',
    lock: 'M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4 M12 15v2',
    printer: 'M6 9V3h12v6 M4 9h16v8H4z M7 14h10v7H7z',
    user: 'M12 12a4 4 0 1 0 0-8a4 4 0 0 0 0 8z M4 21a8 8 0 0 1 16 0',
    proxy: 'M3 12h12 M11 7l5 5-5 5 M19 4v16',
    cert: 'M4 4h16v12H4z M8 8h8 M8 11h5 M15 16l-1 5 3-2 3 2-1-5'
  };

  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function key(a, b) { return a < b ? a + '|' + b : b + '|' + a; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  class ScenePlayer {
    constructor(host, scene, opts) {
      opts = opts || {};
      this.host = host; this.s = scene; this.steps = scene.steps || [];
      this.i = 0; this.gen = 0; this.playing = false;
      this.nodes = {}; this.links = {};
      this.narr = opts.narrator || null;
      this.speed = opts.speed || 1; this.rates = opts.rates;
      this._build();
      var hint = this.host.querySelector('.sp-audio-hint');
      if (hint && opts.audioHint && this.narr && this.narr.enabled) hint.hidden = false;
      this._applyState(-1);
      this._caption(-1);
      this._btn();
      if (opts.autoplay && !REDUCED) { var self = this; this._autoT = setTimeout(function () { self.play(); }, 600); }
    }

    _build() {
      var s = this.s, H = s.h || 360, self = this;
      this.host.classList.add('sp');
      this.host.innerHTML =
        (s.intro ? '<p class="sp-intro"><b>What you’re looking at:</b> ' + esc(s.intro) + '</p>' : '') +
        '<div class="sp-stage"></div>' +
        '<div class="sp-bar"><div class="sp-ctrls">' +
        '<button type="button" data-a="restart" title="Restart" aria-label="Restart">&#8634;</button>' +
        '<button type="button" data-a="prev" title="Previous step" aria-label="Previous step">&#9198;</button>' +
        '<button type="button" data-a="play" class="sp-play"></button>' +
        '<button type="button" data-a="next" title="Next step" aria-label="Next step">&#9197;</button>' +
        '<label class="sp-speed">Speed <select data-a="speed" class="speed-sel">' + (this.rates || [0.75, 1, 1.25, 1.5, 2]).map(function (r) { return '<option value="' + r + '"' + (r === self.speed ? ' selected' : '') + '>' + r + '&times;</option>'; }).join('') + '</select></label>' +
        '<span class="sp-audio-hint" hidden>🔊 Narrated: press <b>Play</b> to hear each step</span>' +
        '</div><div class="sp-count"></div></div>' +
        '<p class="sp-caption" aria-live="polite"></p>' +
        '<details class="sp-all"><summary>All steps</summary><ol class="sp-steps"></ol></details>';
      var stage = this.host.querySelector('.sp-stage');
      var svg = el('svg', { viewBox: '0 0 800 ' + H, role: 'img', 'aria-label': s.title || 'Animated network diagram' }, stage);
      var gz = el('g', {}, svg), gl = el('g', {}, svg), gn = el('g', {}, svg);
      this.gp = el('g', { 'class': 'sp-packets' }, svg);
      this.gb = el('g', { 'class': 'sp-bubbles' }, svg);
      this.H = H;

      (s.zones || []).forEach(function (z) {
        el('rect', { x: z.x, y: z.y, width: z.w, height: z.h, rx: 14, 'class': 'sp-zone z-' + (z.c || 'blue') }, gz);
        var t = el('text', { x: z.x + 12, y: z.y + 18, 'class': 'sp-zone-label z-' + (z.c || 'blue') }, gz);
        t.textContent = z.label;
      });
      s.nodes.forEach(function (n) { self.nodes[n.id] = { def: n }; });
      (s.links || []).forEach(function (l) {
        var a = self.nodes[l[0]].def, b = self.nodes[l[1]].def, o = l[2] || {};
        var line = el('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, 'class': 'sp-link' + (o.dashed ? ' dashed' : '') }, gl);
        if (o.label) {
          var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
          var g = el('g', { 'class': 'sp-link-label', transform: 'translate(' + mx + ',' + my + ')' }, gl);
          var w = o.label.length * 6.1 + 14;
          el('rect', { x: -w / 2, y: -10, width: w, height: 20, rx: 6 }, g);
          var t = el('text', { y: 4, 'text-anchor': 'middle' }, g); t.textContent = o.label;
        }
        self.links[key(l[0], l[1])] = { line: line };
      });
      s.nodes.forEach(function (n) {
        var g = el('g', { 'class': 'sp-node' + (n.kind === 'bar' ? ' bar' : ''), transform: 'translate(' + n.x + ',' + n.y + ')' }, gn);
        var sub, t;
        if (n.kind === 'bar') {
          var w = n.w || 200;
          el('rect', { x: -w / 2, y: -17, width: w, height: 34, rx: 9 }, g);
          t = el('text', { x: -w / 2 + 12, y: 5, 'class': 'sp-label' }, g); t.textContent = n.label;
          sub = el('text', { x: w / 2 - 12, y: 5, 'text-anchor': 'end', 'class': 'sp-sub' }, g);
        } else {
          el('rect', { x: -28, y: -26, width: 56, height: 52, rx: 13 }, g);
          var ig = el('g', { 'class': 'sp-icon', transform: 'translate(-14,-14) scale(1.1667)' }, g);
          el('path', { d: ICONS[n.icon || 'pc'] || ICONS.pc }, ig);
          t = el('text', { y: 44, 'text-anchor': 'middle', 'class': 'sp-label' }, g); t.textContent = n.label;
          sub = el('text', { y: 60, 'text-anchor': 'middle', 'class': 'sp-sub' }, g);
        }
        self.nodes[n.id].g = g; self.nodes[n.id].sub = sub;
      });

      var ol = this.host.querySelector('.sp-steps');
      ol.innerHTML = this.steps.map(function (st, k) {
        return '<li><button type="button" data-a="goto" data-k="' + k + '" title="' + esc(st.caption) + '">' + esc(st.t || st.caption) + '</button></li>';
      }).join('');

      this.host.addEventListener('click', function (e) {
        var b = e.target.closest('[data-a]'); if (!b || b.tagName === 'SELECT') return;
        var a = b.getAttribute('data-a');
        if (a === 'play') { self.playing ? self.pause() : self.play(); }
        else if (a === 'restart') self.restart();
        else if (a === 'prev') self.prev();
        else if (a === 'next') self.next();
        else if (a === 'goto') self.goto(+b.getAttribute('data-k'));
      });
      this.host.querySelector('select').addEventListener('change', function (e) {
        self.speed = +e.target.value;
        if (self.narr && self.narr.setRate) self.narr.setRate(self.speed);   // narration follows the same speed
      });
    }

    _applyState(upto) {
      var id, k;
      for (id in this.nodes) { var n = this.nodes[id]; n.sub.textContent = n.def.sub || ''; n.g.classList.remove('hl'); }
      for (k in this.links) this.links[k].line.classList.remove('down');
      for (var j = 0; j <= upto; j++) {
        var st = this.steps[j]; if (!st) continue;
        if (st.set) for (id in st.set) if (this.nodes[id]) this.nodes[id].sub.textContent = st.set[id];
        var L = this.links;
        (st.down || []).forEach(function (p) { var x = L[key(p[0], p[1])]; if (x) x.line.classList.add('down'); });
        (st.up || []).forEach(function (p) { var x = L[key(p[0], p[1])]; if (x) x.line.classList.remove('down'); });
      }
    }
    _hl(k) {
      var st = this.steps[k], self = this; if (!st) return;
      (st.hl || []).forEach(function (id) { if (self.nodes[id]) self.nodes[id].g.classList.add('hl'); });
    }
    _caption(k) {
      var cap = this.host.querySelector('.sp-caption');
      if (k < 0) cap.innerHTML = '<span class="sp-text">Press <b>Play</b> to watch the whole story, or use <b>⏭</b> to go one step at a time and read each explanation.</span>';
      else cap.innerHTML = '<span class="sp-step">Step ' + (k + 1) + ' of ' + this.steps.length + '</span>' + (this.steps[k].t ? '<b class="sp-title">' + esc(this.steps[k].t) + '</b>' : '') + '<span class="sp-text">' + esc(this.steps[k].caption) + '</span>';
      this.host.querySelector('.sp-count').textContent = Math.max(0, k + 1) + ' / ' + this.steps.length;
      this.host.querySelectorAll('.sp-steps li').forEach(function (li, j) {
        li.classList.toggle('active', j === k); li.classList.toggle('done', j < k);
      });
    }
    _btn() {
      var b = this.host.querySelector('.sp-play');
      if (this.playing) { b.innerHTML = '&#10074;&#10074; Pause'; b.setAttribute('aria-label', 'Pause'); }
      else if (this.i >= this.steps.length) { b.innerHTML = '&#8635; Replay'; b.setAttribute('aria-label', 'Replay'); }
      else { b.innerHTML = '&#9654; Play'; b.setAttribute('aria-label', 'Play'); }
    }

    _bubble(st) {
      while (this.gb.firstChild) this.gb.removeChild(this.gb.firstChild);
      if (!st || !st.say || !this.nodes[st.say.at]) return;
      var n = this.nodes[st.say.at].def, text = st.say.text, w = Math.min(330, text.length * 6.9 + 24);
      var g, tail, x, y;
      if (n.kind === 'bar' && n.y <= 95) {   // top bar: put the bubble beside it, toward the middle
        var bw = (n.w || 200) / 2, right = n.x < 400;
        x = right ? n.x + bw + 14 + w / 2 : n.x - bw - 14 - w / 2; y = n.y;
        tail = right ? 'M' + (-w / 2 + 1) + ',-6 L' + (-w / 2 - 10) + ',0 L' + (-w / 2 + 1) + ',6' : 'M' + (w / 2 - 1) + ',-6 L' + (w / 2 + 10) + ',0 L' + (w / 2 - 1) + ',6';
      } else {
        var bar = n.kind === 'bar', up = n.y > 95;
        y = bar ? (up ? n.y - 44 : n.y + 44) : (up ? n.y - 62 : n.y + 82);
        x = Math.max(w / 2 + 6, Math.min(800 - w / 2 - 6, n.x));
        var tx = n.x - x;
        tail = up ? 'M' + (tx - 7) + ',13 L' + tx + ',24 L' + (tx + 7) + ',13' : 'M' + (tx - 7) + ',-13 L' + tx + ',-24 L' + (tx + 7) + ',-13';
      }
      g = el('g', { 'class': 'sp-bubble', transform: 'translate(' + x + ',' + y + ')' }, this.gb);
      el('path', { d: tail }, g);
      el('rect', { x: -w / 2, y: -14, width: w, height: 28, rx: 10 }, g);
      var t = el('text', { y: 5, 'text-anchor': 'middle' }, g); t.textContent = text;
    }
    async _playStep(k, gen) {
      var st = this.steps[k], self = this; if (!st) return;
      this.i = k + 1;
      this._bubble(st);
      this._applyState(k - 1);
      this._caption(k);
      this._hl(k);
      var talk = this.narr && this.narr.enabled && this.narr.supported ? this.narr.speak(st.caption) : null;
      var ps = (st.packets || []).map(function (p) { return self._packet(p, gen); });
      if (talk) ps.push(talk);
      if (!(st.packets || []).length) ps.push(wait(talk ? 400 : (REDUCED ? 300 : 900 / this.speed)));
      await Promise.all(ps);
      if (gen !== this.gen) return;
      this._applyState(k);
      this._hl(k);
      this._btn();
    }

    _packet(p, gen) {
      var self = this;
      return new Promise(function (resolve) {
        var pts = p.path.map(function (id) { return self.nodes[id].def; });
        var g = el('g', { 'class': 'sp-pkt c-' + (p.c || 'blue') }, self.gp);
        var label = p.label || '';
        var w = Math.max(28, label.length * 6.3 + 18);
        el('rect', { x: -w / 2, y: -11, width: w, height: 22, rx: 7 }, g);
        var t = el('text', { y: 4, 'text-anchor': 'middle' }, g); t.textContent = label;
        var segs = [], total = 0;
        for (var i = 1; i < pts.length; i++) {
          var d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); segs.push(d); total += d;
        }
        var dur = REDUCED ? 1 : Math.max(650, total * 2.6) / self.speed;
        function pos(f) {
          if (!segs.length) return pts[0];
          var dist = f * total;
          for (var i = 0; i < segs.length; i++) {
            if (dist <= segs[i] || i === segs.length - 1) {
              var r = segs[i] ? Math.min(1, dist / segs[i]) : 1;
              return { x: pts[i].x + (pts[i + 1].x - pts[i].x) * r, y: pts[i].y + (pts[i + 1].y - pts[i].y) * r };
            }
            dist -= segs[i];
          }
        }
        function place(f) { var q = pos(f); g.setAttribute('transform', 'translate(' + q.x + ',' + q.y + ')'); }
        function finish() {
          var hold = REDUCED ? 250 : 400 / self.speed;
          if (p.drop) {
            g.classList.add('dropped');
            var x = el('text', { 'class': 'sp-x', y: -16, 'text-anchor': 'middle' }, g); x.textContent = '✕ dropped';
            hold = REDUCED ? 500 : 1100 / self.speed;
          }
          setTimeout(function () { g.classList.add('out'); }, hold * 0.6);
          setTimeout(function () { g.remove(); resolve(); }, hold + 250);
        }
        var t0 = performance.now();
        function tick(now) {
          if (gen !== self.gen) { g.remove(); resolve(); return; }
          var f = Math.min(1, (now - t0) / dur);
          place(ease(f));
          if (f < 1) requestAnimationFrame(tick); else finish();
        }
        place(0);
        requestAnimationFrame(tick);
      });
    }

    async play() {
      clearTimeout(this._autoT);
      if (this.playing) return;
      if (this.i >= this.steps.length) { this.i = 0; this._applyState(-1); }
      this.playing = true; this._btn();
      var gen = this.gen;
      while (this.playing && gen === this.gen && this.i < this.steps.length) {
        await this._playStep(this.i, gen);
        if (gen !== this.gen) return;
        if (this.playing && this.i < this.steps.length) await wait(this.narr && this.narr.enabled ? 450 / this.speed : this._readMs(this.i - 1));
      }
      if (gen === this.gen) { this.playing = false; this._btn(); }
    }
    stop() {
      clearTimeout(this._autoT);
      if (this.narr && this.playing) this.narr.cancel();
      this.gen++; this.playing = false;
      while (this.gp.firstChild) this.gp.removeChild(this.gp.firstChild);
      if (this.gb) while (this.gb.firstChild) this.gb.removeChild(this.gb.firstChild);
      this._btn();
    }
    pause() { var k = this.i - 1; this.stop(); this._applyState(k); this._hl(k); this._btn(); }
    restart() { this.stop(); this.i = 0; this._applyState(-1); this._caption(-1); this.play(); }
    _readMs(k) {   // time to read a caption when nobody is narrating it
      var st = this.steps[k] || {}, len = ((st.t || '') + ' ' + (st.caption || '')).length;
      return Math.max(1600, Math.min(9000, len * 38)) / this.speed;
    }
    next() { var k = this.i; this.stop(); if (k < this.steps.length) this._playStep(k, this.gen); }
    prev() { var k = Math.max(0, this.i - 2); this.stop(); this._playStep(k, this.gen); }
    goto(k) { this.stop(); this._playStep(k, this.gen); }
    destroy() { this.stop(); }
  }

  window.ScenePlayer = ScenePlayer;
})();
