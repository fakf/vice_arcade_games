(function () {
  'use strict';

  window.VK = window.VK || {};

  var NOTE_FREQ = {
    'A1': 55.00, 'Bb1': 58.27, 'B1': 61.74,
    'C2': 65.41, 'D2': 73.42, 'E2': 82.41, 'G2': 98.00, 'A2': 110.00, 'Bb2': 116.54,
    'C3': 130.81, 'C#3': 138.59, 'D3': 146.83, 'E3': 164.81, 'F3': 174.61, 'G3': 196.00, 'A3': 220.00, 'Bb3': 233.08,
    'C4': 261.63, 'D4': 293.66, 'E4': 329.63, 'F#4': 369.99, 'G4': 392.00, 'A4': 440.00, 'B4': 493.88,
    'C5': 523.25, 'D5': 587.33, 'E5': 659.25, 'G5': 783.99, 'C6': 1046.50
  };

  var MENU_ARP = ['D3', 'F3', 'A3', 'D4', 'C3', 'E3', 'G3', 'C4', 'Bb2', 'D3', 'F3', 'Bb3', 'A2', 'C#3', 'E3', 'A3'];
  var MENU_BASS = ['D2', 'C2', 'Bb1', 'A1'];

  var BATTLE_BASS = ['E2', 'E2', 'E2', 'G2', 'E2', 'E2', 'D2', 'B1', 'C2', 'C2', 'C2', 'D2', 'B1', 'B1', 'D2', 'E2'];
  var BATTLE_MELODY = ['E4', 'G4', 'B4', 'E5', 'D5', 'B4', 'A4', 'G4', 'C5', 'B4', 'A4', 'G4', 'F#4', 'G4', 'A4', 'B4'];

  var VICTORY_FANFARE = ['C4', 'E4', 'G4', 'C5', null, 'G4', 'C5', null];

  var ctx = null;
  var masterGain = null;
  var musicGain = null;
  var sfxGain = null;
  var noiseBuffer = null;

  var muted = false;
  var musicMode = 'none';
  var musicTimer = null;
  var musicStep = 0;
  var victoryIntroDone = false;

  var chargeNodes = { p1: null, p2: null };

  function ensureContext() {
    if (ctx) return true;
    try {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      ctx = new AudioCtx();

      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 0.68;
      masterGain.connect(ctx.destination);

      musicGain = ctx.createGain();
      musicGain.gain.value = 0.20;
      musicGain.connect(masterGain);

      sfxGain = ctx.createGain();
      sfxGain.gain.value = 0.48;
      sfxGain.connect(masterGain);

      var sampleRate = ctx.sampleRate || 44100;
      var len = Math.floor(sampleRate * 1.0);
      noiseBuffer = ctx.createBuffer(1, len, sampleRate);
      var data = noiseBuffer.getChannelData(0);
      for (var i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  function unlock() {
    try {
      if (!ensureContext()) return;
      if (ctx.state === 'suspended') {
        var p = ctx.resume();
        if (p && typeof p.catch === 'function') p.catch(function () {});
      }
      if (musicMode !== 'none' && !musicTimer) {
        startMusicLoop();
      }
    } catch (e) {
      // Ignore autoplay errors
    }
  }

  function setMuted(flag) {
    muted = !!flag;
    if (masterGain && ctx) {
      try {
        masterGain.gain.setTargetAtTime(muted ? 0 : 0.68, ctx.currentTime, 0.02);
      } catch (e) {}
    }
    if (muted) {
      stopChargeSlot('p1');
      stopChargeSlot('p2');
    }
  }

  function isMuted() {
    return muted;
  }

  function playTone(dest, wave, startFreq, endFreq, startTime, duration, peakGain, filterType, filterFreq) {
    if (!ctx || !dest) return;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(Math.max(20, startFreq), startTime);
    if (endFreq && endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    }

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.012, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    if (filterType && filterFreq) {
      var filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(filterFreq, startTime);
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  function playNoise(dest, startTime, duration, peakGain, filterType, startFreq, endFreq, q) {
    if (!ctx || !dest || !noiseBuffer) return;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuffer;

    var filter = ctx.createBiquadFilter();
    filter.type = filterType || 'bandpass';
    filter.frequency.setValueAtTime(Math.max(40, startFreq || 1000), startTime);
    if (endFreq && endFreq !== startFreq) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), startTime + duration);
    }
    if (q) filter.Q.value = q;

    var gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.01, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    src.start(startTime);
    src.stop(startTime + duration + 0.02);
  }

  function tickMusic() {
    if (!ctx || muted || ctx.state !== 'running') return;
    var t = ctx.currentTime + 0.01;
    var step = musicStep;

    if (musicMode === 'menu') {
      var arpNote = MENU_ARP[step % 16];
      playTone(musicGain, 'triangle', NOTE_FREQ[arpNote], NOTE_FREQ[arpNote], t, 0.125, 0.22);
      if (step % 4 === 0) {
        var bassNote = MENU_BASS[Math.floor((step % 16) / 4)];
        playTone(musicGain, 'sine', NOTE_FREQ[bassNote], NOTE_FREQ[bassNote], t, 0.52, 0.30);
      }
      musicStep = (step + 1) % 16;
    } else if (musicMode === 'battle') {
      var s16 = step % 16;
      var bNote = BATTLE_BASS[s16];
      playTone(musicGain, 'sawtooth', NOTE_FREQ[bNote], NOTE_FREQ[bNote], t, 0.10, 0.26, 'lowpass', 480);

      var mNote = BATTLE_MELODY[s16];
      playTone(musicGain, 'square', NOTE_FREQ[mNote], NOTE_FREQ[mNote], t, 0.095, 0.14, 'lowpass', 1600);

      if (s16 === 0 || s16 === 4 || s16 === 8 || s16 === 12) {
        playTone(musicGain, 'sine', 135, 42, t, 0.09, 0.42);
      }
      if (s16 === 4 || s16 === 12) {
        playNoise(musicGain, t, 0.08, 0.24, 'bandpass', 1200, 900, 1.0);
      }
      var hatGain = (s16 % 2 === 0) ? 0.09 : 0.055;
      playNoise(musicGain, t, 0.032, hatGain, 'highpass', 7500, 7500);

      musicStep = (step + 1) % 16;
    } else if (musicMode === 'victory') {
      if (!victoryIntroDone) {
        var idx = step;
        if (idx === 0) {
          playTone(musicGain, 'triangle', NOTE_FREQ.C3, NOTE_FREQ.C3, t, 1.0, 0.18);
          playTone(musicGain, 'triangle', NOTE_FREQ.E3, NOTE_FREQ.E3, t, 1.0, 0.15);
          playTone(musicGain, 'triangle', NOTE_FREQ.G3, NOTE_FREQ.G3, t, 1.0, 0.15);
        }
        var fNote = VICTORY_FANFARE[idx];
        if (fNote) {
          var dur = (idx === 3 || idx === 6) ? 0.42 : 0.22;
          playTone(musicGain, 'triangle', NOTE_FREQ[fNote], NOTE_FREQ[fNote], t, dur, 0.28);
        }
        musicStep++;
        if (musicStep >= VICTORY_FANFARE.length) {
          victoryIntroDone = true;
          musicStep = 0;
        }
      } else {
        var loopNotes = ['C4', 'E4', 'G4', 'C5', 'G4', 'E4', 'G4', 'C5'];
        var lNote = loopNotes[step % 8];
        playTone(musicGain, 'triangle', NOTE_FREQ[lNote], NOTE_FREQ[lNote], t, 0.21, 0.16);
        if (step % 4 === 0) {
          playTone(musicGain, 'sine', NOTE_FREQ.C3, NOTE_FREQ.C3, t, 0.85, 0.16);
          playTone(musicGain, 'sine', NOTE_FREQ.G3, NOTE_FREQ.G3, t, 0.85, 0.12);
        }
        musicStep = (step + 1) % 8;
      }
    }
  }

  function stopMusicLoop() {
    if (musicTimer !== null) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  function startMusicLoop() {
    stopMusicLoop();
    if (musicMode === 'none') return;
    var stepMs = 139;
    if (musicMode === 'battle') stepMs = 112;
    else if (musicMode === 'victory') stepMs = 250;
    tickMusic();
    musicTimer = setInterval(tickMusic, stepMs);
  }

  function setMusicMode(mode) {
    var valid = (mode === 'menu' || mode === 'battle' || mode === 'victory' || mode === 'none') ? mode : 'none';
    if (valid === musicMode && (valid === 'none' || musicTimer !== null)) return;
    musicMode = valid;
    musicStep = 0;
    victoryIntroDone = false;
    if (musicMode === 'none') {
      stopMusicLoop();
      return;
    }
    if (ctx) {
      startMusicLoop();
    }
  }

  function playSfx(type) {
    if (muted) return;
    if (!ensureContext()) return;
    if (ctx.state === 'suspended') {
      try {
        var p = ctx.resume();
        if (p && typeof p.catch === 'function') p.catch(function () {});
      } catch (e) {}
    }

    var t = ctx.currentTime;
    try {
      switch (type) {
        case 'uiClick':
          playTone(sfxGain, 'sine', 620, 880, t, 0.05, 0.30);
          break;
        case 'uiConfirm':
          playTone(sfxGain, 'triangle', 520, 1040, t, 0.12, 0.36);
          break;
        case 'punch':
          playNoise(sfxGain, t, 0.08, 0.35, 'lowpass', 900, 450);
          playTone(sfxGain, 'sine', 190, 70, t, 0.09, 0.45);
          break;
        case 'heavyHit':
          playNoise(sfxGain, t, 0.15, 0.45, 'lowpass', 1200, 300);
          playTone(sfxGain, 'sawtooth', 150, 45, t, 0.16, 0.48, 'lowpass', 600);
          break;
        case 'block':
          playTone(sfxGain, 'square', 920, 460, t, 0.08, 0.30, 'bandpass', 1100);
          break;
        case 'jump':
          playTone(sfxGain, 'sine', 240, 520, t, 0.12, 0.32);
          break;
        case 'doubleJump':
          playTone(sfxGain, 'triangle', 380, 840, t, 0.13, 0.34);
          break;
        case 'dash':
          playNoise(sfxGain, t, 0.14, 0.36, 'bandpass', 1800, 400, 1.2);
          break;
        case 'kiBlast':
          playTone(sfxGain, 'sawtooth', 780, 240, t, 0.15, 0.34, 'lowpass', 1800);
          break;
        case 'transform':
          playNoise(sfxGain, t, 0.42, 0.32, 'bandpass', 350, 2400, 1.0);
          playTone(sfxGain, 'sawtooth', 220, 660, t, 0.42, 0.28, 'lowpass', 1800);
          playTone(sfxGain, 'sawtooth', 330, 880, t + 0.04, 0.38, 0.22, 'lowpass', 2000);
          break;
        case 'beam':
          playTone(sfxGain, 'sawtooth', 180, 320, t, 0.55, 0.28, 'lowpass', 1400);
          playTone(sfxGain, 'sawtooth', 270, 480, t, 0.55, 0.22, 'lowpass', 1600);
          playNoise(sfxGain, t, 0.55, 0.36, 'bandpass', 650, 900, 1.4);
          break;
        case 'teleport':
          playTone(sfxGain, 'sine', 1600, 320, t, 0.055, 0.34);
          playTone(sfxGain, 'sine', 320, 2200, t + 0.055, 0.055, 0.34);
          break;
        case 'electric':
          playNoise(sfxGain, t, 0.24, 0.28, 'highpass', 3200, 4500);
          playTone(sfxGain, 'square', 880, 1320, t, 0.08, 0.22, 'bandpass', 1400);
          playTone(sfxGain, 'square', 1320, 880, t + 0.08, 0.08, 0.22, 'bandpass', 1400);
          playTone(sfxGain, 'square', 880, 1320, t + 0.16, 0.08, 0.20, 'bandpass', 1400);
          break;
        case 'freeze':
          playTone(sfxGain, 'sine', 1400, 2600, t, 0.30, 0.30);
          playNoise(sfxGain, t, 0.30, 0.26, 'highpass', 4000, 5500);
          break;
        case 'iceShatter':
          playNoise(sfxGain, t, 0.06, 0.36, 'highpass', 3500, 5000);
          playNoise(sfxGain, t + 0.06, 0.06, 0.32, 'highpass', 3500, 5000);
          playNoise(sfxGain, t + 0.12, 0.09, 0.28, 'highpass', 3500, 5000);
          playTone(sfxGain, 'sine', 1800, 1400, t + 0.02, 0.16, 0.24);
          playTone(sfxGain, 'sine', 2400, 1900, t + 0.08, 0.14, 0.22);
          break;
        case 'ko':
          playTone(sfxGain, 'sawtooth', 140, 38, t, 0.50, 0.48, 'lowpass', 450);
          playTone(sfxGain, 'sawtooth', 130, 38, t + 0.14, 0.36, 0.24, 'lowpass', 380);
          playNoise(sfxGain, t, 0.28, 0.34, 'lowpass', 600, 180);
          break;
        case 'finishHim':
          playTone(sfxGain, 'sawtooth', NOTE_FREQ.D2, NOTE_FREQ.D2 * 0.96, t, 0.65, 0.32, 'lowpass', 520);
          playTone(sfxGain, 'sawtooth', NOTE_FREQ.A2, NOTE_FREQ.A2 * 0.97, t, 0.65, 0.26, 'lowpass', 620);
          playTone(sfxGain, 'sawtooth', NOTE_FREQ.F3, NOTE_FREQ.F3 * 0.98, t, 0.65, 0.22, 'lowpass', 780);
          break;
        case 'finisherExplosion':
          playTone(sfxGain, 'sine', 120, 28, t, 0.65, 0.58);
          playNoise(sfxGain, t, 0.72, 0.48, 'lowpass', 1800, 220);
          playTone(sfxGain, 'sine', 1800, 2800, t + 0.52, 0.33, 0.32);
          break;
        case 'victory':
          playTone(sfxGain, 'triangle', NOTE_FREQ.C5, NOTE_FREQ.C5, t, 0.11, 0.34);
          playTone(sfxGain, 'triangle', NOTE_FREQ.E5, NOTE_FREQ.E5, t + 0.09, 0.11, 0.34);
          playTone(sfxGain, 'triangle', NOTE_FREQ.G5, NOTE_FREQ.G5, t + 0.18, 0.11, 0.34);
          playTone(sfxGain, 'triangle', NOTE_FREQ.C6, NOTE_FREQ.C6, t + 0.27, 0.18, 0.38);
          break;
        default:
          break;
      }
    } catch (e) {
      // Safe fallback
    }
  }

  function stopChargeSlot(slot) {
    var node = chargeNodes[slot];
    if (!node) return;
    chargeNodes[slot] = null;
    try {
      if (ctx) {
        var now = ctx.currentTime;
        node.gain.gain.cancelScheduledValues(now);
        node.gain.gain.setTargetAtTime(0.0001, now, 0.02);
        node.osc.stop(now + 0.07);
        node.lfo.stop(now + 0.07);
      } else {
        node.osc.stop();
        node.lfo.stop();
      }
    } catch (e) {}
  }

  function setChargeSound(slot, active, kiNorm) {
    var key = slot === 'p2' ? 'p2' : 'p1';
    if (!active || muted) {
      stopChargeSlot(key);
      return;
    }
    if (!ensureContext()) return;
    if (ctx.state === 'suspended') {
      try {
        var p = ctx.resume();
        if (p && typeof p.catch === 'function') p.catch(function () {});
      } catch (e) {}
    }

    var clamped = Math.max(0, Math.min(1, Number.isFinite(kiNorm) ? kiNorm : 0));
    var baseFreq = 110 + clamped * 220; // 110Hz -> 330Hz

    var node = chargeNodes[key];
    if (!node) {
      try {
        var osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(baseFreq, ctx.currentTime);

        var lfo = ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(12, ctx.currentTime);

        var lfoGain = ctx.createGain();
        lfoGain.gain.setValueAtTime(14, ctx.currentTime);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);

        var filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(550, ctx.currentTime);

        var gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.22, ctx.currentTime + 0.06);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(sfxGain);

        osc.start();
        lfo.start();

        chargeNodes[key] = { osc: osc, lfo: lfo, lfoGain: lfoGain, filter: filter, gain: gain };
      } catch (e) {}
    } else {
      try {
        node.osc.frequency.setTargetAtTime(baseFreq, ctx.currentTime, 0.04);
      } catch (e) {}
    }
  }

  function stopAllChargeSounds() {
    stopChargeSlot('p1');
    stopChargeSlot('p2');
  }

  window.VK.Audio = {
    unlock: unlock,
    setMuted: setMuted,
    isMuted: isMuted,
    setMusicMode: setMusicMode,
    playSfx: playSfx,
    setChargeSound: setChargeSound,
    stopAllChargeSounds: stopAllChargeSounds
  };
})();
