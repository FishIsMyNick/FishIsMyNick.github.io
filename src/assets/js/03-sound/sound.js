/* Glass, and water.

   The break, the splash, the crumbling rock and the woosh are recordings, kept in media/audio/sfx/ (every
   sound effect the site uses lives in that folder; the files are named in
   the `sound.files` block of src/content/aquarium.yaml). Everything else is
   synthesised, and so are those until their file has loaded, or if it
   can't be loaded at all.

   A tap is a filtered noise transient, two ringing partials and the low thud
   of the panel flexing. A crack is the same with the ring bent downwards. The
   shatter is a handful of those at once, falling.

   The splash is the one that has to be built rather than filtered: noise
   alone only ever sounds like a hiss. What makes water sound like water is
   the bubbles — a pocket of trapped air rings at a pitch set by its size, and
   shrinks as it rises, so the note slides upwards as it fades. One big one
   for the cavity he leaves behind him and a scatter of small ones after it,
   under a short bright hit and a thin wash of falling droplets.

   Levels come from the `sound` block in src/content/aquarium.yaml. */

(() => {
  'use strict';

  const cfg = (path, fallback) => Aquarium.get('sound.' + path, fallback);

  const clamp01 = v => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.5);

  const sound = (() => {
    let ctx = null;
    let master = null;
    let enabled = cfg('enabled', true) !== false;
    let volume = clamp01(Number(cfg('volume', 0.5)));

    function ready() {
      if (!enabled) return false;
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        ctx = new AC();
        master = ctx.createGain();
        const soften = ctx.createBiquadFilter();
        soften.type = 'lowpass';
        soften.frequency.value = 9000;
        master.connect(soften).connect(ctx.destination);
      }
      master.gain.value = volume;
      if (ctx.state === 'suspended') ctx.resume();
      load();
      return true;
    }

    /* The recordings. Fetched and decoded the first time sound is wanted, so
       a viewer who never turns it on never downloads them. Opened from disk
       (file://) there is no fetch, so an <audio> element plays them instead. */
    const clips = {};        // name -> AudioBuffer, or a URL for <audio>
    let loading = false;

    function load() {
      if (loading) return;
      loading = true;
      const files = cfg('files', {}) || {};
      Object.keys(files).forEach(name => {
        const url = files[name];
        if (!url) return;
        fetch(url)
          .then(res => { if (!res.ok) throw new Error(res.status); return res.arrayBuffer(); })
          .then(data => new Promise((ok, no) => ctx.decodeAudioData(data, ok, no)))
          .then(buf => { clips[name] = buf; })
          .catch(() => { clips[name] = url; });
      });
    }

    /* Play a recording, if it's there. `rate` nudges its pitch, so that two
       of the same in a row don't sound like a loop. */
    function play(name, gain, rate = 1) {
      const clip = clips[name];
      if (!clip) return false;
      if (typeof clip === 'string') {
        const el = new Audio(clip);
        el.volume = Math.min(1, Math.max(0, gain * master.gain.value));
        el.playbackRate = rate;
        if (rate !== 1) el.preservesPitch = false;
        el.play().catch(() => {});
        return true;
      }
      const src = ctx.createBufferSource();
      src.buffer = clip;
      src.playbackRate.value = rate;
      const g = ctx.createGain();
      g.gain.value = gain;
      src.connect(g).connect(master);
      src.start();
      return true;
    }

    /* A burst of noise, shaped by an envelope and a filter. */
    function noise(t, { dur, type, freq, q, gain, decay }) {
      const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, decay);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = freq;
      filter.Q.value = q;
      const g = ctx.createGain();
      g.gain.value = gain;
      src.connect(filter).connect(g).connect(master);
      src.start(t);
      return filter;
    }

    /* One ringing partial of the glass. */
    function ring(t, freq, amp, decay, bend) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      if (bend) osc.frequency.exponentialRampToValueAtTime(freq * bend, t + decay);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(amp, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      osc.connect(g).connect(master);
      osc.start(t);
      osc.stop(t + decay + 0.03);
    }

    function tap(strength = 1) {
      if (!ready()) return;
      const s = strength * Number(cfg('tap', 1));
      const t = ctx.currentTime;

      noise(t, { dur: 0.09, type: 'bandpass', freq: 3100 + Math.random() * 900,
                 q: 1.1, gain: 0.3 * s, decay: 6 });

      [{ f: 1840, a: 0.16, d: 0.17 },
       { f: 3160, a: 0.11, d: 0.12 },
       { f: 5380, a: 0.04, d: 0.07 }].forEach(p => {
        ring(t, p.f * (0.97 + Math.random() * 0.06), p.a * s, p.d);
      });

      const low = ctx.createOscillator();
      low.type = 'sine';
      low.frequency.setValueAtTime(185, t);
      low.frequency.exponentialRampToValueAtTime(88, t + 0.08);
      const lg = ctx.createGain();
      lg.gain.setValueAtTime(0.2 * s, t);
      lg.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
      low.connect(lg).connect(master);
      low.start(t);
      low.stop(t + 0.13);
    }

    /* A tap that doesn't quite hold: the ring slides down instead of staying
       put, which is what a crack sounds like. */
    function crack(strength = 1) {
      if (!ready()) return;
      const s = strength * Number(cfg('crack', 1));
      const t = ctx.currentTime;

      tap(strength * 0.8);
      noise(t + 0.01, { dur: 0.16, type: 'highpass', freq: 2400,
                        q: 0.6, gain: 0.26 * s, decay: 3 });
      ring(t + 0.012, 2400, 0.1 * s, 0.26, 0.55);
      ring(t + 0.02, 1260, 0.08 * s, 0.3, 0.6);
    }

    /* The break: the panel letting go, then the pieces landing. */
    /* The band sweeping across between the portfolio and Game Mode. */
    function woosh(strength = 1, rate = 1) {
      if (!ready()) return;
      const s = strength * Number(cfg('woosh', 1));
      if (play('woosh', s, rate)) return;
      noise(ctx.currentTime, { dur: 0.5 / rate, type: 'bandpass', freq: 900 * rate, q: 0.6, gain: 0.2 * s, decay: 2 });
    }

    function bloop(strength = 1, rate = 1) {
      if (ready() && !play('bloop', strength, rate)) bubble(strength);
    }

    function splat(strength = 1, rate = 1) {
      if (ready()) play('splat', strength, rate);
    }

    function stretchSquash() {
      if (ready()) play('stretch_squash', 0.85);
    }

    /* A level finished, in Game Mode. */
    function ding(strength = 1) {
      if (!ready()) return;
      const s = strength * Number(cfg('ding', 1));
      if (!play('ding', s)) tap(s);
    }

    /* Rock coming apart, for the openings in Game Mode. */
    function crumble(strength = 1) {
      if (!ready()) return;
      const s = strength * Number(cfg('crumble', 1));
      if (!play('crumble', s)) crack(s);
    }

    function shatter(strength = 1) {
      if (!ready()) return;
      const s = strength * Number(cfg('shatter', 1));
      if (play('shatter', s, 0.96 + Math.random() * 0.08)) return;
      const t = ctx.currentTime;

      noise(t, { dur: 0.5, type: 'highpass', freq: 1800, q: 0.4,
                 gain: 0.32 * s, decay: 2.2 });

      for (let i = 0; i < 9; i++) {
        const at = t + 0.02 + Math.random() * 0.42;
        ring(at, 2200 + Math.random() * 4200, (0.05 + Math.random() * 0.06) * s,
             0.08 + Math.random() * 0.18, 0.8);
      }

      const low = ctx.createOscillator();
      low.type = 'triangle';
      low.frequency.setValueAtTime(140, t);
      low.frequency.exponentialRampToValueAtTime(52, t + 0.3);
      const lg = ctx.createGain();
      lg.gain.setValueAtTime(0.26 * s, t);
      lg.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      low.connect(lg).connect(master);
      low.start(t);
      low.stop(t + 0.36);
    }

    /* A bubble in water, which is the whole trick to making this sound wet.

       A pocket of air trapped under the surface rings at a pitch set by how
       big it is, and it shrinks as it rises and loses air — so the note slides
       *up* as it dies away, quickly. That rising blip is what the ear hears as
       water; noise on its own is only ever a hiss. Small bubbles are high and
       short, the big one left by something heavy going in is low and longer. */
    function bubble_(t, freq, rise, amp, dur) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * rise, t + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(amp, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g).connect(master);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    }

    /* Water taking him. Four things happening at once, in the order water
       does them:

         the hit     a short burst of noise, bright at the front and closing
                     down fast — the surface being broken
         the cavity  the big bubble he leaves behind him, low and rising
         the fizz    a scatter of smaller bubbles over the next third of a
                     second, each one higher and shorter than the last
         the wash    the droplets coming back down, a thin hiss under it all

       Nothing here is a recording: it is four oscillators and two bursts of
       noise. `strength` is how hard he went in — it moves the pitch of the
       cavity, how many bubbles there are and how long the wash runs, rather
       than simply turning the whole thing up. */
    function splash(strength = 1) {
      if (!ready()) return;
      const s = Math.min(strength, 1.6) * Number(cfg('splash', 0.9));
      const big = Math.min(Math.max(strength, 0.2), 1.6);   // how heavy it was
      // the recording: a heavier landing is louder and a little lower
      if (play('splash', s, 1.12 - big * 0.12 + (Math.random() - 0.5) * 0.06)) return;
      const t = ctx.currentTime;
      const r = (a, b) => a + Math.random() * (b - a);

      // 1. the surface breaking: bright, and shutting down within a tenth
      const hit = noise(t, { dur: 0.4, type: 'bandpass', freq: 1800,
                             q: 0.55, gain: 0.34 * s, decay: 4.5 });
      hit.frequency.setValueAtTime(2200 + r(-300, 400), t);
      hit.frequency.exponentialRampToValueAtTime(420, t + 0.13);
      hit.frequency.exponentialRampToValueAtTime(190, t + 0.38);

      // 2. the cavity behind him — the "bloop". Lower the harder he hit.
      bubble_(t + 0.012, (300 - big * 110) * r(0.92, 1.08), r(1.8, 2.4),
              0.17 * s, 0.1 + big * 0.055);

      // 3. the fizz: a handful of smaller ones, thinning out
      const n = Math.round(4 + big * 7);
      for (let i = 0; i < n; i++) {
        const when = t + 0.03 + Math.pow(Math.random(), 1.5) * (0.16 + big * 0.22);
        bubble_(when, r(420, 1250), r(1.5, 2.3),
                r(0.012, 0.05) * s, r(0.035, 0.085));
      }

      // 4. the wash of droplets falling back in
      const wash = noise(t + 0.05, { dur: 0.5 + big * 0.5, type: 'highpass',
                                     freq: 1500, q: 0.5,
                                     gain: 0.085 * s * big, decay: 1.5 });
      wash.frequency.setValueAtTime(900, t + 0.05);
      wash.frequency.linearRampToValueAtTime(2600, t + 0.5 + big * 0.4);

      // and a little weight under the whole thing, for a heavy landing
      if (big > 0.6) {
        const low = ctx.createOscillator();
        low.type = 'sine';
        low.frequency.setValueAtTime(130, t);
        low.frequency.exponentialRampToValueAtTime(58, t + 0.18);
        const lg = ctx.createGain();
        lg.gain.setValueAtTime(0.1 * s * big, t);
        lg.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
        low.connect(lg).connect(master);
        low.start(t);
        low.stop(t + 0.26);
      }
    }

    /* The dive: him going in after the break. A recording of its own, with
       the ordinary splash standing in until it loads (or if it can't). */
    function bigSplash() {
      if (!ready()) return;
      const s = Number(cfg('big_splash', 0.6));
      if (play('big_splash', s, 0.97 + Math.random() * 0.06)) return;
      splash(1.6);
    }

    /* One bubble leaving his mouth: a short upward blip. */
    function bubble(strength = 1) {
      if (!ready()) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420 + Math.random() * 280, t);
      osc.frequency.exponentialRampToValueAtTime(1400 + Math.random() * 600, t + 0.07);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.05 * strength, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      osc.connect(g).connect(master);
      osc.start(t);
      osc.stop(t + 0.11);
    }

    function cannon(damage) {
      if (!ready()) return;
      const weight = damage <= 3 ? 'light' : damage <= 5 ? 'medium' : 'heavy';
      const gain = (damage / 8) ** 1.3;
      if (!play('cannon_' + weight, gain)) tap(gain);
    }

    function shipHit() {
      if (ready()) play('ship_hit_' + (1 + Math.floor(Math.random() * 5)), 0.9);
    }

    let lastThump = -1;
    function thump(strength = 1) {
      if (!ready()) return;
      const variant = (lastThump + 1 + Math.floor(Math.random() * 5)) % 6;
      lastThump = variant;
      if (!play('thump_' + (variant + 1), strength)) combatHit(strength);
    }

    function swordSlash(strength = 1) {
      if (ready() && !play('sword_slash', strength)) combatHit(strength);
    }

    function combatHit(strength = 1) {
      if (!ready()) return;
      const t = ctx.currentTime;
      noise(t, { dur: 0.13, type: 'bandpass', freq: 640, q: 0.65, gain: 0.55 * strength, decay: 3 });
      ring(t, 145, 0.18 * strength, 0.13, 0.48);
    }

    function chomp() {
      if (!ready()) return;
      const t = ctx.currentTime;
      noise(t, { dur: 0.12, type: 'lowpass', freq: 1250, q: 0.7, gain: 0.58, decay: 3.2 });
      for (const delay of [0, 0.026]) {
        noise(t + delay, { dur: 0.043, type: 'bandpass', freq: 2600, q: 1.1, gain: 0.36, decay: 4 });
      }
      ring(t, 110, 0.11, 0.09, 0.65);
    }

    function woodBreak() {
      if (ready() && !play('wood_break', 0.9)) crumble(0.8);
    }

    function doorSlam() {
      if (ready() && !play('door_slam', 0.9)) crumble(0.5);
    }

    function eagle(strength = 1) {
      if (ready()) play('eagle', strength);
    }

    let orbTrack;
    let orbGain = 1;
    let orbFadeFrame = 0;
    let orbFade;
    let orbPaused = false;

    function updateOrbVolume() {
      if (orbTrack) orbTrack.volume = enabled ? volume * orbGain : 0;
    }

    function stepOrbFade() {
      if (!orbTrack || !orbFade || orbPaused) return;
      const t = clamp01((orbTrack.currentTime - orbFade.start) / orbFade.duration);
      orbGain = orbFade.from + ((orbFade.on ? 1 : 0) - orbFade.from) * t;
      updateOrbVolume();
      if (t < 1 && !orbTrack.ended) orbFadeFrame = requestAnimationFrame(stepOrbFade);
      else if (!orbFade.on || orbTrack.ended) orbReveal(false);
      else orbFade = null;
    }

    function orbReveal(on = true, fadeSeconds = 0) {
      cancelAnimationFrame(orbFadeFrame);
      orbFade = null;
      if (on) {
        orbTrack?.pause();
        orbTrack = null;
        const url = cfg('music.orb');
        if (!enabled || !url) return;
        orbTrack = new Audio(url);
        orbGain = fadeSeconds ? 0 : 1;
        updateOrbVolume();
        if (!orbPaused) orbTrack.play().catch(() => {});
      }
      if (!orbTrack) return;
      if (fadeSeconds) {
        orbFade = { on, from: orbGain, start: orbTrack.currentTime, duration: fadeSeconds };
        stepOrbFade();
      } else if (!on) {
        orbTrack.pause();
        orbTrack = null;
      }
    }

    function pauseOrb(paused) {
      orbPaused = paused;
      if (!orbTrack || orbTrack.ended) return;
      cancelAnimationFrame(orbFadeFrame);
      if (paused) orbTrack.pause();
      else {
        orbTrack.play().catch(() => {});
        stepOrbFade();
      }
    }

    let visionTrack;
    let visionGain = 1;
    function visionAmbience(on, gain = 1) {
      if (on) {
        if (!enabled) return;
        visionGain = gain;
        if (visionTrack) {
          visionTrack.volume = volume * 0.65 * visionGain;
          return;
        }
        const url = cfg('music.white_room');
        if (!url) return;
        const track = new Audio(url);
        track.volume = volume * 0.65 * visionGain;
        visionTrack = track;
        track.play().catch(() => {
          // Keep this scene's attempt registered until it is stopped.
        });
      } else if (visionTrack) {
        visionTrack.pause();
        visionTrack = null;
      }
    }

    return {
      tap, crack, crumble, woosh, bloop, splat, stretchSquash, ding, shatter, splash, bigSplash, bubble, cannon, shipHit, woodBreak, doorSlam, thump, swordSlash, combatHit, chomp, eagle, visionAmbience, orbReveal, pauseOrb,
      // start up now, while a click allows it, for a sound a moment later
      warm: ready,
      get volume() { return volume; },
      set volume(v) {
        volume = clamp01(v);
        if (master) master.gain.value = volume;
        updateOrbVolume();
        if (visionTrack) visionTrack.volume = volume * 0.65 * visionGain;
      },
      get enabled() { return enabled; },
      set enabled(v) {
        enabled = v;
        updateOrbVolume();
        if (!v) {
          visionAmbience(false);
          if (ctx) ctx.suspend();
        }
      }
    };
  })();

  // A viewer's own choices are remembered, and win over `sound.enabled` and
  // `sound.volume`.
  const soundKey = 'portfolio.sound';
  const volumeKey = 'portfolio.volume';
  try {
    const saved = localStorage.getItem(soundKey);
    if (saved !== null) sound.enabled = saved === 'on';
    const level = localStorage.getItem(volumeKey);
    if (level !== null) sound.volume = Number(level);
  } catch (err) { /* no storage: the setting stands */ }

  /* Sound by the gear and the mute button in Settings are one setting, drawn
     on both. Moving the Volume slider while muted turns the sound back on. */
  const toggles = Array.from(document.querySelectorAll('.sound-toggle'));
  const slider = document.getElementById('sound-volume');
  const sliderOut = document.getElementById('sound-volume-value');

  const paint = () => {
    toggles.forEach(btn => {
      // the icon follows aria-pressed (see 06-title.css)
      btn.setAttribute('aria-pressed', String(sound.enabled));
      btn.title = sound.enabled ? 'Sound on' : 'Sound off';
    });
    if (slider) slider.value = String(Math.round(sound.volume * 100));
    if (sliderOut) sliderOut.textContent = sound.enabled ? Math.round(sound.volume * 100) + '%' : 'Muted';
  };

  const setEnabled = on => {
    sound.enabled = on;
    paint();
    try { localStorage.setItem(soundKey, on ? 'on' : 'off'); } catch (err) { /* fine */ }
  };

  paint();
  toggles.forEach(btn => btn.addEventListener('click', () => {
    setEnabled(!sound.enabled);
    if (sound.enabled) sound.tap(0.8);
  }));

  if (slider) {
    slider.addEventListener('input', () => {
      sound.volume = Number(slider.value) / 100;
      if (!sound.enabled) setEnabled(true);
      else paint();
      try { localStorage.setItem(volumeKey, String(sound.volume)); } catch (err) { /* fine */ }
    });
    // a tap at the new level, once it's let go
    slider.addEventListener('change', () => { if (sound.enabled) sound.tap(0.8); });
  }

  // Hand the whole kit to anything else that wants it (the bowl and the fish).
  Portfolio.sound = sound;

})();
