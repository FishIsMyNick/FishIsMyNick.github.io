  // ------------------------------------------------------------- the API --

  /* The way back up from a details room: everything starts at once, and he
     hurries over to the mouth of the shaft as the room begins to go. */
  if (roomUp) roomUp.addEventListener('click', () => {
    if (scene !== 'room' || move) return;
    begin('rise', { kind: 'level', i: current, lv: makeLevel(current, here.returnSub) }, '', '', false, true);
  });

  /* What can come up next from `place`, ready before it does, so that nothing
     has to stop to be painted the first time it's seen: the tunnel and the
     first room beyond it and, in a level, the rest of that level. Never the
     whole game at once, which is seconds of work while he's trying to swim. */
  const near = new Set();
  const difficultyRow = $('game-difficulty-setting');
  const difficultyBar = $('game-difficulty');
  const difficultyButtons = difficultyBar.querySelectorAll('button');
  const canChangeDifficulty = () => running && !move && !fading &&
    (scene === 'start' || (scene === 'level' && level.won && level.titled && !level.review));

  function updateDifficultySetting() {
    const locked = !canChangeDifficulty();
    for (const button of difficultyButtons) {
      button.disabled = locked;
      button.setAttribute('aria-pressed', String(button.dataset.difficulty === difficultyKey));
    }
  }

  difficultyBar.addEventListener('click', event => {
    const key = event.target.closest('button')?.dataset.difficulty;
    if (canChangeDifficulty() && Object.hasOwn(difficulty.presets, key)) {
      if (difficultyKey !== key) near.clear();
      difficultyKey = key;
      paintNear(here);
      try { localStorage.setItem(difficultyStorage, key); } catch {}
    }
    updateDifficultySetting();
  });

  const damageInput = $('game-debug-damage');
  const damageSetting = $('game-debug-damage-setting');
  const damageValue = $('game-debug-damage-value');
  let debugDamage = 1;
  damageInput?.addEventListener('input', () => {
    debugDamage = Number(damageInput.value);
    damageValue.value = debugDamage + '×';
  });

  const levelSetting = $('game-debug-level-setting');
  const levelSelect = $('game-debug-level');
  if (levelSelect) {
    levelSelect.add(new Option('Game start', 'start'));
    levels.forEach((world, i) => {
      const group = document.createElement('optgroup');
      group.label = world.title;
      subsOf(i).forEach((sub, n) => {
        const number = n + (isReview(i, 0) ? 0 : 1);
        const name = 'Level ' + world.number + '.' + number;
        group.append(new Option(name, i + ':' + n));
      });
      group.append(new Option('Project details room', i + ':details'));
      levelSelect.append(group);
    });
    $('game-debug-load').addEventListener('click', () => {
      if (!running || !inSettings || fading) return;
      const [world, sub] = levelSelect.value.split(':');
      const i = Number(world), n = Number(sub);
      sound()?.visionAmbience?.(false);
      sound()?.orbReveal?.(false);
      move = null;
      emptyRoom();
      bubbles.length = 0;
      let to = { kind: 'start' };
      if (world !== 'start') {
        if (sub === 'details') {
          fillRoom(i);
          to = { kind: 'room', i, returnSub: sub === 'details' ? 0 : n - 1 };
        } else {
          if (isReview(i, n)) reviewScenario = 0;
          to = { kind: 'level', i, lv: makeLevel(i, n, isReview(i, n), true) };
        }
      }
      arrive(to);
      Object.assign(fish, entry(to, 'left'), { vx: 0, vy: 0, facing: 1, flip: 1, dash: null, cool: 0 });
      brain.goTo = brain.target = brain.hovered = brain.roll = null;
      $('settings-toggle').click();
    });
  }

  function roomPaintJobs(i, n) {
    if (!levels[i]) return [];
    const sub = subsOf(i)[n];
    return sub ? mechanicOf(i, n).ahead?.(i, n, sub) ?? [] : [];
  }

  function warmCover(i) {
    const key = `cover:${i}`;
    if (near.has(key)) return;
    near.add(key);
    const img = pages[i]?.querySelector('img');
    const ready = img?.decode ? img.decode() : Promise.resolve();
    ready.catch(() => {}).then(() => { if (running) paintAhead(() => bakePage(i)); });
  }

  function warmNextRoom(place) {
    if (place.kind !== 'level') return;
    const { i, n } = place.lv;
    warmCover(i);
    const key = `next:${i}:${n}`;
    if (near.has(key)) return;
    near.add(key);
    paintNext(...roomPaintJobs(i, n + 1));
  }

  function warmTransition(transition) {
    const { from, to, across, length, fork } = transition;
    const jobs = [() => bakePassage(across, length, fork?.width ?? (across ? gapH() : holeW()), fork ? view.h : 0)];
    for (const place of [to, from]) {
      if (place.kind === 'room') {
        const hasBar = roomSize.most > 0;
        jobs.push(() => bakeRoom(place.i, hasBar), () => bakeRoomShade(place.i));
      } else if (place.kind === 'level') {
        const lv = place.lv;
        const mechanic = mechanicOf(lv.i, lv.n);
        const own = typeof mechanic.drawsOwnFrame === 'function' ? mechanic.drawsOwnFrame(lv) : mechanic.drawsOwnFrame;
        if (!own || (lv.won && !mechanic.keepFrame?.(lv))) jobs.push(() => bakeLevel(lv));
        if (lv.stream && !lv.won && lv.stream.stage === lv.stream.durations.length) {
          jobs.push(() => bakeLevel({ i: lv.i, n: lv.n, titled: true, gone: { right: false, bottom: false } }));
        }
      }
    }
    paintForTransition(jobs);
  }

  function paintNear(place) {
    if (place.kind === 'room') return;
    const key = place.kind === 'level' ? place.i : -1;
    if (near.has(key)) return;
    near.add(key);
    const tunnel = Math.round(view.w * Math.max(1.2, num('tunnel_length', 2.2)));
    const shaft = Math.round(view.h * Math.max(1.2, num('shaft_length', 1.6)));
    const entered = (i) => {
      const n = lastSub(i);
      const state = (right, bottom) => () => bakeLevel({ i, n, titled: true, gone: { right, bottom } });
      return [
        state(false, false), state(true, false), state(true, true),
        () => bakePassage(false, shaft, holeW())
      ];
    };
    const next = key + 1;
    paintAhead(
      () => bakePassage(true, tunnel, gapH()),
      ...(key >= 0 ? entered(key) : []),
      ...roomPaintJobs(next, 0)
    );
  }

  /* The room starts over: its crate back, its walls whole, him at the way
     in. Other levels keep what's been done in them. */
  function resetLevel() {
    sound()?.visionAmbience?.(false);
    sound()?.orbReveal?.(false);
    activeHint = null;
    const n = level.review ? 0 : level.n;
    if (!level.review) {
      beaten[current] = false;
      if (cleared[current]) cleared[current][n] = false;
    }
    bubbles.length = 0;
    const to = { kind: 'level', i: current, n, lv: makeLevel(current, n) };
    arrive(to);
    const at = entry(to, 'left');
    fish.x = at.x;
    fish.y = at.y;
    fish.vx = fish.vy = 0;
    fish.dash = null;
    fish.cool = 0;
    fish.facing = 1;
  }

  /* Out to black, everything held still; the level is put back while nothing
     can be seen; and in again. */
  let fadeTimer = 0;

  function setFade(on, seconds) {
    if (!fadeEl) return;
    fadeEl.style.transitionDuration = seconds + 's';
    fadeEl.classList.toggle('is-on', on);
  }

  function fadeReset(scenario = reviewScenario) {
    if (scene !== 'level' || move || fading) return;
    const time = Math.max(0, num('reset_fade', 0.4));
    fading = true;
    setFade(true, time);
    if (sound()) sound().bubble(1);
    fadeTimer = setTimeout(() => {
      if (!running) return;
      reviewScenario = scenario;
      resetLevel();
      fading = false;
      setFade(false, time);
    }, time * 1000);
  }

  resetBtn?.addEventListener('click', () => fadeReset());
  deathRetry.addEventListener('click', () => fadeReset());

  /* Dragging the stone, pressing the groove (the stone jumps there and can
     be dragged on) and the wheel over it. Pointer moves stop here, so he
     doesn't swim at the wall while it's being used. */
  let barHot = false;
  if (roomBar) {
    let grab = null;
    const scrollTo = y => {
      const bar = barPlace();
      if (bar) room.scrollTop = (y - grab - bar.y0) / Math.max(1, bar.len - bar.size) * bar.most;
    };
    roomBar.addEventListener('pointerdown', event => {
      const bar = barPlace();
      if (!bar || event.button > 0) return;
      const inside = event.clientY >= bar.y && event.clientY <= bar.y + bar.size;
      grab = inside ? event.clientY - bar.y : bar.size / 2;
      roomBar.setPointerCapture(event.pointerId);
      roomBar.classList.add('is-held');
      scrollTo(event.clientY);
    });
    roomBar.addEventListener('pointermove', event => {
      event.stopPropagation();
      if (grab !== null) scrollTo(event.clientY);
    });
    const letGo = () => { grab = null; roomBar.classList.remove('is-held'); barHot = roomBar.matches(':hover'); };
    roomBar.addEventListener('pointerup', letGo);
    roomBar.addEventListener('pointercancel', letGo);
    roomBar.addEventListener('pointerenter', () => { barHot = true; });
    roomBar.addEventListener('pointerleave', () => { if (grab === null) barHot = false; });
    roomBar.addEventListener('wheel', event => { room.scrollTop += event.deltaY; }, { passive: true });
  }

  window.addEventListener('resize', () => {
    if (!running) return;
    resize();
    paintNear(here);
    warmNextRoom(here);
    if (move) warmTransition(move);
    stones.forEach((seed, el) => stoneBehind(el, seed));
  });

  Portfolio.game = {
    /* The view has just been shown: start from the beginning. */
    enter() {
      if (running) return;
      running = true;
      difficultyRow.hidden = false;
      if (damageSetting) {
        damageSetting.hidden = false;
        damageInput.value = debugDamage = 1;
        if (levelSetting) levelSetting.hidden = false;
        damageValue.value = '1×';
      }
      resize();
      reviewInvulnerable = false;
      seenHints.clear();
      activeHint = null;
      beaten.length = 0;
      hardCleared.length = 0;
      cleared.length = 0;
      bubbles.length = 0;
      for (const key of Object.keys(kept)) delete kept[key];
      near.clear();
      fish.size = 1;
      move = null;
      current = 0;
      arrive({ kind: 'start' });
      // in the middle of the screen, below the story and the hints
      const row = $('game-start-row');
      const under = row ? row.getBoundingClientRect().bottom : view.h * 0.7;
      fish.x = view.w / 2;
      fish.y = clamp(under + halfH() + 24, halfH() + 10, view.h - halfH() - 10);
      fish.vx = 0; fish.vy = 0;
      fish.facing = 1; fish.flip = 1;
      last = 0;
      // the band is over the screen and will wait for this: the first frame
      // and what the first room needs are painted while nobody can see
      paintAheadNow(num('paint_under_sweep', 0.6) * 1000);
      frame(performance.now());
    },

    /* Pause the current scene while the settings panel is open. */
    settings(open) {
      inSettings = open;
      layer.classList.toggle('game-settings-open', open);
      if (open) updateDifficultySetting();
      paused = open && running;
      sound()?.pauseOrb?.(paused);
      if (open) { keys.clear(); pointer.down = null; sound()?.visionAmbience?.(false); }
      if (open) stoneBehind($('settings'), 23);
    },

    /* A mechanic, from its own file: see 07-mechanics.js. */
    mechanic(name, make) { mechanics[name] = make(engineForMechanics); },

    /* Where things stand, for the console. */
    peek: () => ({ scene, current, fish: { ...fish }, level, beaten: beaten.slice(), cleared: cleared.map(c => c.slice()) }),

    /* The view is going: stop, and give back anything borrowed. */
    leave() {
      difficultyRow.hidden = true;
      if (damageSetting) damageSetting.hidden = true;
      if (levelSetting) levelSetting.hidden = true;
      sound()?.visionAmbience?.(false);
      sound()?.orbReveal?.(false);
      running = false;
      showHookAchievement = false;
      hookAchievement.close();
      cancelAnimationFrame(raf);
      clearPaint();
      for (const mechanic of Object.values(mechanics)) mechanic.release?.();
      clearTimeout(fadeTimer);
      fading = false;
      inSettings = paused = false;
      layer.classList.remove('game-settings-open');
      sound()?.pauseOrb?.(false);
      setFade(false, 0);
      updateReviewControls();
      emptyRoom();
      keys.clear();
      pointer.down = null;
    }
  };
