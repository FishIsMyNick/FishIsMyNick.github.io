/* Game Mode: the entry buttons swap the page for another
   view, behind a band of water that sweeps across the screen. Left to right
   on the way in, right to left on the way out; the views change while the
   band covers the whole screen, so neither is ever seen half drawn. The
   game in the view is src/assets/game, built to its own game.js, which is
   fetched the first time it looks wanted; this starts and stops it. */

(() => {
  'use strict';

  const toggles = document.querySelectorAll('[data-game-toggle]');
  const phoneDialog = document.getElementById('game-phone-dialog');
  const compactTouch = matchMedia('(max-width: 46rem) and (pointer: coarse)');
  const layer  = document.getElementById('game-layer');
  const back   = document.getElementById('game-back');
  const sweep  = document.getElementById('sweep');
  const main   = document.getElementById('main');
  if (!toggles.length || !layer || !sweep) return;

  const get = (path, fallback) => window.Aquarium ? Aquarium.get(path, fallback) : fallback;
  const isOpen = () => !layer.hidden;
  const isPhone = () => Boolean(navigator.userAgentData?.mobile ||
    /iPhone|iPod|Android.*Mobile/i.test(navigator.userAgent) || compactTouch.matches);
  let running = false;
  let opener = null;

  /* The game, on demand: someone who never plays never downloads it. A plain
     script tag, so this works opened from disk as well. */
  let loading = null;

  function loadGame() {
    if (Portfolio.game) return Promise.resolve();
    if (!loading) {
      loading = new Promise((done, fail) => {
        const script = document.createElement('script');
        script.src = layer.dataset.gameScript;
        script.onload = done;
        script.onerror = () => { loading = null; fail(new Error('Could not load ' + script.src)); };
        document.head.appendChild(script);
      });
    }
    return loading;
  }

  function show(on) {
    layer.hidden = !on;
    document.body.classList.toggle('game-open', on);
    for (const toggle of toggles) toggle.setAttribute('aria-expanded', String(on));
    if (main) {
      main.inert = on;
      if (on) main.setAttribute('aria-hidden', 'true');
      else main.removeAttribute('aria-hidden');
    }
    const game = Portfolio.game;
    if (game) on ? game.enter() : game.leave();
  }

  /* The band is 160vw wide and leans by `sweep_angle`, so its edges stick
     out by tan(angle) × half the screen's height either side of its middle.
     It starts wholly off one side, covers the screen at its halfway point,
     and leaves wholly off the other. The two halves meet at the same speed:
     it gathers pace on the way in and loses it on the way out. */
  function cross(forward, swap) {
    const reduce = Portfolio.reduceMotion.matches;
    const time = Math.max(0, Number(get('game.sweep_time', 1.1))) * 1000;
    if (reduce || !time || typeof sweep.animate !== 'function') { swap(); return; }

    running = true;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const band = w * 1.6;
    const angle = Number(get('game.sweep_angle', 10));
    const lean = Math.abs(Math.tan(angle * Math.PI / 180)) * h / 2 + 2;
    const off = -band - lean;          // wholly off the left
    const on  = w + lean;              // wholly off the right
    const mid = (w - band) / 2;        // covering the screen
    const from = forward ? off : on;
    const to   = forward ? on : off;
    // the top edge leans the way it is going
    const at = x => ({ transform: `translateX(${x}px) skewX(${forward ? -angle : angle}deg)` });

    sweep.classList.add('is-running');
    const half = time / 2;
    // the woosh at its loudest as the band covers the screen
    const sound = Portfolio.sound;
    if (sound) {
      sound.warm();
      const peak = Number(get('sound.woosh_peak', 0.2)) * 1000;
      setTimeout(() => sound.woosh(), Math.max(0, half - peak));
    }
    sweep.animate([at(from), at(mid)], { duration: half, easing: 'cubic-bezier(.45, 0, .8, .45)', fill: 'forwards' })
      .finished.then(() => {
        swap();
        // it stays over the screen until the new view has been drawn
        return new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
      })
      .then(() => {
        return sweep.animate([at(mid), at(to)], { duration: half, easing: 'cubic-bezier(.2, .55, .55, 1)', fill: 'forwards' }).finished;
      })
      .finally(() => {
        sweep.getAnimations().forEach(a => a.cancel());
        sweep.classList.remove('is-running');
        running = false;
      });
  }

  let opening = false;

  function open(event) {
    if (isPhone()) {
      if (phoneDialog && !phoneDialog.open) phoneDialog.showModal();
      return;
    }
    if (running || opening || isOpen()) return;
    opener = event.currentTarget;
    opening = true;
    loadGame().then(() => {
      opening = false;
      cross(true, () => {
        show(true);
        const title = document.getElementById('game-title');
        if (title) title.focus({ preventScroll: true });
      });
    }).catch(err => {
      opening = false;
      console.error(err);
    });
  }

  function close() {
    if (running || !isOpen()) return;
    cross(false, () => {
      show(false);
      opener?.focus({ preventScroll: true });
    });
  }

  // Put gameplay keys back on the page after using an in-game control.
  document.addEventListener('click', event => {
    const control = event.target.closest?.('button, a, input, select, textarea, summary, [role="button"]');
    if (control && isOpen()) document.activeElement?.blur();
  });

  // a hover or a tab onto the button is enough to start fetching it
  const ready = () => { if (!isPhone()) loadGame().catch(() => {}); };
  for (const toggle of toggles) {
    toggle.hidden = false;
    toggle.addEventListener('click', open);
    toggle.addEventListener('pointerenter', ready, { once: true });
    toggle.addEventListener('focus', ready, { once: true });
  }
  if (back) back.addEventListener('click', close);

})();
