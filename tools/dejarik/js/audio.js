/*
 * DejarikAudio - 『デジャリック ホロチェス』 効果音
 *
 * Web Audio API による合成音のみ（外部ファイルなし）。
 * クラシックスクリプト。AudioContext は初回 play / resume 時に生成する
 * （自動再生制限対応）。play は未初期化・失敗時でも例外を投げない。
 *
 * API:
 *   var audio = DejarikAudio.createAudioManager();
 *   audio.setVolume(0..1);          // デフォルト 0.7
 *   audio.play('select');           // 下記 SOUND_NAMES
 *   audio.resume();                 // ユーザー操作時に呼ぶと確実
 */
(function (global) {
  'use strict';

  var SOUND_NAMES = ['select', 'move', 'attack', 'dice', 'hit', 'push',
                     'prone', 'death', 'stand', 'turn', 'win', 'lose',
                     'click', 'spawn',
                     // battle special-move sounds (Ver.20261212.1.01)
                     'roar', 'counter', 'grab', 'lift', 'throw', 'slam',
                     'slash', 'slap', 'bite', 'kick', 'horn', 'charge',
                     'victoryRoar', 'frustrated', 'run', 'stomp', 'weaponSlam',
                     'tailSlam', 'armSlam', 'snore', 'yawn', 'scuffle', 'trip'];

  function createAudioManager() {
    var ctx = null;
    var master = null;
    var volume = 0.7;
    var noiseBuffer = null;

    function ensureContext() {
      if (ctx) return ctx;
      try {
        var AC = global.AudioContext || global.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
        var comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -18;
        comp.ratio.value = 6;
        comp.connect(ctx.destination);
        master = ctx.createGain();
        master.gain.value = volume;
        // faint hologram echo: short feedback delay mixed under the dry signal
        var delay = ctx.createDelay(0.5);
        delay.delayTime.value = 0.09;
        var feedback = ctx.createGain();
        feedback.gain.value = 0.22;
        var wet = ctx.createGain();
        wet.gain.value = 0.16;
        master.connect(comp);
        master.connect(delay);
        delay.connect(feedback);
        feedback.connect(delay);
        delay.connect(wet);
        wet.connect(comp);
        // shared white-noise buffer (1s)
        var len = ctx.sampleRate;
        noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
        var data = noiseBuffer.getChannelData(0);
        for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      } catch (e) {
        ctx = null;
        master = null;
      }
      return ctx;
    }

    function resume() {
      try {
        var c = ensureContext();
        if (c && c.state === 'suspended' && c.resume) {
          var p = c.resume();
          if (p && p.catch) p.catch(function () {});
        }
      } catch (e) { /* never throw */ }
    }

    function setVolume(v) {
      var n = Number(v);
      if (!isFinite(n)) return;
      volume = Math.max(0, Math.min(1, n));
      if (master && ctx) {
        try {
          master.gain.setTargetAtTime(volume, ctx.currentTime, 0.02);
        } catch (e) {
          master.gain.value = volume;
        }
      }
    }

    /* ---- primitives ------------------------------------------------ */
    // tone: {type, f0, f1, at (offset s), dur, gain, curve:'exp'|'lin'}
    function tone(o) {
      var t0 = ctx.currentTime + (o.at || 0);
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(Math.max(20, o.f0), t0);
      if (o.f1 && o.f1 !== o.f0) {
        if (o.curve === 'lin') {
          osc.frequency.linearRampToValueAtTime(Math.max(20, o.f1), t0 + o.dur);
        } else {
          osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1), t0 + o.dur);
        }
      }
      var peak = o.gain == null ? 0.25 : o.gain;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
      osc.connect(g);
      g.connect(master);
      osc.start(t0);
      osc.stop(t0 + o.dur + 0.05);
    }

    // noise: {at, dur, gain, filter:'lowpass'|'highpass'|'bandpass',
    //         f0, f1, q}
    function noise(o) {
      var t0 = ctx.currentTime + (o.at || 0);
      var src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      src.loop = true;
      var filter = ctx.createBiquadFilter();
      filter.type = o.filter || 'bandpass';
      filter.frequency.setValueAtTime(o.f0 || 1200, t0);
      if (o.f1 && o.f1 !== o.f0) {
        filter.frequency.exponentialRampToValueAtTime(
          Math.max(40, o.f1), t0 + o.dur);
      }
      filter.Q.value = o.q == null ? 0.9 : o.q;
      var g = ctx.createGain();
      var peak = o.gain == null ? 0.2 : o.gain;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(master);
      src.start(t0, Math.random() * 0.5);
      src.stop(t0 + o.dur + 0.05);
    }

    function arp(notes, step, type, gain, dur) {
      notes.forEach(function (f, i) {
        tone({ type: type || 'triangle', f0: f, at: i * step,
               dur: dur || 0.22, gain: gain || 0.22 });
        tone({ type: 'sine', f0: f * 2, at: i * step,
               dur: (dur || 0.22) * 0.7, gain: (gain || 0.22) * 0.35 });
      });
    }

    /* ---- recipes --------------------------------------------------- */
    var RECIPES = {
      click: function () {
        tone({ type: 'square', f0: 1250, f1: 900, dur: 0.05, gain: 0.10 });
      },
      select: function () {
        tone({ type: 'sine', f0: 880, dur: 0.09, gain: 0.20 });
        tone({ type: 'sine', f0: 1318, at: 0.07, dur: 0.14, gain: 0.20 });
        tone({ type: 'sine', f0: 2637, at: 0.07, dur: 0.10, gain: 0.06 });
      },
      move: function () {
        // hologram glide: rising sweep + filtered whoosh
        tone({ type: 'triangle', f0: 320, f1: 760, dur: 0.28, gain: 0.16 });
        tone({ type: 'sine', f0: 640, f1: 1520, dur: 0.28, gain: 0.07 });
        noise({ dur: 0.26, gain: 0.07, filter: 'bandpass', f0: 500, f1: 1800, q: 2.5 });
      },
      spawn: function () {
        // materialize shimmer
        tone({ type: 'sine', f0: 240, f1: 1440, dur: 0.45, gain: 0.14 });
        arp([659, 880, 1108, 1318], 0.07, 'sine', 0.14, 0.30);
        noise({ dur: 0.4, gain: 0.045, filter: 'highpass', f0: 3000, f1: 6000 });
      },
      attack: function () {
        // energy slash down
        tone({ type: 'sawtooth', f0: 980, f1: 160, dur: 0.22, gain: 0.16 });
        noise({ dur: 0.20, gain: 0.16, filter: 'bandpass', f0: 3200, f1: 500, q: 1.6 });
        tone({ type: 'square', f0: 1900, f1: 700, at: 0.02, dur: 0.12, gain: 0.05 });
      },
      dice: function () {
        // rattling clicks, settling down
        var times = [0, 0.07, 0.15, 0.24, 0.35, 0.48];
        times.forEach(function (at, i) {
          noise({ at: at, dur: 0.045, gain: 0.20 - i * 0.018,
                  filter: 'highpass', f0: 2200 });
          tone({ type: 'square', f0: 1500 + (i % 3) * 350, at: at,
                 dur: 0.035, gain: 0.045 });
        });
        tone({ type: 'sine', f0: 1046, at: 0.56, dur: 0.16, gain: 0.14 });
      },
      hit: function () {
        tone({ type: 'sine', f0: 170, f1: 48, dur: 0.28, gain: 0.42 });
        noise({ dur: 0.16, gain: 0.24, filter: 'lowpass', f0: 2400, f1: 300 });
        tone({ type: 'square', f0: 420, f1: 110, dur: 0.12, gain: 0.10 });
      },
      push: function () {
        // heavy shove: low noise swell + descending grunt tone
        noise({ dur: 0.38, gain: 0.22, filter: 'lowpass', f0: 300, f1: 1100 });
        tone({ type: 'triangle', f0: 240, f1: 90, dur: 0.38, gain: 0.24 });
        tone({ type: 'sine', f0: 120, f1: 55, at: 0.10, dur: 0.30, gain: 0.26 });
      },
      prone: function () {
        // knocked down: slide whistle fall + thud
        tone({ type: 'sine', f0: 760, f1: 190, dur: 0.34, gain: 0.18 });
        tone({ type: 'sine', f0: 150, f1: 50, at: 0.30, dur: 0.26, gain: 0.36 });
        noise({ at: 0.30, dur: 0.18, gain: 0.16, filter: 'lowpass', f0: 900, f1: 200 });
      },
      stand: function () {
        tone({ type: 'sine', f0: 260, f1: 880, dur: 0.30, gain: 0.16 });
        arp([523, 784], 0.16, 'triangle', 0.16, 0.22);
      },
      death: function () {
        // hologram dissolves: descending tones + static decay
        arp([784, 587, 440, 294], 0.13, 'triangle', 0.18, 0.34);
        tone({ type: 'sawtooth', f0: 520, f1: 60, dur: 0.75, gain: 0.08 });
        noise({ dur: 0.7, gain: 0.10, filter: 'highpass', f0: 4000, f1: 700 });
        tone({ type: 'sine', f0: 110, f1: 40, at: 0.45, dur: 0.45, gain: 0.22 });
      },
      turn: function () {
        tone({ type: 'sine', f0: 659, dur: 0.16, gain: 0.18 });
        tone({ type: 'sine', f0: 988, at: 0.13, dur: 0.24, gain: 0.18 });
      },
      win: function () {
        arp([523, 659, 784, 1046, 1318], 0.12, 'triangle', 0.22, 0.42);
        tone({ type: 'sine', f0: 262, dur: 0.9, gain: 0.10 });
        noise({ at: 0.45, dur: 0.5, gain: 0.035, filter: 'highpass', f0: 5000 });
      },
      lose: function () {
        arp([440, 392, 330, 262], 0.17, 'triangle', 0.20, 0.45);
        tone({ type: 'sine', f0: 131, at: 0.5, dur: 0.7, gain: 0.16 });
      },
      /* ---- battle special moves ---- */
      roar: function () {
        // creature roar: detuned saws sweeping down + breath noise
        tone({ type: 'sawtooth', f0: 220, f1: 82, dur: 0.55, gain: 0.20 });
        tone({ type: 'sawtooth', f0: 233, f1: 87, dur: 0.55, gain: 0.14 });
        tone({ type: 'square', f0: 110, f1: 55, dur: 0.55, gain: 0.12 });
        noise({ dur: 0.5, gain: 0.10, filter: 'lowpass', f0: 1400, f1: 350 });
      },
      counter: function () {
        // counterattack alarm: two rising warning tones + roar tail
        tone({ type: 'square', f0: 740, dur: 0.13, gain: 0.14 });
        tone({ type: 'square', f0: 988, at: 0.14, dur: 0.16, gain: 0.14 });
        tone({ type: 'sawtooth', f0: 196, f1: 78, at: 0.26, dur: 0.45, gain: 0.16 });
        noise({ at: 0.26, dur: 0.4, gain: 0.08, filter: 'lowpass', f0: 1200, f1: 300 });
      },
      grab: function () {
        tone({ type: 'sine', f0: 140, f1: 60, dur: 0.18, gain: 0.34 });
        noise({ dur: 0.14, gain: 0.16, filter: 'bandpass', f0: 700, f1: 300, q: 1.2 });
        tone({ type: 'triangle', f0: 520, f1: 880, at: 0.05, dur: 0.14, gain: 0.07 });
      },
      lift: function () {
        // straining lift: rising creak
        tone({ type: 'sawtooth', f0: 90, f1: 210, dur: 0.5, gain: 0.10 });
        tone({ type: 'triangle', f0: 180, f1: 420, dur: 0.5, gain: 0.12 });
        noise({ dur: 0.48, gain: 0.05, filter: 'bandpass', f0: 400, f1: 1100, q: 3 });
      },
      throw: function () {
        // whoosh of a thrown body
        noise({ dur: 0.45, gain: 0.20, filter: 'bandpass', f0: 350, f1: 2400, q: 1.4 });
        tone({ type: 'triangle', f0: 300, f1: 900, dur: 0.4, gain: 0.08 });
      },
      slam: function () {
        // body slammed into the board: deep thud + crackle
        tone({ type: 'sine', f0: 190, f1: 38, dur: 0.5, gain: 0.55 });
        noise({ dur: 0.32, gain: 0.30, filter: 'lowpass', f0: 3200, f1: 220 });
        tone({ type: 'square', f0: 480, f1: 90, dur: 0.18, gain: 0.12 });
        noise({ at: 0.06, dur: 0.4, gain: 0.07, filter: 'highpass', f0: 2600, f1: 900 });
      },
      slash: function () {
        noise({ dur: 0.16, gain: 0.22, filter: 'bandpass', f0: 4200, f1: 900, q: 2.2 });
        tone({ type: 'sawtooth', f0: 1600, f1: 420, dur: 0.14, gain: 0.07 });
      },
      slap: function () {
        noise({ dur: 0.10, gain: 0.26, filter: 'bandpass', f0: 1500, f1: 600, q: 1.1 });
        tone({ type: 'sine', f0: 380, f1: 140, dur: 0.12, gain: 0.18 });
      },
      bite: function () {
        // two chomps
        [0, 0.22].forEach(function (at) {
          noise({ at: at, dur: 0.07, gain: 0.24, filter: 'highpass', f0: 1800 });
          tone({ type: 'square', f0: 300, f1: 90, at: at, dur: 0.10, gain: 0.16 });
          tone({ type: 'sine', f0: 150, f1: 60, at: at + 0.02, dur: 0.14, gain: 0.22 });
        });
      },
      kick: function () {
        tone({ type: 'sine', f0: 240, f1: 55, dur: 0.22, gain: 0.42 });
        noise({ dur: 0.12, gain: 0.18, filter: 'lowpass', f0: 2000, f1: 400 });
        noise({ dur: 0.18, gain: 0.08, filter: 'bandpass', f0: 600, f1: 2000, q: 2 });
      },
      horn: function () {
        // horn scoop: metallic clang + rising sweep
        tone({ type: 'triangle', f0: 1180, dur: 0.35, gain: 0.12 });
        tone({ type: 'square', f0: 1770, dur: 0.22, gain: 0.05 });
        tone({ type: 'sawtooth', f0: 240, f1: 720, dur: 0.32, gain: 0.10 });
        noise({ dur: 0.3, gain: 0.12, filter: 'bandpass', f0: 900, f1: 2800, q: 2 });
      },
      charge: function () {
        // ground-pawing rumble building into a dash
        noise({ dur: 0.7, gain: 0.16, filter: 'lowpass', f0: 220, f1: 900 });
        tone({ type: 'sine', f0: 70, f1: 130, dur: 0.7, gain: 0.22 });
        [0, 0.16, 0.32].forEach(function (at) {
          tone({ type: 'sine', f0: 130, f1: 55, at: at, dur: 0.12, gain: 0.20 });
        });
      },
      victoryRoar: function () {
        [0, 0.28, 0.58].forEach(function (at, i) {
          tone({ type: 'sawtooth', f0: 180 + i * 60, f1: 90 + i * 30, at: at, dur: 0.42, gain: 0.22 });
          tone({ type: 'sawtooth', f0: 191 + i * 64, f1: 96 + i * 32, at: at, dur: 0.42, gain: 0.15 });
          noise({ at: at, dur: 0.4, gain: 0.10, filter: 'lowpass', f0: 1600, f1: 400 });
        });
        tone({ type: 'sine', f0: 98, f1: 49, at: 0.58, dur: 0.7, gain: 0.28 });
      },
      frustrated: function () {
        [0, 0.18, 0.36].forEach(function (at, i) {
          tone({ type: 'square', f0: 420 - i * 70, f1: 300 - i * 55, at: at, dur: 0.14, gain: 0.13 });
          noise({ at: at, dur: 0.12, gain: 0.07, filter: 'bandpass', f0: 1100, f1: 600, q: 2 });
        });
        tone({ type: 'sawtooth', f0: 260, f1: 110, at: 0.55, dur: 0.4, gain: 0.12 });
      },
      run: function () {
        [0, 0.11, 0.22, 0.33, 0.44].forEach(function (at, i) {
          tone({ type: 'sine', f0: 150 - i * 8, f1: 60, at: at, dur: 0.09, gain: 0.20 });
          noise({ at: at, dur: 0.07, gain: 0.10, filter: 'lowpass', f0: 900, f1: 300 });
        });
      },
      stomp: function () {
        tone({ type: 'sine', f0: 170, f1: 42, dur: 0.34, gain: 0.5 });
        noise({ dur: 0.2, gain: 0.24, filter: 'lowpass', f0: 1800, f1: 250 });
        tone({ type: 'square', f0: 340, f1: 90, dur: 0.12, gain: 0.09 });
      },
      weaponSlam: function () {
        noise({ dur: 0.22, gain: 0.14, filter: 'bandpass', f0: 500, f1: 2600, q: 1.6 });
        tone({ type: 'triangle', f0: 1250, at: 0.18, dur: 0.4, gain: 0.13 });
        tone({ type: 'square', f0: 1875, at: 0.18, dur: 0.28, gain: 0.05 });
        tone({ type: 'sine', f0: 180, f1: 45, at: 0.18, dur: 0.4, gain: 0.42 });
        noise({ at: 0.18, dur: 0.26, gain: 0.22, filter: 'lowpass', f0: 2600, f1: 300 });
      },
      tailSlam: function () {
        noise({ dur: 0.28, gain: 0.16, filter: 'bandpass', f0: 300, f1: 1500, q: 1.3 });
        tone({ type: 'sine', f0: 140, f1: 40, at: 0.24, dur: 0.45, gain: 0.48 });
        noise({ at: 0.24, dur: 0.3, gain: 0.26, filter: 'lowpass', f0: 1400, f1: 200 });
        tone({ type: 'triangle', f0: 90, f1: 50, at: 0.3, dur: 0.35, gain: 0.2 });
      },
      armSlam: function () {
        tone({ type: 'sine', f0: 200, f1: 50, dur: 0.36, gain: 0.46 });
        noise({ dur: 0.18, gain: 0.2, filter: 'bandpass', f0: 800, f1: 300, q: 1.1 });
        tone({ type: 'square', f0: 260, f1: 80, at: 0.03, dur: 0.16, gain: 0.12 });
      },
      snore: function () {
        tone({ type: 'sawtooth', f0: 82, f1: 64, dur: 0.55, gain: 0.10 });
        noise({ dur: 0.55, gain: 0.08, filter: 'lowpass', f0: 500, f1: 240 });
        tone({ type: 'sine', f0: 164, f1: 128, dur: 0.55, gain: 0.06 });
      },
      yawn: function () {
        tone({ type: 'triangle', f0: 320, f1: 640, dur: 0.45, gain: 0.12 });
        tone({ type: 'triangle', f0: 640, f1: 280, at: 0.45, dur: 0.55, gain: 0.12 });
        noise({ dur: 1.0, gain: 0.05, filter: 'bandpass', f0: 700, f1: 1200, q: 2 });
      },
      scuffle: function () {
        [0, 0.13, 0.27, 0.42].forEach(function (at, i) {
          noise({ at: at, dur: 0.1, gain: 0.16, filter: 'bandpass', f0: 900 + i * 250, f1: 500, q: 1.4 });
          tone({ type: 'square', f0: 300 + i * 60, f1: 180, at: at, dur: 0.09, gain: 0.07 });
        });
        tone({ type: 'sawtooth', f0: 210, f1: 100, at: 0.2, dur: 0.3, gain: 0.10 });
      },
      trip: function () {
        tone({ type: 'sine', f0: 700, f1: 160, dur: 0.32, gain: 0.16 });
        tone({ type: 'sine', f0: 160, f1: 48, at: 0.3, dur: 0.34, gain: 0.42 });
        noise({ at: 0.3, dur: 0.22, gain: 0.2, filter: 'lowpass', f0: 1200, f1: 220 });
        [0.42, 0.52].forEach(function (at) {
          tone({ type: 'square', f0: 520, f1: 340, at: at, dur: 0.07, gain: 0.07 });
        });
      }
    };

    function play(name) {
      try {
        if (volume <= 0) return;
        var recipe = RECIPES[name] || RECIPES.click;
        var c = ensureContext();
        if (!c || !master) return;
        if (c.state === 'suspended' && c.resume) {
          var p = c.resume();
          if (p && p.catch) p.catch(function () {});
        }
        recipe();
      } catch (e) { /* never throw */ }
    }

    return {
      setVolume: setVolume,
      play: play,
      resume: resume,
      getVolume: function () { return volume; }
    };
  }

  global.DejarikAudio = {
    SOUND_NAMES: SOUND_NAMES.slice(),
    createAudioManager: createAudioManager
  };
})(typeof window !== 'undefined' ? window : this);
