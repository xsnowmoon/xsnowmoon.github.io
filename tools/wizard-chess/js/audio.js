(function (global) {
  'use strict';

  var SOUND_NAMES = ['click', 'select', 'move', 'capture', 'clang', 'smash',
                     'check', 'castle', 'promote', 'win', 'lose', 'roar',
                     'stone', 'magic'];

  function createAudioManager() {
    var ctx = null;
    var master = null;
    var volume = 0.7;

    function ensureContext() {
      try {
        if (!ctx) {
          var AC = global.AudioContext || global.webkitAudioContext;
          if (!AC) return null;
          ctx = new AC();
          master = ctx.createGain();
          master.gain.value = volume;
          var comp = ctx.createDynamicsCompressor();
          master.connect(comp);
          comp.connect(ctx.destination);
        }
        return ctx;
      } catch (e) {
        return null;
      }
    }

    function resume() {
      try {
        var c = ensureContext();
        if (c && c.state === 'suspended' && c.resume) {
          var p = c.resume();
          if (p && p.catch) p.catch(function () {});
        }
      } catch (e) {}
    }

    function setVolume(v) {
      try {
        volume = Math.max(0, Math.min(1, Number(v) || 0));
        if (master && ctx) {
          master.gain.setTargetAtTime(volume, ctx.currentTime, 0.02);
        }
      } catch (e) {}
    }

    function tone(o) {
      var c = ctx;
      var t0 = c.currentTime + (o.at || 0);
      var dur = o.dur || 0.2;
      var osc = c.createOscillator();
      var gain = c.createGain();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(o.f0 || 440, t0);
      if (o.f1) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1), t0 + dur);
      }
      if (o.detune) osc.detune.setValueAtTime(o.detune, t0);
      var peak = o.gain || 0.2;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(peak, t0 + Math.min(0.02, dur * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    }

    function noise(o) {
      var c = ctx;
      var t0 = c.currentTime + (o.at || 0);
      var dur = o.dur || 0.2;
      var len = Math.max(1, Math.floor(c.sampleRate * dur));
      var buffer = c.createBuffer(1, len, c.sampleRate);
      var data = buffer.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      var src = c.createBufferSource();
      src.buffer = buffer;
      var filter = c.createBiquadFilter();
      filter.type = o.filter || 'lowpass';
      filter.frequency.setValueAtTime(o.f0 || 1000, t0);
      if (o.f1) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(30, o.f1), t0 + dur);
      }
      filter.Q.value = o.q || 0.8;
      var gain = c.createGain();
      var peak = o.gain || 0.15;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(peak, t0 + Math.min(0.03, dur * 0.3));
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start(t0);
      src.stop(t0 + dur + 0.05);
    }

    function arp(notes, step, type, gain, dur) {
      notes.forEach(function (f, i) {
        tone({ type: type || 'triangle', f0: f, at: i * step,
               dur: dur || 0.25, gain: gain || 0.2 });
        tone({ type: 'sine', f0: f * 2, at: i * step,
               dur: (dur || 0.25) * 0.7, gain: (gain || 0.2) * 0.3 });
      });
    }

    function bell(freq, at, gain) {
      [1, 2.02, 2.74, 3.76].forEach(function (ratio, i) {
        tone({ type: 'sine', f0: freq * ratio, at: at,
               dur: 1.1 - i * 0.18, gain: gain / (i + 1) });
      });
    }

    function roarBurst(at, base, gain) {
      tone({ type: 'sawtooth', f0: base, f1: base * 0.42, at: at, dur: 0.55, gain: gain });
      tone({ type: 'sawtooth', f0: base * 1.06, f1: base * 0.45, at: at, dur: 0.55, gain: gain * 0.7 });
      tone({ type: 'square', f0: base * 0.5, f1: base * 0.25, at: at, dur: 0.55, gain: gain * 0.55 });
      noise({ at: at, dur: 0.5, gain: gain * 0.45, filter: 'lowpass', f0: 1500, f1: 350 });
    }

    var RECIPES = {
      click: function () {
        tone({ type: 'square', f0: 1150, f1: 820, dur: 0.05, gain: 0.09 });
        noise({ dur: 0.04, gain: 0.05, filter: 'highpass', f0: 2600 });
      },
      select: function () {
        tone({ type: 'sine', f0: 784, dur: 0.12, gain: 0.18 });
        tone({ type: 'sine', f0: 1175, at: 0.07, dur: 0.18, gain: 0.18 });
        noise({ dur: 0.16, gain: 0.04, filter: 'bandpass', f0: 2400, f1: 4200, q: 3 });
      },
      move: function () {
        noise({ dur: 0.5, gain: 0.16, filter: 'lowpass', f0: 420, f1: 150 });
        noise({ dur: 0.5, gain: 0.07, filter: 'bandpass', f0: 900, f1: 420, q: 2.2 });
        tone({ type: 'sine', f0: 92, f1: 58, dur: 0.5, gain: 0.2 });
        [0.08, 0.2, 0.32].forEach(function (at) {
          noise({ at: at, dur: 0.05, gain: 0.06, filter: 'bandpass', f0: 1600, f1: 800, q: 3 });
        });
        tone({ type: 'sine', f0: 150, f1: 64, at: 0.46, dur: 0.24, gain: 0.3 });
        noise({ at: 0.46, dur: 0.16, gain: 0.14, filter: 'lowpass', f0: 1100, f1: 280 });
      },
      capture: function () {
        noise({ dur: 0.2, gain: 0.2, filter: 'bandpass', f0: 4200, f1: 700, q: 1.8 });
        tone({ type: 'sawtooth', f0: 1750, f1: 380, dur: 0.18, gain: 0.08 });
        tone({ type: 'triangle', f0: 1320, at: 0.16, dur: 0.34, gain: 0.12 });
        tone({ type: 'square', f0: 1980, at: 0.16, dur: 0.22, gain: 0.04 });
        tone({ type: 'sine', f0: 190, f1: 52, at: 0.16, dur: 0.34, gain: 0.36 });
        noise({ at: 0.16, dur: 0.24, gain: 0.2, filter: 'lowpass', f0: 2800, f1: 320 });
      },
      clang: function () {
        [1244, 1866, 2489, 3111].forEach(function (f, i) {
          tone({ type: 'triangle', f0: f, dur: 0.55 - i * 0.09, gain: 0.13 / (i * 0.6 + 1) });
        });
        noise({ dur: 0.1, gain: 0.16, filter: 'highpass', f0: 3200 });
        tone({ type: 'sine', f0: 220, f1: 90, dur: 0.3, gain: 0.22 });
      },
      smash: function () {
        tone({ type: 'sine', f0: 210, f1: 36, dur: 0.65, gain: 0.55 });
        noise({ dur: 0.45, gain: 0.34, filter: 'lowpass', f0: 3600, f1: 180 });
        noise({ dur: 0.7, gain: 0.13, filter: 'highpass', f0: 1800, f1: 500 });
        [0.05, 0.13, 0.22, 0.34, 0.48].forEach(function (at, i) {
          noise({ at: at, dur: 0.07, gain: 0.16 - i * 0.022,
                  filter: 'bandpass', f0: 1500 + (i % 3) * 700, f1: 600, q: 2.5 });
          tone({ type: 'square', f0: 640 - i * 70, f1: 240, at: at, dur: 0.08, gain: 0.05 });
        });
        tone({ type: 'sawtooth', f0: 480, f1: 70, dur: 0.6, gain: 0.07 });
      },
      check: function () {
        bell(659, 0, 0.24);
        bell(659, 0.34, 0.2);
        tone({ type: 'square', f0: 988, dur: 0.12, gain: 0.07 });
        tone({ type: 'square', f0: 988, at: 0.34, dur: 0.12, gain: 0.06 });
      },
      castle: function () {
        noise({ dur: 0.85, gain: 0.2, filter: 'lowpass', f0: 340, f1: 120 });
        tone({ type: 'sine', f0: 74, f1: 48, dur: 0.85, gain: 0.3 });
        [0.1, 0.3, 0.5].forEach(function (at) {
          tone({ type: 'sine', f0: 135, f1: 60, at: at, dur: 0.14, gain: 0.24 });
          noise({ at: at, dur: 0.1, gain: 0.1, filter: 'lowpass', f0: 900, f1: 300 });
        });
        tone({ type: 'sine', f0: 170, f1: 55, at: 0.82, dur: 0.4, gain: 0.44 });
        noise({ at: 0.82, dur: 0.3, gain: 0.22, filter: 'lowpass', f0: 1600, f1: 240 });
        bell(523, 0.95, 0.12);
      },
      promote: function () {
        arp([659, 880, 1108, 1318, 1760], 0.09, 'sine', 0.16, 0.4);
        noise({ dur: 0.8, gain: 0.05, filter: 'highpass', f0: 4200, f1: 8000 });
        tone({ type: 'triangle', f0: 330, f1: 990, dur: 0.7, gain: 0.08 });
        bell(1046, 0.45, 0.14);
      },
      win: function () {
        arp([523, 659, 784, 1046], 0.14, 'triangle', 0.22, 0.5);
        arp([784, 1046, 1318], 0.16, 'square', 0.06, 0.5);
        tone({ type: 'sine', f0: 262, dur: 1.2, gain: 0.12 });
        bell(784, 0.56, 0.16);
        roarBurst(0.7, 196, 0.2);
        roarBurst(1.15, 233, 0.17);
      },
      lose: function () {
        arp([440, 392, 330, 262], 0.2, 'triangle', 0.18, 0.5);
        bell(262, 0.65, 0.16);
        tone({ type: 'sine', f0: 131, f1: 82, at: 0.6, dur: 0.9, gain: 0.16 });
        noise({ at: 0.6, dur: 0.7, gain: 0.05, filter: 'lowpass', f0: 700, f1: 200 });
      },
      roar: function () {
        roarBurst(0, 208, 0.22);
      },
      stone: function () {
        noise({ dur: 0.6, gain: 0.15, filter: 'bandpass', f0: 650, f1: 320, q: 1.6 });
        noise({ dur: 0.6, gain: 0.06, filter: 'lowpass', f0: 500, f1: 180 });
        tone({ type: 'sawtooth', f0: 68, f1: 52, dur: 0.6, gain: 0.09 });
        [0.12, 0.28, 0.44].forEach(function (at) {
          noise({ at: at, dur: 0.05, gain: 0.07, filter: 'bandpass', f0: 1900, f1: 900, q: 3 });
        });
      },
      magic: function () {
        tone({ type: 'sawtooth', f0: 110, f1: 440, dur: 0.9, gain: 0.07 });
        tone({ type: 'sawtooth', f0: 116, f1: 466, dur: 0.9, gain: 0.05 });
        tone({ type: 'sine', f0: 220, f1: 880, dur: 0.9, gain: 0.1 });
        noise({ dur: 0.9, gain: 0.06, filter: 'bandpass', f0: 600, f1: 3200, q: 2.4 });
        arp([880, 1108, 1318], 0.12, 'sine', 0.08, 0.35);
      }
    };

    function play(name) {
      try {
        if (volume <= 0) return;
        var recipe = RECIPES[name] || RECIPES.click;
        var c = ensureContext();
        if (!c || !master) return;
        resume();
        recipe();
      } catch (e) {}
    }

    return {
      play: play,
      setVolume: setVolume,
      resume: resume,
      getVolume: function () { return volume; }
    };
  }

  global.WizardChessAudio = {
    createAudioManager: createAudioManager,
    SOUND_NAMES: SOUND_NAMES.slice()
  };
})(typeof window !== 'undefined' ? window : this);
