  // ------------------------------------------------------------- canvas --

  const view = { w: 0, h: 0, dpr: 1 };

  /* Rock is by far the dearest thing to paint, and it doesn't move: each
     piece of it is painted once onto a canvas of its own, then just stamped
     down every frame. These go when the screen changes size. */
  const baked = new Map();
  const shapes = new Map();

  /* A canvas to paint something big on, once. An ordinary one queues its
     drawing for the graphics card, where thousands of clipped shapes hold up
     every frame on the screen for a second or more, long after the script has
     moved on. This one is painted by the processor, there and then, and only
     goes to the card as a finished picture. */
  function softCanvas() {
    const c = document.createElement('canvas');
    c.getContext('2d', { willReadFrequently: true });
    return c;
  }

  // the painting is put off until it's needed: have it done now
  const paintNow = c => { c.getContext('2d').getImageData(0, 0, 1, 1); };

  function bake(key, cw, ch, paint, scale) {
    let c = baked.get(key);
    if (c) {
      baked.delete(key);
      baked.set(key, c);
    }
    if (!c) {
      c = paintOn(cw, ch, paint, softCanvas(), scale);
      paintNow(c);
      baked.set(key, c);
      if (baked.size > 64) baked.delete(baked.keys().next().value);
    }
    return c;
  }

  function shapeOf(key, make) {
    if (!shapes.has(key)) shapes.set(key, make());
    return shapes.get(key);
  }

  /* A place's rock: the screen and the stretch past each edge it runs on. */
  const OVERLAP = 90;

  function stampRock(key, paint) {
    const { w, h } = view;
    stampBaked(bakeRock(key, paint));
  }

  function stampBaked(rock) {
    ctx.drawImage(rock, -OVERLAP, -OVERLAP, view.w + OVERLAP * 2, view.h + OVERLAP * 2);
  }

  const ahead = [];
  const priorityPaint = [];
  const transitionPaint = [];
  let paintRequest = null;
  let paintCost = 4;
  const idlePaint = typeof window.requestIdleCallback === 'function';

  function nextPaintQueue() {
    if (transitionPaint.length) return transitionPaint;
    if (move) return null;
    return priorityPaint.length ? priorityPaint : ahead;
  }

  function schedulePaint() {
    if (paintRequest !== null || !running || !nextPaintQueue()?.length) return;
    const next = deadline => {
      paintRequest = null;
      if (!running) return;
      const queue = nextPaintQueue();
      // Run one job at a time. A timed-out job can proceed on a busy page
      // without releasing the entire queue into a single frame.
      try {
        if (queue?.length && (deadline.didTimeout || deadline.timeRemaining() >= paintCost)) runPaint(queue);
      } finally {
        schedulePaint();
      }
    };
    paintRequest = idlePaint
      ? window.requestIdleCallback(next, { timeout: move || priorityPaint.length ? 140 : 700 })
      : setTimeout(() => next({ didTimeout: true }), 50);
  }

  function runPaint(queue) {
    const started = performance.now();
    queue.shift()();
    paintCost = clamp(paintCost * 0.75 + (performance.now() - started) * 0.25, 1, 12);
  }

  function clearPaint() {
    if (paintRequest !== null) {
      if (idlePaint) window.cancelIdleCallback(paintRequest);
      else clearTimeout(paintRequest);
    }
    paintRequest = null;
    transitionPaint.length = priorityPaint.length = ahead.length = 0;
    paintCost = 4;
  }

  function paintAhead(...jobs) {
    ahead.push(...jobs);
    schedulePaint();
  }

  function paintNext(...jobs) {
    priorityPaint.unshift(...jobs);
    schedulePaint();
  }

  function paintForTransition(jobs) {
    transitionPaint.length = 0;
    transitionPaint.push(...jobs);
    if (paintRequest !== null) {
      if (idlePaint) window.cancelIdleCallback(paintRequest);
      else clearTimeout(paintRequest);
      paintRequest = null;
    }
    schedulePaint();
  }

  function paintAheadNow(ms) {
    const until = performance.now() + ms;
    while ((priorityPaint.length || ahead.length) && performance.now() < until) {
      runPaint(priorityPaint.length ? priorityPaint : ahead);
    }
  }

  function bakeRock(key, paint) {
    const { w, h } = view;
    return bake(key, w + OVERLAP * 2, h + OVERLAP * 2, () => {
      ctx.translate(OVERLAP, OVERLAP);
      paint();
    });
  }

  let canvasDpr = 1;
  let resolutionFrames = 0, slowFrames = 0;

  function setCanvasResolution(dpr) {
    canvasDpr = dpr;
    canvas.width = Math.round(view.w * dpr);
    canvas.height = Math.round(view.h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    resolutionFrames = slowFrames = 0;
  }

  function adjustCanvasResolution(adaptive, frameMs) {
    if (!adaptive) {
      if (canvasDpr !== view.dpr) setCanvasResolution(view.dpr);
      resolutionFrames = slowFrames = 0;
      return;
    }
    // Ignore suspended frames and leave isolated stalls out of the quality decision.
    if (!frameMs || frameMs > 150 || document.hidden) {
      resolutionFrames = slowFrames = 0;
      return;
    }
    if (canvasDpr <= 1) return;
    resolutionFrames++;
    if (frameMs > 19) slowFrames++;
    if (resolutionFrames < 36) return;
    if (slowFrames >= 12) setCanvasResolution(Math.max(1, canvasDpr * 0.8));
    resolutionFrames = slowFrames = 0;
  }

  function resize() {
    view.w = layer.clientWidth || window.innerWidth;
    view.h = layer.clientHeight || window.innerHeight;
    // sharp, up to a point: every pixel of it is painted every frame
    view.dpr = Math.min(window.devicePixelRatio || 1, 2,
                        Math.sqrt(num('max_pixels', 3700000) / (view.w * view.h)));
    const size = `${view.w}x${view.h}@${view.dpr}`;
    if (resize.size !== size) {
      resize.size = size;
      clearPaint();
      baked.clear();
      shapes.clear();
      near.clear();
    }
    setCanvasResolution(view.dpr);
    layer.style.setProperty('--gap', gapH() + 'px');
    // on the root: the corner buttons, outside the layer, sit in the rock too
    document.documentElement.style.setProperty('--rock', border() + 'px');
    document.documentElement.style.setProperty('--rock-top', borderTop() + 'px');
    fitPages();
    if (fish.x > view.w || fish.y > view.h) {
      fish.x = clamp(fish.x, 0, view.w);
      fish.y = clamp(fish.y, 0, view.h);
    }
  }
