  // ---------------------------------------------------------------- frame --

  function revealDeath(room, now) {
    if (room.deathRevealAt === null) return true;
    const fade = Math.max(0, num('reset_fade', 0.4));
    const seconds = Portfolio.reduceMotion.matches ? 0 : fade;
    if (room.deathRevealAt === undefined) {
      room.deathRevealAt = now + seconds * 1000;
      fading = true;
      setFade(true, seconds);
    }
    if (now < room.deathRevealAt) return false;
    room.deathRevealAt = null;
    fading = false;
    setFade(false, seconds);
    return true;
  }

  function frame(now) {
    if (!running) return;
    updateReviewControls();
    if (showHookAchievement) {
      showHookAchievement = false;
      keys.clear();
      pointer.down = null;
      hookAchievement.showModal();
    }
    if (paused || hookAchievement.open) {
      last = 0;
      raf = requestAnimationFrame(frame);
      return;
    }
    const frameMs = last ? now - last : 0;
    const dt = last ? Math.min(frameMs / 1000, 0.05) : 0.016;
    last = now;
    clock += dt;

    let wantLen = level && mechanicOf(level.i, level.n).freeFishLength?.(level);
    const held = holder();
    if (held) {
      const stats = level.world3Stats;
      if (stats) {
        const phase = (level.flight ?? level.cave ?? level.octopus).phase;
        if (phase !== 'failed') stats.timePlayed += dt;
      }
      const to = held.steer(level, dt, held.continuous ? keyDir() : undefined);
      wantLen = to.len;
      holdFish(to, dt);
    } else if (!move && !fading) {
      swim(dt);
      collide();
      exits();
    }
    const wantSize = wantLen ? Math.min(1, wantLen / fullLen()) : 1;
    fish.size += (wantSize - fish.size) * (1 - Math.exp(-6 * dt));

    const mechanic = level && mechanicOf(level.i, level.n);
    adjustCanvasResolution(!move && !fading && mechanic?.adaptiveResolution?.(level), frameMs);
    const { w, h } = view;
    ctx.clearRect(0, 0, w, h);

    if (move) {
      drawMove(dt);
    } else {
      const death = scene === 'level' && mechanic?.showDeath?.(level) && revealDeath(level, now);
      if (death) {
        water(0.05, 0.3, tintOf(level.i));
        layout([{ place: here, ox: 0, oy: 0 }], true);
        const y = Math.max(40, (h - deathResults.offsetHeight) / 2 - 37);
        drawFish(w / 2, y, 0, 1, Math.min(100, w * 0.15), 'halo');
      } else {
        drawPlace(here, 0, 0, dt);
        layout([{ place: here, ox: 0, oy: 0 }]);
        drawFree(dt);
        if (mechanic) {
          mechanic.foreground?.(level);
          if (mechanic.crosshair?.(level)) mechanic.drawCursor();
        }
      }
    }

    raf = requestAnimationFrame(frame);
  }
