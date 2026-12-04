(() => {
  const storageKey = 'portfolio-game-hard-hook';
  let earned = false;
  try { earned = localStorage.getItem(storageKey) === '1'; } catch {}

  // Outline of the reference hook: the point enters the lower mouth and
  // the shank slopes down to the eye on the outside.
  const hook = new Path2D('M-12 1 C-14 7 -13 12 -6 14 L-4 15 Q-7 11 -3 7 M0 0 Q4 7 6 16');
  const eye = new Path2D('M6 16 C4 16 5 23 8 23 C11 23 8 17 6 16Z');

  Portfolio.fishHook = {
    get earned() { return earned; },

    unlock() {
      earned = true;
      try { localStorage.setItem(storageKey, '1'); } catch {}
    },

    draw(ctx, side, length, height) {
      if (!earned) return;
      const facing = side === 'right' ? 1 : -1;
      const scale = length / 222;
      ctx.save();
      ctx.translate(facing * length * .48, height * .08);
      ctx.scale(facing * scale, scale);
      const steel = ctx.createLinearGradient(-15, 0, 10, 0);
      steel.addColorStop(0, '#b8b8b8');
      steel.addColorStop(.48, '#f0f0f0');
      steel.addColorStop(.72, '#999');
      steel.addColorStop(1, '#d0d0d0');
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 2.7;
      ctx.strokeStyle = '#545454';
      ctx.stroke(hook);
      ctx.stroke(eye);
      ctx.lineWidth = 1.45;
      ctx.strokeStyle = steel;
      ctx.stroke(hook);
      ctx.stroke(eye);
      ctx.restore();
    }
  };
})();
