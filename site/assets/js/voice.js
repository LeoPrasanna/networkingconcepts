/* Narrator: plays the pre-recorded Azure narration (site/audio, voice set by the generator).
 * One voice for the whole site, no browser text-to-speech. Narration is on by default; visitors can mute it
 * and change the playback speed, and both choices are remembered in this browser.
 */
(function () {
  'use strict';
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } }
  };
  var RATES = [0.75, 1, 1.25, 1.5, 2];
  var rateListeners = [];

  var N = {
    supported: typeof Audio !== 'undefined',
    enabled: store.get('nc.audio.on', true),
    rate: store.get('nc.audio.rate', 1),
    rates: RATES,
    paused: false,
    _tok: 0, _audio: null, _fin: null,

    setEnabled: function (on) { this.enabled = !!on; store.set('nc.audio.on', this.enabled); if (!on) this.cancel(); },
    setRate: function (r) {
      r = Number(r); if (RATES.indexOf(r) === -1) r = 1;
      this.rate = r; store.set('nc.audio.rate', r);
      if (this._audio) this._audio.playbackRate = r;          // applies immediately to whatever is playing
      rateListeners.forEach(function (f) { f(r); });
    },
    onRate: function (f) { rateListeners.push(f); },

    // Play one recorded file; resolves when it ends, fails, is blocked by the browser, or is cancelled.
    playFile: function (url) {
      var self = this;
      this.cancel();
      if (!this.supported) return Promise.resolve();
      var tok = this._tok, a = new Audio(url);
      a.playbackRate = this.rate;
      this._audio = a;
      return new Promise(function (resolve) {
        var done = false;
        function fin() { if (done) return; done = true; if (self._audio === a) self._audio = null; resolve(); }
        self._fin = fin;
        a.addEventListener('ended', fin); a.addEventListener('error', fin); a.addEventListener('abort', fin);
        var p = a.play();
        if (p && p.catch) p.catch(fin);                         // autoplay blocked before the first click: carry on silently
        if (tok !== self._tok) fin();
      });
    },
    pause: function () { if (this._audio) { this._audio.pause(); this.paused = true; } },
    resume: function () { if (this._audio) { var p = this._audio.play(); if (p && p.catch) p.catch(function () {}); } this.paused = false; },
    cancel: function () {
      this._tok++; this.paused = false;
      var a = this._audio; this._audio = null;
      if (a) { a.pause(); a.removeAttribute('src'); try { a.load(); } catch (e) { /* ignore */ } }
      if (this._fin) { var f = this._fin; this._fin = null; f(); }
    }
  };
  window.Narrator = N;
})();
