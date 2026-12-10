/* Narrator: reads diagram steps and pages aloud with the browser's built-in speech (Web Speech API).
 * Voice preference: Indian English (en-IN) female > other en-IN > other English female > any English.
 * No network calls, no API keys. Available voices depend on the visitor's OS/browser.
 */
(function () {
  'use strict';
  var synth = window.speechSynthesis;
  var supported = !!(synth && window.SpeechSynthesisUtterance);
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } }
  };
  // Known female voice names: Windows (Heera, Neerja), macOS/iOS (Veena, Isha), generic "Female" labels.
  var FEMALE = /neerja|heera|veena|isha|kajal|aditi|raveena|swara|ananya|lekha|female|zira|samantha|karen|moira|tessa|sonia|libby|aria|jenny/i;
  var MALE = /\b(ravi|rishi|prabhat|hemant|madhur|kunal|male|david|mark|george|james|daniel|fred|alex|aaron|arthur|thomas|guy|ryan)\b/i;

  function lang(v) { return String(v.lang || '').replace('_', '-').toLowerCase(); }
  function isIndian(v) { return lang(v) === 'en-in'; }
  function isFemale(v) { return FEMALE.test(v.name) && !MALE.test(v.name); }
  function score(v) {
    var l = lang(v);
    if (l.indexOf('en') !== 0) return -1;
    var s = l === 'en-in' ? 100 : 10;
    if (isFemale(v)) s += 50;
    if (MALE.test(v.name)) s -= 45;
    if (/natural|neural|online|enhanced|premium/i.test(v.name)) s += 15;
    return s;
  }
  function tidy(t) {
    return String(t || '')
      .replace(/→/g, ' to ').replace(/←/g, ' from ').replace(/↔/g, ' and ')
      .replace(/×/g, ' times ').replace(/≈/g, ' about ').replace(/≠/g, ' is not ')
      .replace(/\be\.g\./gi, 'for example').replace(/\bi\.e\./gi, 'that is')
      .replace(/[✓✗✕★•]|\u{1F512}/gu, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function chunk(text) {
    var parts = text.match(/[^.!?]+[.!?]*\s*/g) || [text], out = [], cur = '';
    parts.forEach(function (p) { if ((cur + p).length > 200 && cur) { out.push(cur); cur = p; } else cur += p; });
    if (cur.trim()) out.push(cur);
    return out;
  }

  var listeners = [];
  if (supported && 'onvoiceschanged' in synth) synth.onvoiceschanged = function () { listeners.forEach(function (f) { f(); }); };

  var N = {
    supported: supported || typeof Audio !== 'undefined',
    speechSupported: supported,
    enabled: store.get('nc.voice.on', false),
    rate: store.get('nc.voice.rate', 0.95),
    voiceName: store.get('nc.voice.name', ''),
    _tok: 0,
    list: function () {
      if (!supported) return [];
      return synth.getVoices().filter(function (v) { return score(v) >= 0; }).sort(function (a, b) { return score(b) - score(a); });
    },
    current: function () {
      var vs = this.list(), name = this.voiceName;
      return vs.find(function (v) { return v.name === name; }) || vs[0] || null;
    },
    hasIndianFemale: function () { return this.list().some(function (v) { return isIndian(v) && isFemale(v); }); },
    hasIndian: function () { return this.list().some(isIndian); },
    describe: function (v) { return v.name + ' (' + v.lang + ')' + (isIndian(v) ? (isFemale(v) ? ' · Indian English, female' : ' · Indian English') : ''); },
    onVoices: function (f) { listeners.push(f); },
    setEnabled: function (on) { this.enabled = !!on; store.set('nc.voice.on', this.enabled); if (!on) this.cancel(); },
    setRate: function (r) { this.rate = r; store.set('nc.voice.rate', r); },
    setVoice: function (name) { this.voiceName = name; store.set('nc.voice.name', name); },
    speak: function (text) {
      var self = this;
      if (!supported) return Promise.resolve();
      var chunks = chunk(tidy(text));
      if (!chunks.length) return Promise.resolve();
      this.cancel();
      var tok = this._tok, v = this.current();
      return new Promise(function (resolve) {
        var i = 0;
        function next() {
          if (tok !== self._tok || i >= chunks.length) { resolve(); return; }
          var u = new SpeechSynthesisUtterance(chunks[i++].trim());
          try { if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-IN'; } catch (e) { u.lang = 'en-IN'; }
          u.rate = self.rate; u.pitch = 1.05;
          var done = false, guard, ms = Math.max(4000, u.text.length * 120 / self.rate);
          function fin() { if (done) return; done = true; clearTimeout(guard); next(); }
          // Some browsers occasionally never fire onend; don't let the diagram hang (but wait while paused).
          function arm() { guard = setTimeout(function () { if (self.paused) arm(); else fin(); }, ms); }
          u.onend = fin; u.onerror = fin;
          arm();
          try { synth.speak(u); } catch (e) { fin(); }
        }
        setTimeout(next, 60);
      });
    },
    // Play a pre-recorded narration file; resolves when it ends, fails or is cancelled.
    playFile: function (url) {
      var self = this;
      this.cancel();
      var tok = this._tok, a = new Audio(url);
      a.playbackRate = this.rate || 1;
      this._audio = a;
      return new Promise(function (resolve) {
        var done = false;
        function fin() { if (done) return; done = true; if (self._audio === a) self._audio = null; resolve(); }
        a.addEventListener('ended', fin); a.addEventListener('error', fin); a.addEventListener('abort', fin);
        self._fin = fin;
        a.play().catch(fin);
        if (tok !== self._tok) fin();
      });
    },
    paused: false,
    pause: function () { if (this._audio) this._audio.pause(); else if (supported) synth.pause(); this.paused = true; },
    resume: function () { if (this._audio) this._audio.play().catch(function () {}); else if (supported) synth.resume(); this.paused = false; },
    cancel: function () {
      this._tok++; this.paused = false;
      if (this._audio) { var a = this._audio; this._audio = null; a.pause(); a.removeAttribute('src'); try { a.load(); } catch (e) { /* ignore */ } if (this._fin) this._fin(); }
      if (supported) { synth.cancel(); synth.resume(); }
    }
  };
  window.Narrator = N;
})();
