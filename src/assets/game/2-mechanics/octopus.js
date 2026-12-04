/* World 3's final encounter. Physics and art share arena coordinates. */
Portfolio.game.mechanic('octopus', game => {
  const W = 1100, H = 620, fishLength = 82;
  const perchDrop = 52, fallenDrop = perchDrop + 24;
  const boss = { x: 875, y: 263 + perchDrop };
  const chest = { x: 850, y: 382 };
  const inkVent = { x: 832, y: 326 };
  const arenaPalette = [[0, '#071522'], [0.56, '#153344'], [0.74, '#205064'], [1, '#0a1c2a']];
  const exitX = W - 42, breakTime = 0.7, revealDelay = 1, riseTime = 2;
  const beamAt = 9, beamTime = 1, slashTime = 0.34;
  const inkSplashTime = 10;
  const squashAt = 4.44; // Seconds from the start of stretch-squash.mp3.
  // Cross the mantle, the lower body and the arms in separate strokes.
  const slashPaths = [
    { a: { x: 675, y: 237 }, b: { x: 1037, y: 397 }, streakStart: 0, streakEnd: 1 },
    { a: { x: 1060, y: 456 }, b: { x: 663, y: 390 }, streakStart: 0, streakEnd: 1 },
    { a: { x: 808, y: 560 }, b: { x: 665, y: 325 }, streakStart: 0, streakEnd: 1 }
  ];
  const vanishTime = 2, emergeTime = 1, sneakLunge = 0.20, sneakCurl = 0.40, sneakFade = 0.42;
  // Length and heading changes along each relaxed arm: sweep, S-bend, tip curl.
  const idleArms = [
    [205, 0.27, -0.44, 1.55],
    [244, 0.12, -0.44, 1.62],
    [246, 0.22, -0.51, 1.48],
    [205, 0.24, -0.49, 1.59],
    [166, 0.19, 0.49, -1.38],
    [198, -0.05, 0.54, -1.51],
    [166, -0.14, 0.49, -1.73],
    [125, -0.22, 0.39, -1.66]
  ];
  const armSamples = 36;
  const mountLimit = Math.PI / 6;
  const mounts = [
    { x: 806, y: 320, radius: 15, normal: 2.84 },
    { x: 786, y: 325, radius: 18, normal: 2.69 },
    { x: 807, y: 338, radius: 17, normal: 2.24 },
    { x: 832, y: 344, radius: 18, normal: 1.93 },
    { x: 853, y: 343, radius: 18, normal: 1.45 },
    { x: 870, y: 332, radius: 18, normal: 0.94 },
    { x: 869, y: 338, radius: 14, normal: 0.80 },
    { x: 884, y: 319, radius: 13, normal: 0.81 }
  ];
  const backArms = [0, 6, 7];
  const frontArms = [1, 2, 3, 4, 5];
  const opening = [
    ['Octopus', 'The Orb is finally complete.'],
    ['Fish', 'Then I arrived just in time.'],
    ['Octopus', 'Indeed. Just in time to witness the dawn of a new era.']
  ];
  const farewell = [
    ['Octopus', '*Cough cough* Im…possible…'],
    ['Octopus', 'How could you, a small Fish, defeat me, a giant Octopus in a big pond, with bigger ideas…'],
    ['Fish', 'Guess my ideas were even bigger… and so was my blade.'],
    ['Octopus', "You're a fool Fish! You don't know the Orb's powers! You'll never be able to use its full potential.", true],
    ['Fish', 'Maybe that was for the best the whole time. No single fish should hold this much power.', true],
    ['Octopus', 'You will lead the world into ruin! In the end you will see… the Orb was… the key to…'],
    ['Fish', '…'],
    ['Fish', 'Requiescat in pace.'],
    ['Fish', "Now let's see what this Orb is all about…"]
  ];
  const lineTime = 4, visionPause = 2, visionFade = 2, returnFade = 0.65;
  const visionEnd = visionPause + lineTime * farewell.length;
  const { clamp, lerp, rand } = game;
  const smooth = t => (t = clamp(t, 0, 1), t * t * (3 - 2 * t));
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const point = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });

  function segmentDistance(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    return distance(p, point(a, b, t));
  }

  function setup(room) {
    const tuning = room.balance.octopus;
    room.octopus = {
      phase: room.review ? 'play' : 'arrival', age: 0, time: 0, hp: tuning.player_health, bossHp: tuning.boss_health, tuning,
      stats: game.world3Stats(room),
      fish: { x: room.review ? 183 : 35, y: H / 2, vx: 0, vy: 0, facing: 1, angle: 0 },
      shots: [], ink: [], inkSplashes: [], blood: [], cuts: [], chunks: [], attack: null, pattern: 0,
      nextAttack: room.review ? 1 : Infinity, nextShot: 0, nextDash: 0, hurtUntil: 0
    };
  }

  function phase(run, value) {
    run.phase = value;
    run.age = 0;
    run.dash = null;
    if (value === 'farewell') {
      run.blood.length = 0;
      run.inkSplashes.length = 0;
    }
    if (value !== 'play') run.fish.vx = run.fish.vy = 0;
  }

  const openingDuration = line => clamp(1.6 + line[1].length / 21, 2.2, 7);

  function dialogue(run, lines) {
    let age = run.age;
    for (const line of lines) {
      const duration = openingDuration(line);
      if (age < duration) return line;
      age -= duration;
    }
    return null;
  }

  function hurt(run, amount, from) {
    if (run.time < run.hurtUntil) return;
    run.stats.damageTaken += Math.min(run.hp, amount);
    run.hp = Math.max(0, run.hp - amount);
    run.hurtUntil = run.time + 0.55;
    const angle = Math.atan2(run.fish.y - from.y, run.fish.x - from.x);
    run.knock = { angle, until: run.time + 0.23 };
    direction(run.fish, Math.atan2(-Math.sin(run.fish.angle), -Math.cos(run.fish.angle)));
    run.dash = null;
    game.sound()?.thump?.();
    if (!run.hp) phase(run, 'failed');
  }

  function damageBoss(run, a, b, amount, radius, slash = false) {
    if (run.attack?.kind === 'sneak' && run.attack.veil >= vanishTime) return false;
    const attack = run.attack;
    const weak = attack?.stuck && weakPoints(attack).find(p => segmentDistance(p, a, b) < radius + 18);
    if (weak) {
      weak.spot.hit = true;
      const heading = Math.atan2(b.y - a.y, b.x - a.x);
      run.blood.push({ ...weak, at: run.time, drops: Array.from({ length: 36 }, () => {
        const angle = heading + rand(-1.15, 1.15);
        const speed = rand(45, 245);
        return { vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, r: rand(2.5, 8) };
      }) });
    }
    const center = { x: boss.x + bodyOffset(attack), y: boss.y };
    if (!weak && segmentDistance(center, a, b) > 76 + radius) return false;
    const damage = Math.min(run.bossHp, game.playerDamage(amount * (weak ? run.tuning.weak_spot_multiplier : 1)));
    run.bossHp -= damage;
    run.stats.damageDealt += damage;
    run.flash = run.time + 0.14;
    if (slash) game.sound()?.swordSlash?.(0.95);
    else game.sound()?.combatHit?.(weak ? 0.95 : 0.6);
    if (!run.bossHp) {
      run.stats.enemiesKilled++;
      run.ink = [];
      run.shots = [];
      run.attack = null;
      phase(run, 'warp');
    }
    return true;
  }

  function tap(room, x, y) {
    const run = room.octopus;
    if (run.phase !== 'play' || run.time < run.nextShot) return;
    const fish = run.fish;
    const angle = Math.atan2(y * H / game.view.h - fish.y, x * W / game.view.w - fish.x);
    run.nextShot = run.time + run.tuning.bubble_interval;
    run.shots.push({ x: fish.x, y: fish.y, angle });
    game.sound()?.bubble(0.65);
  }

  function action(room, key) {
    if (key !== ' ') return false;
    const run = room.octopus;
    if (run.phase === 'intro') {
      let end = 0;
      for (const line of opening) {
        end += openingDuration(line);
        if (run.age < end) {
          run.age = end + 0.001;
          break;
        }
      }
      return true;
    }
    if (run.phase === 'farewell') {
      const index = Math.max(-1, Math.floor((run.age - visionPause) / lineTime));
      if (run.age < visionEnd) run.age = visionPause + (index + 1) * lineTime;
      return true;
    }
    if (run.phase === 'slice' && !run.cut) {
      const path = slashPaths[run.cuts.length];
      const origin = { x: run.fish.x, y: run.fish.y };
      const lead = clamp(distance(origin, path.a) / 1600, 0.10, 0.32);
      run.cut = { ...path, origin, lead, age: 0 };
    }
    if (['play', 'chest', 'exit'].includes(run.phase) && run.time >= run.nextDash) {
      const [dx, dy] = game.keyDir();
      run.dash = { angle: dx || dy ? Math.atan2(dy, dx) : run.fish.angle, until: run.time + 0.28, hit: false };
      run.nextDash = run.time + 0.52;
    }
    return true;
  }

  function direction(fish, angle) {
    fish.angle = Math.atan2(Math.sin(angle), Math.cos(angle));
    fish.facing = Math.cos(angle) < 0 ? -1 : 1;
  }

  function turnFish(fish, angle, dt) {
    const change = Math.atan2(Math.sin(angle - fish.angle), Math.cos(angle - fish.angle));
    direction(fish, fish.angle + clamp(change, -13 * dt, 13 * dt));
  }

  function swim(run, dt, [dx, dy], open = false) {
    const fish = run.fish;
    const before = { x: fish.x, y: fish.y, angle: fish.angle, facing: fish.facing };
    const knock = run.knock?.until > run.time ? run.knock : null;
    const dash = run.dash?.until > run.time ? run.dash : null;
    if (knock || dash) {
      const { angle } = knock || dash;
      const speed = knock ? 467.5 : run.tuning.dash_speed;
      fish.vx = Math.cos(angle) * speed;
      fish.vy = Math.sin(angle) * speed;
      turnFish(fish, knock ? fish.angle : angle, dt);
    } else {
      const recoil = run.recoilUntil > run.time;
      if (recoil) [dx, dy] = [0, 0];
      const ease = 1 - Math.exp(-(recoil ? 5.8 : dx || dy ? 8 : 4.8) * dt);
      fish.vx = lerp(fish.vx, dx * run.tuning.swim_speed, ease);
      fish.vy = lerp(fish.vy, dy * run.tuning.swim_speed, ease);
      const speed = Math.hypot(fish.vx, fish.vy);
      if (speed > 16) turnFish(fish, Math.atan2(fish.vy, fish.vx), dt);
    }
    if (arenaContact(fish, open) && !arenaContact(before, open)) {
      fish.angle = before.angle;
      fish.facing = before.facing;
    }
    const hit = moveInArena(fish, { x: fish.x + fish.vx * dt, y: fish.y + fish.vy * dt }, open, !!dash);
    if (dash && run.phase === 'chest' && hitsChestLid(before, fish)) {
      openChest(run, fish, dash.angle);
      return;
    }
    if (hit) {
      if (dash) {
        if (game.rebound(fish, hit.x, hit.y)) run.recoilUntil = run.time + 0.24;
      } else {
        const into = Math.min(0, fish.vx * hit.x + fish.vy * hit.y);
        fish.vx -= hit.x * into;
        fish.vy -= hit.y * into;
      }
    }
    if (dash && !dash.hit && run.phase === 'play') dash.hit = damageBoss(run, before, fish, run.tuning.dash_damage, 20, true);
  }

  function hitsChestLid(before, fish) {
    // Sweep the fish's hull against the lid above the stone ledge.
    const { aspect } = arenaLayout(false);
    const lid = { x: chest.x + 5, y: chest.y - 23 };
    const radiusX = 55 + collisionRadius;
    const radiusY = 12 + collisionRadius * aspect;
    const hullPoint = (pose, offset) => {
      const heading = Math.atan2(Math.sin(pose.angle) / aspect, Math.cos(pose.angle));
      return {
        x: (pose.x + Math.cos(heading) * offset - lid.x) / radiusX,
        y: (pose.y + Math.sin(heading) * offset * aspect - lid.y) / radiusY
      };
    };
    return [-20, 0, 20].some(offset =>
      segmentDistance({ x: 0, y: 0 }, hullPoint(before, offset), hullPoint(fish, offset)) <= 1);
  }

  function openChest(run, fish, angle) {
    phase(run, 'opening');
    fish.vx = Math.cos(angle) * 880;
    fish.vy = Math.sin(angle) * 880;
    game.rebound(fish, -Math.cos(angle), -Math.sin(angle));
    run.recoilUntil = run.time + 0.27;
    run.lidPieces = Array.from({ length: 20 }, (_, index) => ({
      x: rand(-46, 52), y: rand(-31, -12), vx: rand(-195, 195), vy: rand(-225, -60),
      size: rand(3, 14), spin: rand(-9, 9), metal: index % 5 === 0
    }));
    game.sound()?.woodBreak?.();
  }

  function watchOrb(run, dt, keys) {
    swim(run, dt, keys);
    const fish = run.fish;
    if (!keys[0] && !keys[1] && run.time >= (run.recoilUntil ?? 0)) {
      const rise = run.phase === 'opening' ? 0 : run.phase === 'orb' ? smooth(run.age / riseTime) : 1;
      steerInArena(fish, fish, Math.atan2(chest.y - 143 * rise - fish.y, chest.x - fish.x), dt);
    }
  }

  function armRoot(index) {
    return mounts[index];
  }

  function weakPoints(attack) {
    return attack.spots?.filter(spot => !spot.hit)
      .map(spot => ({ ...attackArmPoint(attack, spot.t), spot })) ?? [];
  }

  function restingArm(index, time, limp = 0) {
    const root = armRoot(index);
    const [length, sweep, bend, curl] = idleArms[index];
    const points = [root];
    const step = length / armSamples;
    let { x, y } = root;
    for (let i = 0; i < armSamples; i++) {
      const t = (i + 0.5) / armSamples;
      const sway = Math.sin(time * 1.85 - t * 4.8 + index * 0.66) * Math.sin(Math.PI * t) * 0.16;
      const heading = root.normal + (sweep * Math.sin(Math.PI * t) + bend * Math.sin(2 * Math.PI * t)
        + curl * smooth((t - 0.54) / 0.46) + sway) * (1 - limp * 0.70);
      const settled = lerp(heading, Math.PI / 2, limp * smooth(t) * 0.55);
      x += Math.cos(settled) * step;
      y += Math.sin(settled) * step;
      points.push({ x, y });
    }
    return points;
  }

  function sampleArm(points, t) {
    const sample = t * (points.length - 1);
    const i = Math.min(points.length - 2, Math.floor(sample));
    return point(points[i], points[i + 1], sample - i);
  }

  function attackArmPoint(attack, t) {
    let strike = armPoint(attack.root, attack.tip, t, attack.bend);
    if (attack.wallGrip && t > 0.79) {
      const tip = attack.tip;
      const flat = { x: tip.x, y: tip.y + (1 - t) * attack.wallDirection * 300 };
      strike = point(strike, flat, attack.wallGrip * smooth((t - 0.79) / 0.16));
    }
    return attack.relax ? point(strike, sampleArm(attack.rest, t), attack.relax) : strike;
  }

  const bodyStrain = attack => attack?.stuck ? Math.sin(attack.age * 15) : 0;
  const bodyOffset = attack => bodyStrain(attack) * 12 + (attack?.recoil ?? 0);
  const perchY = (time, strain = 0) => perchDrop + Math.sin(time * 1.7) * 5 + strain * 5;

  function valvePose({ attack, tuning }) {
    const sinceShot = attack?.age - (attack?.lastFire ?? -Infinity);
    const beforeShot = 0.43 + (attack?.index ?? 0) * tuning.ink_interval - (attack?.age ?? 0);
    const release = attack?.kind === 'ink' ? 1 - smooth(sinceShot / 0.14) : 0;
    const charge = attack?.kind === 'ink' && attack.index < attack.count
      ? smooth(1 - beforeShot / 0.15) * (1 - release) : 0;
    return { length: 1 - charge * 0.70 + release * 1.02, width: 1 + charge * 0.95 - release * 0.64, release };
  }

  function attackStep(run, dt) {
    if (!run.attack && run.time >= run.nextAttack) {
      const kind = ['slap', 'ink', 'sneak', 'ink'][run.pattern++ % 4];
      const count = kind === 'slap' ? run.tuning.slap_count
        : kind === 'sneak' ? Math.floor(rand(run.tuning.sneak_min, run.tuning.sneak_max + 1)) : run.tuning.ink_burst;
      run.attack = { kind, index: 0, age: 0, veil: 0, count };
    }
    const attack = run.attack;
    if (!attack) return;
    if (attack.kind === 'sneak') {
      sneakStep(run, attack, dt);
      return;
    }
    attack.age += dt;
    if (attack.kind === 'ink') {
      if (attack.age >= 0.43 + attack.index * run.tuning.ink_interval && attack.index < attack.count) {
        attack.lastFire = attack.age;
        const origin = { x: inkVent.x + 37 - 43 * valvePose(run).length, y: inkVent.y + perchY(run.time) };
        const angle = Math.atan2(run.fish.y - origin.y, run.fish.x - origin.x);
        run.ink.push({ ...origin, angle });
        game.sound()?.bloop?.(rand(0.75, 1), rand(0.85, 1.2));
        attack.index++;
      }
      if (attack.age > 0.83 + (attack.count - 1) * run.tuning.ink_interval) finishAttack(run);
      return;
    }

    const wind = 1;
    if (attack.age >= wind && attack.age - dt < wind) {
      game.sound()?.woosh?.(rand(0.8, 1.2), rand(0.85, 1.2));
    }
    if (attack.age < wind || !attack.target) attack.target = { x: run.fish.x, y: run.fish.y };
    const lastSlap = attack.index === attack.count - 1;
    const armIndex = attack.index % mounts.length;
    if (lastSlap) attack.target = { x: 45, y: clamp(attack.target.y, 190, 445) };
    const contactAt = wind + 0.20;
    const thrust = smooth((attack.age - wind) / 0.20);
    const retractAt = lastSlap ? attack.retractAt ?? Infinity : contactAt;
    attack.stuck = lastSlap && attack.age >= contactAt && attack.age < retractAt;
    if (attack.stuck && !attack.spots) {
      attack.wallDirection = attack.target.y < 320 ? 1 : -1;
      attack.spots = [rand(0.43, 0.55), rand(0.62, 0.73), rand(0.81, 0.92)].map(t => ({ t, hit: false }));
      attack.retractAt = attack.age + squashAt;
      game.sound()?.stretchSquash?.();
    }
    const releaseAge = attack.age - retractAt;
    attack.wallGrip = attack.spots ? 1 - smooth(releaseAge / 0.10) : 0;
    const recoil = clamp(releaseAge / 0.48, 0, 1);
    attack.recoil = lastSlap ? 88 * Math.sin(Math.PI * recoil) * (1 - recoil) : 0;
    const strain = bodyStrain(attack);
    const offset = bodyOffset(attack);
    const drift = perchY(run.time, strain);
    const root = armRoot(armIndex);
    attack.root = { ...root, x: root.x + offset, y: root.y + drift };
    attack.rest = restingArm(armIndex, run.time).map(p => ({ x: p.x + offset, y: p.y + drift }));
    const rest = attack.rest.at(-1);
    const raised = { x: root.x + (rest.x - root.x) * 0.65, y: root.y - 130 };
    const returnProgress = lastSlap
      ? 1 - (1 - clamp(releaseAge / 0.31, 0, 1)) ** 3
      : smooth(releaseAge);
    const windProgress = smooth(attack.age / wind);
    attack.tip = attack.age < wind ? point(rest, raised, windProgress)
      : attack.age < retractAt ? point(raised, attack.target, thrust)
      : point(attack.target, rest, returnProgress);
    attack.relax = attack.age < wind ? 1 - windProgress : returnProgress;
    attack.bend = attack.stuck ? strain * 24 : lerp(-44, 0, thrust);
    const spine = [0, 0.25, 0.5, 0.75, 1].map(t => attackArmPoint(attack, t));
    if (!attack.hit && thrust > 0 && attack.age < wind + 0.23 &&
        spine.some((p, i) => i > 0 && segmentDistance(run.fish, spine[i - 1], p) < 34)) {
      attack.hit = true;
      hurt(run, run.tuning.slap_damage, attack.root);
    }
    if (attack.age >= retractAt + 1) {
      attack.index++;
      attack.age = 0;
      attack.root = attack.tip = attack.target = null;
      attack.hit = attack.stuck = false;
      if (attack.index === attack.count) finishAttack(run);
    }
  }

  function sneakStep(run, attack, dt) {
    if (attack.returning) {
      attack.veil = Math.max(0, attack.veil - dt);
      if (attack.veil === 0) finishAttack(run);
      return;
    }
    if (attack.veil < vanishTime) {
      attack.veil = Math.min(vanishTime, attack.veil + dt);
      return;
    }
    if (!attack.root) {
      const { x, y } = run.fish;
      const side = x < W / 2 ? 1 : -1;
      attack.root = { x: clamp(x + side * rand(165, 310), 115, W - 115),
        y: clamp(y + rand(-180, 180), 105, H - 115) };
    }
    attack.age += dt;
    const t = attack.age;
    const curlAt = emergeTime + sneakLunge, fadeAt = curlAt + sneakCurl;
    if (t >= emergeTime && t - dt < emergeTime) {
      game.sound()?.woosh?.(rand(0.8, 1.2), rand(0.85, 1.2));
    }
    if (t < emergeTime || !attack.target) attack.target = { x: run.fish.x, y: run.fish.y };
    const angle = Math.atan2(attack.target.y - attack.root.y, attack.target.x - attack.root.x);
    const curledPoint = { x: attack.root.x + Math.cos(angle) * 113, y: attack.root.y + Math.sin(angle) * 113 };
    const shoot = smooth((t - emergeTime) / sneakLunge);
    const retract = smooth((t - curlAt) / sneakCurl);
    const vanish = smooth((t - fadeAt) / sneakFade);
    const emerge = clamp(t / emergeTime, 0, 1);
    const growth = t < emergeTime ? smooth(emerge) : 1 - vanish;
    attack.opacity = t < emergeTime ? Math.sqrt(emerge) : 1 - vanish;
    attack.coil = t < emergeTime ? 1 : t < curlAt ? 1 - shoot : retract;
    attack.coilSize = 57 * growth;
    const extended = point(curledPoint, attack.target, shoot * (1 - retract));
    attack.tip = point(attack.root, extended, growth);
    attack.bend = attack.curl = 0;
    if (t >= emergeTime && t < curlAt && !attack.hit) {
      const spine = [0, 0.25, 0.5, 0.75, 1].map(f => armPoint(attack.root, attack.tip, f, 0, 0, attack.coil, attack.coilSize));
      if (spine.some((p, i) => i > 0 && segmentDistance(run.fish, spine[i - 1], p) < 34)) {
        attack.hit = true;
        hurt(run, run.tuning.slap_damage, attack.root);
      }
    }
    if (t >= fadeAt + sneakFade) {
      attack.index++;
      attack.age = 0;
      attack.root = attack.tip = attack.target = null;
      attack.hit = false;
      if (attack.index >= attack.count) attack.returning = true;
    }
  }

  function finishAttack(run) {
    run.attack = null;
    run.nextAttack = run.time + run.tuning.attack_recovery;
  }

  function makeInkSplash() {
    const x = rand(145, W - 145), y = rand(125, H - 125);
    const scale = rand(1, 1.5);
    const width = rand(136, 174) * scale, height = rand(86, 115) * scale;
    const tilt = rand(0, Math.PI * 2);
    const rim = [];
    const stain = new Path2D();
    const drops = new Path2D();
    for (let i = 0; i < 12; i++) {
      const heading = tilt + i * Math.PI / 6 + rand(-0.11, 0.11);
      const dx = Math.cos(heading) * width, dy = Math.sin(heading) * height;
      const reach = rand(0.83, 1.65);
      rim.push({ x: x + dx * reach, y: y + dy * reach });
      const hollow = heading + 0.21;
      const inset = rand(0.52, 0.82);
      rim.push({
        x: x + Math.cos(hollow) * width * inset,
        y: y + Math.sin(hollow) * height * inset
      });

      if (reach > 1.12) {
        const spray = reach + rand(0.16, 0.46);
        const px = x + dx * spray, py = y + dy * spray;
        const size = rand(3, 12) * scale;
        drops.moveTo(px + Math.cos(heading) * size, py + Math.sin(heading) * size);
        drops.ellipse(px, py, size, size * rand(0.45, 0.8), heading, 0, Math.PI * 2);
      }
    }
    const start = point(rim.at(-1), rim[0], 0.5);
    stain.moveTo(start.x, start.y);
    rim.forEach((p, i) => {
      const next = point(p, rim[(i + 1) % rim.length], 0.5);
      stain.quadraticCurveTo(p.x, p.y, next.x, next.y);
    });
    stain.closePath();
    return { stain, drops, remaining: inkSplashTime };
  }

  function paintInkSplashes(ctx, splashes) {
    ctx.save();
    ctx.fillStyle = '#130d1c';
    for (const { stain, drops, remaining } of splashes) {
      ctx.globalAlpha = remaining / inkSplashTime;
      ctx.fill(drops);
      ctx.fill(stain);
    }
    ctx.restore();
  }

  function projectiles(run, dt) {
    for (const shot of run.shots) {
      const from = { ...shot };
      shot.x += Math.cos(shot.angle) * run.tuning.bubble_speed * dt;
      shot.y += Math.sin(shot.angle) * run.tuning.bubble_speed * dt;
      shot.dead = damageBoss(run, from, shot, run.tuning.bubble_damage, 6);
      if (run.phase !== 'play') return;
    }
    for (const shot of run.ink) {
      const from = { ...shot };
      shot.x += Math.cos(shot.angle) * run.tuning.ink_speed * dt;
      shot.y += Math.sin(shot.angle) * run.tuning.ink_speed * dt;
      if (segmentDistance(run.fish, from, shot) < 24) {
        shot.dead = true;
        run.inkSplashes.push(makeInkSplash());
        game.sound()?.splat?.(rand(0.75, 1), rand(0.85, 1.2));
        hurt(run, run.tuning.ink_damage, shot);
      }
    }
    const active = p => !p.dead && p.x > 0 && p.x < W && p.y > 0 && p.y < H;
    run.shots = run.shots.filter(active);
    run.ink = run.ink.filter(active);
  }

  function splitCorpse(run) {
    let pieces = [[{ x: 485, y: 100 }, { x: W, y: 100 }, { x: W, y: H }, { x: 485, y: H }]];
    for (const { a, b } of run.cuts) {
      const side = p => (p.x - a.x) * (b.y - a.y) - (p.y - a.y) * (b.x - a.x);
      pieces = pieces.flatMap(polygon => [-1, 1].map(sign => {
        const clipped = [];
        polygon.forEach((p, i) => {
          const q = polygon[(i + 1) % polygon.length];
          const s = sign * side(p), t = sign * side(q);
          if (s >= 0) clipped.push(p);
          if ((s < 0) !== (t < 0)) clipped.push(point(p, q, s / (s - t)));
        });
        return clipped;
      }).filter(polygon => polygon.length >= 3));
    }
    run.chunks = pieces.map(polygon => {
      const middle = polygon.reduce((sum, p) => ({ x: sum.x + p.x / polygon.length, y: sum.y + p.y / polygon.length }), { x: 0, y: 0 });
      return { polygon, angle: Math.atan2(middle.y - (365 + perchDrop), middle.x - boss.x) };
    });
  }

  function steer(room, dt, keys) {
    const run = room.octopus;
    const fish = run.fish;
    run.age += dt;
    run.time += dt * (run.phase === 'warp' ? lerp(1, 0.08, smooth(run.age / 0.85))
      : run.phase === 'slice' ? 0.28 : run.phase === 'pieces' ? lerp(0.28, 1, smooth(run.age / 1.8)) : 1);
    run.blood = run.blood.filter(hit => run.time - hit.at < 0.95);
    if (run.inkSplashes.length) {
      for (const splash of run.inkSplashes) splash.remaining -= dt;
      run.inkSplashes = run.inkSplashes.filter(splash => splash.remaining > 0);
    }
    fish.flip ??= fish.facing;
    switch (run.phase) {
      case 'arrival':
        fish.x = lerp(35, 183, smooth(run.age));
        if (run.age >= 1) {
          game.sound()?.doorSlam?.();
          phase(run, 'intro');
        }
        break;
      case 'intro':
        if (!dialogue(run, opening)) {
          phase(run, 'play');
          run.nextAttack = run.time + 1;
        }
        break;
      case 'play': {
        swim(run, dt, keys);
        if (run.phase !== 'play') break;
        const aim = game.aim;
        if (aim.inside && aim.firing) tap(room, aim.x, aim.y);
        projectiles(run, dt);
        if (run.phase === 'play') attackStep(run, dt);
        break;
      }
      case 'warp':
        if (run.age >= 0.85) {
          phase(run, 'farewell');
        }
        break;
      case 'farewell': {
        const index = Math.floor((run.age - visionPause) / lineTime);
        const fade = smooth((run.age - visionEnd) / visionFade);
        game.sound()?.visionAmbience?.(true, 1 - fade);
        if (index >= 0 && index < farewell.length && run.spokenLine !== index) {
          run.spokenLine = index;
          game.sound()?.bubble(0.45);
        }
        if (fade === 1) {
          game.sound()?.visionAmbience?.(false);
          Object.assign(fish, { x: 560, y: 310, facing: 1, angle: 0 });
          phase(run, 'vision-return');
        }
        break;
      }
      case 'vision-return':
        if (run.age >= returnFade) phase(run, 'slice');
        break;
      case 'slice':
        if (run.cut) {
          const cut = run.cut;
          cut.age += dt;
          const staging = cut.age < cut.lead;
          if (!staging && !cut.sounded) {
            cut.sounded = true;
            game.sound()?.swordSlash?.(0.98);
          }
          const from = staging ? cut.origin : cut.a;
          const to = staging ? cut.a : cut.b;
          const progress = staging ? smooth(cut.age / cut.lead) : smooth((cut.age - cut.lead) / slashTime);
          Object.assign(fish, point(from, to, progress));
          turnFish(fish, Math.atan2(to.y - from.y, to.x - from.x), dt);
          if (cut.age >= cut.lead + slashTime + 0.11) {
            run.cuts.push(cut);
            run.cut = null;
            if (run.cuts.length === 3) {
              splitCorpse(run);
              phase(run, 'pieces');
            }
          }
        }
        break;
      case 'pieces':
        if (run.age >= 1.8) {
          phase(run, 'approach');
        }
        break;
      case 'approach': {
        const target = { x: 652, y: chest.y - 17 };
        const distanceLeft = distance(fish, target);
        steerInArena(fish, point(fish, target, Math.min(1, 275 * dt / (distanceLeft || 1))),
          distanceLeft < 2 ? 0 : Math.atan2(target.y - fish.y, target.x - fish.x), dt);
        if (distanceLeft <= 275 * dt && Math.abs(fish.angle) < 0.03 && fish.flip > 0.98) phase(run, 'chest');
        break;
      }
      case 'chest':
        swim(run, dt, keys);
        break;
      case 'opening':
        watchOrb(run, dt, keys);
        if (run.age >= breakTime + revealDelay) {
          phase(run, 'orb');
          game.sound()?.orbReveal?.(true, riseTime);
        }
        break;
      case 'orb':
        watchOrb(run, dt, keys);
        if (run.age >= beamAt + beamTime) {
          phase(run, 'breach');
          game.breakRightWall(room);
        }
        break;
      case 'breach':
        watchOrb(run, dt, keys);
        game.stepWallBreak(room);
        if (room.opened.right) phase(run, 'exit');
        break;
      case 'exit':
        swim(run, dt, keys, true);
        if (fish.x >= exitX) {
          phase(run, 'departing');
          game.sound()?.orbReveal?.(false, 2.6);
          run.stats.octopusCleared = true;
          if (!room.review) game.beatRoom();
          game.enterFinale(room, { ...run.stats });
        }
        break;
    }
    fish.flip += clamp(fish.facing - fish.flip, -dt / 0.12, dt / 0.12);
    return { x: fish.x * game.view.w / W, y: fish.y * game.view.h / H, facing: fish.facing, positioned: true };
  }

  function ellipse(ctx, x, y, rx, ry, color, angle = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function mountingAngle(root, heading) {
    const difference = Math.atan2(Math.sin(heading - root.normal), Math.cos(heading - root.normal));
    return root.normal + clamp(difference, -mountLimit, mountLimit);
  }

  function armPoint(root, tip, t, bend, _curl = 0, coil = 0, coilSize = 0) {
    const dx = tip.x - root.x, dy = tip.y - root.y;
    const angle = Math.atan2(dy, dx);
    const cos = Math.cos(angle), sin = Math.sin(angle);
    let p;
    if (root.normal !== undefined) {
      const pivot = mountingAngle(root, angle);
      const length = Math.hypot(dx, dy);
      const startHandle = length * (0.15 + Math.max(0, Math.cos(pivot - angle)) * 0.20);
      const c1 = { x: root.x + Math.cos(pivot) * startHandle, y: root.y + Math.sin(pivot) * startHandle };
      const c2 = { x: tip.x - cos * length * 0.38 - sin * bend, y: tip.y - sin * length * 0.38 + cos * bend };
      const u = 1 - t;
      p = {
        x: u ** 3 * root.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t ** 3 * tip.x,
        y: u ** 3 * root.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t ** 3 * tip.y
      };
    } else {
      p = point(root, tip, t);
    }
    if (coil > 0) {
      const theta = t * Math.PI * 1.85;
      const r = coilSize * (0.86 - 0.35 * t) * t;
      const forward = coilSize * 0.36 * t + r * (1 - Math.cos(theta));
      const lateral = r * Math.sin(theta);
      p.x = lerp(p.x, root.x + cos * forward - sin * lateral, coil);
      p.y = lerp(p.y, root.y + sin * forward + cos * lateral, coil);
    }
    return p;
  }

  function arm(ctx, { root, points, skin, fadeRoot = false, composite }) {
    const tip = points.at(-1);
    const length = distance(root, tip);
    if (length < 1) return;
    const radius = root.radius ?? 12;
    const count = points.length - 1;
    const underside = tip.x >= root.x ? 1 : -1;
    const sections = points.map((p, i) => {
      const before = points[Math.max(0, i - 1)], after = points[Math.min(count, i + 1)];
      const dx = after.x - before.x, dy = after.y - before.y;
      const angle = Math.atan2(dy, dx);
      const t = i / count;
      // Keep the inside edge from turning inside-out on a tight curl.
      const incoming = Math.atan2(p.y - before.y, p.x - before.x);
      const outgoing = Math.atan2(after.y - p.y, after.x - p.x);
      const turn = Math.abs(Math.atan2(Math.sin(outgoing - incoming), Math.cos(outgoing - incoming)));
      const clearance = i > 0 && i < count && turn > 0.04
        ? (distance(before, p) + distance(p, after)) * 0.43 / turn : Infinity;
      const taper = 0.9 + (radius - 0.9) * (1 - t) ** 1.13;
      return { ...p, angle, nx: -Math.sin(angle), ny: Math.cos(angle), radius: Math.min(taper, clearance) };
    });
    const ribbon = (extra, upper, lower) => {
      const edge = (i, side) => {
        const section = sections[i];
        const r = section.radius + extra * smooth(i * length / (count * 19));
        return { x: section.x + section.nx * side * r, y: section.y + section.ny * side * r };
      };
      const path = new Path2D();
      const start = edge(0, upper);
      path.moveTo(start.x, start.y);
      for (let i = 1; i < count; i++) {
        const p = edge(i, upper), next = point(p, edge(i + 1, upper), 0.5);
        path.quadraticCurveTo(p.x, p.y, next.x, next.y);
      }
      const end = edge(count, upper), other = edge(count, lower);
      const last = sections[count];
      const cap = last.radius + extra;
      const dx = Math.cos(last.angle) * cap, dy = Math.sin(last.angle) * cap;
      path.lineTo(end.x, end.y);
      path.bezierCurveTo(end.x + dx, end.y + dy, other.x + dx, other.y + dy, other.x, other.y);
      for (let i = count - 1; i > 0; i--) {
        const p = edge(i, lower), next = point(p, edge(i - 1, lower), 0.5);
        path.quadraticCurveTo(p.x, p.y, next.x, next.y);
      }
      const back = edge(0, lower);
      path.lineTo(back.x, back.y);
      path.closePath();
      return path;
    };
    const pigment = color => {
      if (!fadeRoot) return color;
      const gradient = ctx.createLinearGradient(root.x, root.y, tip.x, tip.y);
      gradient.addColorStop(0, color.slice(0, 7) + '00');
      gradient.addColorStop(0.12, color.slice(0, 7) + '25');
      gradient.addColorStop(0.52, color);
      gradient.addColorStop(1, color);
      return gradient;
    };
    const details = () => {
      if (root.radius) {
        const shade = ctx.createLinearGradient(root.x, root.y, tip.x, tip.y);
        shade.addColorStop(0, '#4b293500');
        shade.addColorStop(Math.min(0.8, 40 / length), '#4b293525');
        shade.addColorStop(1, '#4b293550');
        ctx.fillStyle = shade;
      } else ctx.fillStyle = pigment('#4b293550');
      ctx.fill(ribbon(0, 0.42 * underside, underside));
      const alpha = ctx.globalAlpha;
      for (let i = Math.max(2, Math.round(count * 0.18)); i < count; i += 2) {
        const { x, y, angle, nx, ny, radius: r } = sections[i];
        if (skin && Math.hypot(x - 870, y - 327) < 92) continue;
        if (fadeRoot) ctx.globalAlpha = alpha * smooth(i / (count * 0.55));
        const sx = x + nx * underside * r * 0.72, sy = y + ny * underside * r * 0.72;
        ellipse(ctx, sx, sy, r * 0.28, r * 0.17, '#d9a084', angle);
        ellipse(ctx, sx, sy, r * 0.12, r * 0.08, '#935747', angle);
      }
      ctx.globalAlpha = alpha;
    };
    const shape = ribbon(0, -1, 1);
    if (composite) {
      const bounds = sections.reduce((box, { x, y, radius }) => ({
        left: Math.min(box.left, x - radius), right: Math.max(box.right, x + radius),
        top: Math.min(box.top, y - radius), bottom: Math.max(box.bottom, y + radius)
      }), { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity });
      composite.shape.addPath(shape);
      composite.arms.push({ shape, bounds, details, root, tip });
    } else {
      ctx.fillStyle = pigment('#46263a');
      ctx.fill(ribbon(2, -1, 1));
      ctx.fillStyle = skin ?? pigment('#844f45');
      ctx.fill(shape);
      details();
    }
  }

  const mantle = new Path2D(
    'M 781 242 C 784 231 797 228 810 233 C 819 236 829 234 837 232 ' +
    'C 847 229 856 240 869 243 C 877 246 883 246 892 242 ' +
    'C 931 230 973 227 1001 245 C 1029 263 1033 283 1014 303 ' +
    'C 993 324 947 334 908 324 C 895 321 891 314 884 317 ' +
    'C 877 320 887 330 885 339 C 881 349 861 353 845 355 ' +
    'C 821 359 790 351 778 340 C 769 332 775 322 779 311 ' +
    'C 788 292 787 272 781 256 C 779 250 778 246 781 242 Z'
  );
  function outside(path) {
    const mask = new Path2D();
    mask.rect(-W, -H, W * 3, H * 3);
    mask.addPath(path);
    return mask;
  }

  const outsideHead = outside(mantle);

  function paintArmLayers(ctx, arms) {
    const overlaps = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    arms.forEach((arm, i) => {
      const nearer = arms.slice(i + 1).filter(other => overlaps(arm.bounds, other.bounds));
      const farther = arms.slice(0, i).filter(other => overlaps(arm.bounds, other.bounds));
      ctx.save();
      for (const cover of nearer) {
        cover.mask ??= outside(cover.shape);
        ctx.clip(cover.mask, 'evenodd');
      }
      arm.details();
      if (farther.length) {
        const under = new Path2D();
        farther.forEach(other => under.addPath(other.shape));
        ctx.clip(under);
        ctx.clip(outsideHead, 'evenodd');
        const { root, tip } = arm;
        const nearRoot = Math.min(0.7, 52 / distance(root, tip));
        const edge = ctx.createLinearGradient(root.x, root.y, tip.x, tip.y);
        edge.addColorStop(0, '#46263a00');
        edge.addColorStop(nearRoot, '#46263a00');
        edge.addColorStop(Math.min(1, nearRoot + 0.13), '#46263adc');
        edge.addColorStop(1, '#46263adc');
        ctx.strokeStyle = edge;
        ctx.lineWidth = 2.8;
        ctx.lineJoin = 'round';
        ctx.stroke(arm.shape);
      }
      ctx.restore();
    });
  }

  // Feather the rounded outline around the two outer arm-to-mantle joins.
  // The recesses between the arms use the original vector contours.
  const joint = { x: 750, y: 287, w: 170, h: 58 };
  const sideJoins = [{ x: 779, y: 310 }, { x: 891, y: 320 }];
  const bodyCanvas = document.createElement('canvas');
  bodyCanvas.width = W;
  bodyCanvas.height = H;
  const bodyCtx = bodyCanvas.getContext('2d');
  const jointPadding = 24;
  const jointMask = document.createElement('canvas');
  jointMask.width = joint.w + jointPadding * 2;
  jointMask.height = joint.h + jointPadding * 2;
  const jointMaskCtx = jointMask.getContext('2d');
  const jointPatch = document.createElement('canvas');
  jointPatch.width = joint.w;
  jointPatch.height = joint.h;
  const jointPatchCtx = jointPatch.getContext('2d');
  const jointFeather = document.createElement('canvas');
  jointFeather.width = joint.w;
  jointFeather.height = joint.h;
  const jointFeatherCtx = jointFeather.getContext('2d');
  const featherPixels = jointFeatherCtx.createImageData(joint.w, joint.h);
  for (let y = 0; y < joint.h; y++) {
    for (let x = 0; x < joint.w; x++) {
      const proximity = Math.min(...sideJoins.map(join =>
        Math.hypot((x + joint.x - join.x) / 28, (y + joint.y - join.y) / 23)));
      featherPixels.data[(y * joint.w + x) * 4 + 3] = 255 * smooth((1 - proximity) / 0.55);
    }
  }
  jointFeatherCtx.putImageData(featherPixels, 0, 0);

  const jointFilters = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  jointFilters.setAttribute('width', '0');
  jointFilters.setAttribute('height', '0');
  jointFilters.setAttribute('aria-hidden', 'true');
  jointFilters.style.position = 'absolute';
  jointFilters.innerHTML = [[63, 25, '#46263a'], [108, 33, '#fff']].map(([low, range, color], i) =>
    `<filter id="octopus-joint-${i}" color-interpolation-filters="sRGB">
      <feComponentTransfer in="SourceAlpha" result="mask">
        <feFuncA type="linear" slope="${255 / range}" intercept="${-low / range}"/>
      </feComponentTransfer>
      <feFlood flood-color="${color}"/>
      <feComposite in2="mask" operator="in"/>
    </filter>`).join('');
  document.body.append(jointFilters);
  jointPatchCtx.filter = 'url(#octopus-joint-1)';
  const canRoundJunction = jointPatchCtx.filter?.startsWith('url(');
  jointPatchCtx.filter = 'none';

  const corpseCanvas = document.createElement('canvas');
  corpseCanvas.width = W;
  corpseCanvas.height = H;
  const corpseCtx = corpseCanvas.getContext('2d');

  function octopusSkin(ctx, highlight) {
    const skin = ctx.createRadialGradient(895, 223, 8, 879, 267, 233);
    skin.addColorStop(0, highlight);
    skin.addColorStop(0.45, '#985941');
    skin.addColorStop(0.77, '#874d45');
    skin.addColorStop(1, '#774247');
    return skin;
  }

  function paintSilhouette(ctx, shape, skin) {
    ctx.strokeStyle = '#46263a';
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.stroke(shape);
    ctx.fillStyle = skin;
    ctx.fill(shape);
  }

  function paintSoftJunction(ctx, shape, highlight) {
    if (!canRoundJunction) {
      paintSilhouette(ctx, shape, octopusSkin(ctx, highlight));
      return;
    }
    const { x, y, w, h } = joint;
    bodyCtx.clearRect(0, 0, W, H);
    paintSilhouette(bodyCtx, shape, octopusSkin(bodyCtx, highlight));

    jointMaskCtx.clearRect(0, 0, jointMask.width, jointMask.height);
    jointMaskCtx.setTransform(1, 0, 0, 1, jointPadding - x, jointPadding - y);
    jointMaskCtx.filter = 'blur(5px)';
    jointMaskCtx.fill(shape);
    jointMaskCtx.filter = 'none';
    jointMaskCtx.resetTransform();

    jointPatchCtx.clearRect(0, 0, w, h);
    jointPatchCtx.save();
    jointPatchCtx.filter = 'url(#octopus-joint-1)';
    jointPatchCtx.drawImage(jointMask, -jointPadding, -jointPadding);
    jointPatchCtx.restore();

    jointPatchCtx.save();
    jointPatchCtx.globalCompositeOperation = 'source-in';
    jointPatchCtx.translate(-x, -y);
    jointPatchCtx.fillStyle = octopusSkin(jointPatchCtx, highlight);
    jointPatchCtx.fillRect(x, y, w, h);
    jointPatchCtx.restore();

    jointPatchCtx.save();
    jointPatchCtx.globalCompositeOperation = 'destination-over';
    jointPatchCtx.filter = 'url(#octopus-joint-0)';
    jointPatchCtx.drawImage(jointMask, -jointPadding, -jointPadding);
    jointPatchCtx.restore();

    // Crossfade the rounded patch into the original silhouette at its edges.
    jointPatchCtx.globalCompositeOperation = 'destination-in';
    jointPatchCtx.drawImage(jointFeather, 0, 0);
    jointPatchCtx.globalCompositeOperation = 'source-over';
    bodyCtx.globalCompositeOperation = 'destination-out';
    bodyCtx.drawImage(jointFeather, x, y);
    bodyCtx.globalCompositeOperation = 'lighter';
    bodyCtx.drawImage(jointPatch, x, y);
    bodyCtx.globalCompositeOperation = 'source-over';
    ctx.drawImage(bodyCanvas, 0, 0);
  }

  const pupil = new Path2D(
    'M -13 -6 C -11 -2 -8 0 -6 0 C -3 0 -2 -4 0 -4 C 3 -4 4 0 7 0 ' +
    'C 9 0 11 -3 13 -6 C 13 0 11 5 7 6 C 3 6 1 2 0 2 C -2 2 -4 6 -7 6 C -11 6 -13 0 -13 -6 Z'
  );

  const markings = ['#65a8ae72', '#e5a67762', '#4e2f445d'].map(color => ({ color, path: new Path2D() }));
  const scatter = seed => {
    const value = Math.sin(seed) * 43758.5453;
    return value - Math.floor(value);
  };
  for (let i = 0; i < 78; i++) {
    const r = 2 + i % 7;
    const mark = new Path2D();
    mark.moveTo(-r, -1);
    mark.bezierCurveTo(-r * 0.8, -r, r * 0.45, -r * 0.3, r, -r * 0.6);
    mark.bezierCurveTo(r * 1.4, r * 0.8, -r * 0.45, r * 1.2, -r, -1);
    const transform = new DOMMatrix().translate(785 + scatter(i * 12.9898) * 216,
      186 + scatter(i * 78.233) * 183).rotate(i * 137.508);
    markings[i % 6 === 0 ? 0 : i % 3 ? 1 : 2].path.addPath(mark, transform);
  }

  const veilBounds = { x: 500, y: 120, w: 620, h: 460 };
  const veilCanvas = document.createElement('canvas');
  veilCanvas.width = veilBounds.w;
  veilCanvas.height = veilBounds.h;
  const veilCtx = veilCanvas.getContext('2d');
  const veilBrush = document.createElement('canvas');
  veilBrush.width = veilBrush.height = 112;
  const brushCtx = veilBrush.getContext('2d');
  const brush = brushCtx.createRadialGradient(56, 56, 21, 56, 56, 56);
  brush.addColorStop(0, '#000');
  brush.addColorStop(0.65, '#000b');
  brush.addColorStop(1, '#0000');
  brushCtx.fillStyle = brush;
  brushCtx.fillRect(0, 0, 112, 112);
  const camouflagePatches = Array.from({ length: 11 * 8 }, (_, i) => ({
    x: (i % 11 + 0.25 + scatter(i + 3) * 0.55) * 57,
    y: (Math.floor(i / 11) + 0.25 + scatter(i + 27) * 0.55) * 57,
    order: scatter((i + 1) * 67.353),
    size: 84 + scatter(i + 231) * 39
  }));

  function camouflage(ctx, run) {
    const progress = clamp(run.attack.veil / vanishTime, 0, 1);
    const { x, y, w, h } = veilBounds;
    veilCtx.clearRect(0, 0, w, h);
    veilCtx.save();
    veilCtx.translate(-x, -y);
    creature(veilCtx, { ...run, attack: null });
    veilCtx.restore();
    veilCtx.save();
    veilCtx.globalCompositeOperation = 'destination-out';
    for (const patch of camouflagePatches) {
      const opacity = smooth((progress - patch.order * 0.72) / 0.23);
      if (opacity <= 0) continue;
      veilCtx.globalAlpha = opacity;
      const size = patch.size * (0.6 + opacity * 0.5);
      veilCtx.drawImage(veilBrush, patch.x - size / 2, patch.y - size / 2, size, size);
    }
    veilCtx.restore();
    ctx.save();
    ctx.globalAlpha *= 1 - smooth((progress - 0.80) / 0.20);
    ctx.drawImage(veilCanvas, x, y);
    ctx.restore();
  }

  function creature(ctx, run, dead = false, vision = false) {
    const attack = run.attack;
    const strain = bodyStrain(attack);
    const deflate = vision ? smooth(run.age - (visionPause + lineTime * 6)) : dead ? 1 : 0;
    const sway = vision ? Math.sin(run.time * 1.25) * (1 - deflate) : 0;
    const drop = vision ? 60 + sway * 5 + deflate * 8
      : dead ? fallenDrop : perchY(run.time, strain);
    if (attack?.kind === 'sneak') {
      if (attack.veil < vanishTime) {
        camouflage(ctx, run);
      } else if (attack.tip && attack.opacity > 0) {
        ctx.save();
        ctx.globalAlpha *= attack.opacity;
        const points = Array.from({ length: armSamples + 1 }, (_, i) =>
          armPoint(attack.root, attack.tip, i / armSamples, 0, 0, attack.coil, attack.coilSize));
        arm(ctx, { root: attack.root, points, fadeRoot: true });
        ctx.restore();
      }
      return;
    }
    ctx.save();
    const offset = bodyOffset(attack);
    ctx.translate(offset, drop);
    if (vision && deflate) {
      ctx.translate(0, 445 * deflate * 0.12);
      ctx.scale(1, 1 - deflate * 0.12);
    }
    const highlight = run.flash > run.time ? '#edb087' : vision ? '#cc9873' : '#b57851';
    const skin = octopusSkin(ctx, highlight);
    const paintArm = (i, composite = null) => {
      const root = armRoot(i);
      const active = attack?.kind === 'slap' && attack.index % mounts.length === i && attack.tip;
      const points = active ? Array.from({ length: armSamples + 1 }, (_, n) => {
        const p = attackArmPoint(attack, n / armSamples);
        return { x: p.x - offset, y: p.y - drop };
      }) : restingArm(i, run.time, deflate);
      arm(ctx, { root, points, skin, composite });
    };
    const paintEye = (x, y, scale) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ellipse(ctx, 0, 0, 22, 18, '#8a5140', -0.3);
      const crossed = dead && (!vision || deflate > 0);
      ellipse(ctx, -3, 1, 15, 10, crossed ? '#9b6b57' : '#dfb577', -0.25);
      if (crossed) {
        game.paintFallenEye(ctx, -3, 1, vision ? lerp(0.4, 1.55, deflate) : 1.55, '#382536');
      } else {
        ctx.fillStyle = '#241936';
        ctx.fill(pupil);
        ellipse(ctx, -8, -3, 2.4, 1.8, '#fff1cf');
      }
      ctx.restore();
    };
    backArms.forEach(i => paintArm(i));
    paintEye(784, 244, 0.78);
    const foreground = { shape: new Path2D(mantle), arms: [] };
    frontArms.forEach(i => paintArm(i, foreground));
    paintSoftJunction(ctx, foreground.shape, highlight);
    ctx.save();
    ctx.clip(mantle);
    for (const { color, path } of markings) {
      ctx.fillStyle = color;
      ctx.fill(path);
    }
    ctx.restore();
    paintArmLayers(ctx, foreground.arms);
    paintEye(835, 252, 1);
    const { length, width, release } = valvePose(run);
    const x = at => inkVent.x + 37 + (at - 37) * length;
    const y = at => inkVent.y + at;
    const siphon = new Path2D();
    siphon.moveTo(x(37), y(-23));
    siphon.bezierCurveTo(x(26), y(-15 * width), x(4), y(-19 * width), x(-7), y(-13));
    siphon.bezierCurveTo(x(-16), y(-9), x(-15), y(7), x(-4), y(8));
    siphon.bezierCurveTo(x(14), y(10 * width), x(31), y(-1 * width), x(43), y(-12));
    ctx.fillStyle = skin;
    ctx.fill(siphon);
    const rim = ctx.createLinearGradient(x(-8), y(0), x(37), y(-12));
    rim.addColorStop(0, '#46263a');
    rim.addColorStop(0.48, '#46263a9c');
    rim.addColorStop(1, '#46263a00');
    ctx.strokeStyle = rim;
    ctx.lineWidth = 1.5;
    ctx.stroke(siphon);
    ellipse(ctx, x(-5), y(-3), 4 + release * 4, 8 + release * 3, '#d39368', -0.29);
    ellipse(ctx, x(-6), y(-3), 2.6 + release * 4, 5.7 + release * 3, '#3a252f', -0.29);
    ctx.restore();
    if (attack?.stuck) {
      ctx.save();
      ctx.shadowColor = '#ff383a';
      ctx.shadowBlur = 25;
      for (const p of weakPoints(attack)) {
        ellipse(ctx, p.x, p.y, 14, 11, '#ee3348');
        ellipse(ctx, p.x, p.y, 6, 5, '#ffe3ca');
      }
      ctx.restore();
    }
  }

  function paintFish(ctx, run) {
    const fish = run.fish;
    ctx.save();
    ctx.translate(fish.x, fish.y);
    if (run.hurtUntil > run.time) ctx.globalAlpha = 0.65 + 0.35 * Math.cos(run.time * 34);
    const flip = fish.flip ?? fish.facing;
    const angle = Math.asin(Math.sin(fish.angle)) * (flip < 0 ? -1 : 1);
    const aspect = (game.view.w / W) / (game.view.h / H);
    ctx.scale(1, aspect);
    game.paintFish(0, 0, Math.atan2(Math.sin(angle) / aspect, Math.cos(angle)), flip,
      fishLength, 'tricorn', 0, run.dash || run.cut ? 1.6 : 0.88);
    ctx.restore();
  }

  const sliceFish = document.createElement('canvas');
  const sliceGhost = document.createElement('canvas');
  const sliceGhostCtx = sliceGhost.getContext('2d');

  function paintSliceTrail(ctx, run) {
    const cut = run.cut;
    const aspect = (game.view.w / W) / (game.view.h / H);
    const size = Math.ceil(fishLength * 2 * Math.max(1, aspect));
    const center = size / 2;
    const source = game.capture(size, size, () => {
      paintFish(game.ctx, { ...run, fish: { ...run.fish, x: center, y: center } });
    }, sliceFish);
    if (sliceGhost.width !== source.width || sliceGhost.height !== source.height) {
      sliceGhost.width = source.width;
      sliceGhost.height = source.height;
    }
    sliceGhostCtx.clearRect(0, 0, sliceGhost.width, sliceGhost.height);
    sliceGhostCtx.filter = 'brightness(1.55) saturate(0.65)';
    sliceGhostCtx.drawImage(source, 0, 0);

    ctx.save();
    const alpha = ctx.globalAlpha;
    for (let i = 10; i >= 1; i--) {
      const age = cut.age - i * 0.021;
      if (age < 0 || age > cut.lead + slashTime) continue;
      const leading = age < cut.lead;
      const a = leading ? cut.origin : cut.a;
      const b = leading ? cut.a : cut.b;
      const progress = leading ? smooth(age / cut.lead) : smooth((age - cut.lead) / slashTime);
      const { x, y } = point(a, b, progress);
      ctx.globalAlpha = alpha * lerp(0.39, 0.09, (i - 1) / 9);
      ctx.drawImage(sliceGhost, x - center, y - center, size, size);
    }
    ctx.restore();
  }

  const mouthHalf = () => game.gapH() * H / game.view.h / 2;
  const stoneOverlap = () => Math.ceil(game.rockOverlap * W / game.view.w) + 2;

  const collisionRadius = 25;
  const cellSize = 54;
  let arenaSize;
  const rockLayouts = new Map();

  function arenaLayout(open) {
    const half = mouthHalf();
    const overlap = stoneOverlap();
    const aspect = (game.view.w / W) / (game.view.h / H);
    const size = [half, overlap, aspect, game.view.w, game.view.h].join(':');
    if (arenaSize !== size) {
      arenaSize = size;
      rockLayouts.clear();
    }
    if (rockLayouts.has(open)) return rockLayouts.get(open);
    const ceiling = H / 2 - half, floor = H / 2 + half;
    const left = -overlap - 24, right = W + overlap + 24;
    const top = [[left, -45], [right, -45], [right, ceiling], [exitX, ceiling], [W - 46, 92],
      [980, 48], [870, 72], [780, 36], [650, 53], [475, 32], [302, 65], [160, 49], [49, 96],
      [42, ceiling], [left, ceiling]];
    const bottom = [[left, floor], [42, floor], [48, 492], [151, 544], [292, 550], [405, 573], [570, 561],
      [623, 552], [666, 532], [706, 505], [743, 466], [776, 420], [821, 393], [864, 382], [906, 387],
      [946, 405], [975, 438], [998, 485], [1023, 510], [1044, 495], [exitX, floor],
      [right, floor], [right, H + 45], [left, H + 45]];
    const closed = [...top.slice(0, 2), ...bottom.slice(-2), ...bottom.slice(0, -3), ...top.slice(3)];
    const sections = open ? [
      [top, top.map((_, edge) => edge >= 2 && edge < top.length - 1)],
      [bottom, bottom.map((_, edge) => edge < bottom.length - 3)]
    ] : [[closed, closed.map((_, edge) => edge >= 4 && edge < closed.length - 1)]];
    const cells = new Map();
    const shapes = sections.map(([points, rough], i) => {
      const perimeter = [];
      const shape = game.makeRock(points, rough, 71 + i, [0, W], perimeter);
      perimeter.forEach(([x, worldY], j) => {
        const [endX, endWorldY] = perimeter[(j + 1) % perimeter.length];
        const y = worldY / aspect, endY = endWorldY / aspect;
        const dx = endX - x, dy = endY - y;
        const length = Math.hypot(dx, dy);
        if (!length) return;
        const sign = shape.out;
        const edge = { x, y, dx, dy, length, nx: dy * sign / length, ny: -dx * sign / length };
        const x0 = Math.floor((Math.min(x, endX) - collisionRadius) / cellSize);
        const x1 = Math.floor((Math.max(x, endX) + collisionRadius) / cellSize);
        const y0 = Math.floor((Math.min(y, endY) - collisionRadius) / cellSize);
        const y1 = Math.floor((Math.max(y, endY) + collisionRadius) / cellSize);
        for (let cx = x0; cx <= x1; cx++) {
          for (let cy = y0; cy <= y1; cy++) {
            const key = cx + cy * 128;
            if (!cells.has(key)) cells.set(key, []);
            cells.get(key).push(edge);
          }
        }
      });
      return shape;
    });
    const layout = { key: size + ':' + open, overlap, aspect, cells, shapes };
    rockLayouts.set(open, layout);
    return layout;
  }

  function arenaContact(pose, open) {
    const { cells, aspect } = arenaLayout(open);
    const angle = Math.atan2(Math.sin(pose.angle) / aspect, Math.cos(pose.angle));
    let contact = null, deepest = 0;
    for (const offset of [-20, 0, 20]) {
      const x = pose.x + Math.cos(angle) * offset;
      const y = pose.y / aspect + Math.sin(angle) * offset;
      // The left entrance stays closed after Fish arrives from the tunnel.
      if (x - collisionRadius < 42) return { x: 1, y: 0 };
      const edges = cells.get(Math.floor(x / cellSize) + Math.floor(y / cellSize) * 128);
      if (!edges) continue;
      for (const edge of edges) {
        const u = clamp(((x - edge.x) * edge.dx + (y - edge.y) * edge.dy) / edge.length ** 2, 0, 1);
        const ox = x - (edge.x + u * edge.dx), oy = y - (edge.y + u * edge.dy);
        const penetration = collisionRadius - Math.hypot(ox, oy);
        if (penetration <= deepest) continue;
        const radial = ox * edge.nx + oy * edge.ny > 0 && (u === 0 || u === 1);
        const nx = radial ? ox : edge.nx, ny = (radial ? oy : edge.ny) / aspect;
        const norm = Math.hypot(nx, ny);
        contact = { x: nx / norm, y: ny / norm };
        deepest = penetration;
      }
    }
    return contact;
  }

  function moveInArena(pose, target, open, stopOnHit = false) {
    const dx = target.x - pose.x, dy = target.y - pose.y;
    const count = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 6));
    let contact = null;
    for (let i = 0; i < count; i++) {
      const step = { x: pose.x + dx / count, y: pose.y + dy / count, angle: pose.angle };
      const hit = arenaContact(step, open);
      if (!hit) { pose.x = step.x; pose.y = step.y; continue; }
      contact = hit;
      if (stopOnHit) break;
      const inward = Math.min(0, (dx * hit.x + dy * hit.y) / count);
      step.x -= hit.x * inward;
      step.y -= hit.y * inward;
      if (!arenaContact(step, open)) { pose.x = step.x; pose.y = step.y; }
    }
    return contact;
  }

  function steerInArena(fish, target, angle, dt) {
    const past = fish.angle, facing = fish.facing;
    turnFish(fish, angle, dt);
    if (arenaContact(fish, false)) { fish.angle = past; fish.facing = facing; }
    moveInArena(fish, target, false);
  }

  function arenaStone(open) {
    const { shapes, key, overlap } = arenaLayout(open);
    return game.bake('octopus-cavern:' + key, W + 2 * overlap, H, () => {
      game.ctx.translate(overlap, 0);
      shapes.forEach((shape, i) => game.paintRock(shape, 71 + i, 0.58));
    }, 1);
  }

  function tunnelColor(room, fraction) {
    const index = Math.max(1, arenaPalette.findIndex(([stop]) => stop >= fraction));
    const [a, first] = arenaPalette[index - 1];
    const [b, second] = arenaPalette[index];
    const { rgb, mix, css } = Aquarium;
    const water = mix(rgb(first), rgb(second), (fraction - a) / (b - a));
    const dim = room.octopus?.phase === 'departing' ? 0.63 : 0;
    return css(mix(water, { r: 8, g: 13, b: 34 }, dim));
  }

  function arenaWater() {
    return game.bake('octopus-water', W, H, () => {
      const ctx = game.ctx;
      const water = ctx.createLinearGradient(0, 0, 0, H);
      for (const [stop, color] of arenaPalette) water.addColorStop(stop, color);
      ctx.fillStyle = water;
      ctx.fillRect(0, 0, W, H);
      const light = ctx.createRadialGradient(755, 385, 5, 755, 385, 340);
      light.addColorStop(0, '#679d9e44');
      light.addColorStop(1, '#679d9e00');
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, W, H);
    }, 1);
  }

  function cavern(ctx, room, run) {
    ctx.drawImage(arenaWater(), 0, 0);
    for (let i = 0; i < 82; i++) {
      const x = (i * 173.1 + run.time * (3 + i % 5)) % W;
      const y = (i * 83.3 - run.time * 4 % H + H) % H;
      ellipse(ctx, x, y, 0.8 + i % 3 * 0.52, 1.2, '#aad7de39');
    }
    for (const [x, y] of [[137, 552], [301, 567], [636, 569], [1018, 530]]) {
      for (let i = 0; i < 7; i++) {
        const root = x + i * 8;
        const sway = Math.sin(run.time * 1.35 + i) * 13;
        ctx.beginPath();
        ctx.moveTo(root, y);
        ctx.bezierCurveTo(root - 23, y - 36, root + 30 + sway, y - 51, root + sway, y - 48 - i * 6);
        ctx.strokeStyle = i % 2 ? '#244e4a' : '#355c52';
        ctx.lineWidth = 3 + i % 3;
        ctx.stroke();
      }
    }
    if (run.phase === 'exit') game.mouthLight(W, H / 2, mouthHalf() * 3, 2);
    ctx.drawImage(arenaStone(room.gone.right), -stoneOverlap(), 0);
    if (run.phase === 'departing') {
      ctx.fillStyle = 'rgba(8,13,34,0.63)';
      ctx.fillRect(W, 0, stoneOverlap(), H / 2 - mouthHalf());
      ctx.fillRect(W, H / 2 + mouthHalf(), stoneOverlap(), H / 2 - mouthHalf());
    }
    if (run.phase !== 'arrival') {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 251, 42, 117 * (run.phase === 'intro' ? smooth(run.age / 0.18) : 1));
      ctx.clip();
      ctx.fillStyle = '#322327';
      ctx.fillRect(0, 250, 40, 120);
      for (let x = 0; x < 37; x += 8) {
        ctx.fillStyle = x % 3 ? '#785239' : '#58392c';
        ctx.fillRect(x, 251, 7, 117);
        ctx.fillStyle = '#a67a54';
        ctx.fillRect(x + 1, 251, 1, 117);
      }
      for (const y of [263, 349]) {
        ctx.fillStyle = '#3c4045';
        ctx.fillRect(0, y, 39, 9);
        for (const x of [6, 19, 32]) ellipse(ctx, x, y + 4, 2, 2, '#a28e74');
      }
      ctx.restore();
    }
  }

  const treasurePhases = ['pieces', 'approach', 'chest', 'opening', 'orb', 'breach', 'exit', 'departing'];
  function treasureNiche(ctx, covered, exposure, foreground = false) {
    ctx.save();
    ctx.globalAlpha *= exposure;
    const inset = new Path2D('M -74 24 L -62 -16 L -27 -39 L 45 -41 L 74 -13 L 67 31 L 25 44 L -45 42 Z');
    const recess = new Path2D();
    recess.addPath(inset, new DOMMatrix().translate(chest.x, chest.y));
    ctx.fillStyle = '#171b26';
    ctx.strokeStyle = '#69727a';
    ctx.lineWidth = 4;
    if (!foreground) {
      ctx.save();
      const rock = new Path2D();
      arenaLayout(false).shapes.forEach(shape => rock.addPath(shape.outline));
      ctx.clip(rock);
      ctx.fill(recess);
      ctx.stroke(recess);
      ctx.restore();
    }
    ctx.clip(recess);
    treasure(ctx, covered);
    ctx.restore();
  }

  function treasure(ctx, covered) {
    ctx.save();
    ctx.translate(chest.x, chest.y);
    ellipse(ctx, 1, 37, 62, 11, '#0d1723a0');
    const front = new Path2D('M -48 -9 L 45 -9 L 44 26 Q 43 34 36 36 H -38 Q -45 35 -46 29 Z');
    const side = new Path2D('M 45 -9 L 61 -20 L 59 21 L 44 33 Z');
    ctx.fillStyle = '#55382f';
    ctx.fill(side);
    const oak = ctx.createLinearGradient(0, -10, 0, 37);
    oak.addColorStop(0, '#ab7952');
    oak.addColorStop(1, '#55352c');
    ctx.fillStyle = oak;
    ctx.fill(front);
    ctx.strokeStyle = '#352731';
    ctx.lineWidth = 3;
    ctx.stroke(front);
    for (const y of [5, 19, 30]) {
      ctx.strokeStyle = '#55352d';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-44, y);
      ctx.bezierCurveTo(-20, y + 4, 18, y - 4, 43, y + 1);
      ctx.stroke();
    }
    for (const x of [-38, 28]) {
      ctx.fillStyle = '#ad8860';
      ctx.fillRect(x, -9, 10, 43);
      ctx.fillStyle = '#e2b879';
      ctx.fillRect(x + 1, -7, 2, 38);
      for (const y of [0, 13, 27]) ellipse(ctx, x + 5, y, 2, 2, '#5c483c');
    }
    ctx.fillStyle = '#c39a69';
    ctx.fill(new Path2D('M -10 -6 H 11 V 9 Q 1 20 -10 9 Z'));
    ctx.fillStyle = '#483030';
    ctx.fill(new Path2D('M -2 3 A 3 3 0 1 1 3 3 L 4 10 H -3 Z'));
    if (!covered) {
      ctx.restore();
      return;
    }
    ctx.translate(0, -9);
    const lid = new Path2D('M -49 0 Q -47 -22 -29 -26 H 44 Q 61 -20 62 -11 L 45 0 Z');
    ctx.fillStyle = '#875438';
    ctx.fill(lid);
    ctx.strokeStyle = '#bb9568';
    ctx.lineWidth = 2.5;
    ctx.stroke(lid);
    ctx.stroke(new Path2D('M -36 -1 Q -35 -16 -24 -26 M 28 -1 Q 30 -17 41 -26 M -45 -9 Q 2 -17 58 -16'));
    ctx.restore();
  }

  const orbArt = new Image();
  orbArt.src = 'media/game/orb.webp';

  function orb(ctx, run) {
    const rising = run.phase === 'orb' ? smooth(run.age / riseTime) : 1;
    const center = { x: chest.x, y: chest.y - 143 * rising + Math.sin(run.time * 2) * 5 * rising };
    ctx.save();
    ctx.globalAlpha *= rising;
    const beamProgress = run.phase === 'orb' ? smooth((run.age - beamAt) / beamTime) : 1;
    if (beamProgress > 0) {
      ctx.save();
      ctx.globalAlpha *= beamProgress;
      ctx.beginPath();
      ctx.moveTo(center.x, center.y);
      ctx.lineTo(W, H / 2 - 40);
      ctx.lineTo(W, H / 2 + 40);
      ctx.closePath();
      const beam = ctx.createLinearGradient(center.x, 0, W, 0);
      beam.addColorStop(0, '#acdcff6b');
      beam.addColorStop(0.65, '#acdcff50');
      beam.addColorStop(1, '#acdcff00');
      ctx.fillStyle = beam;
      ctx.fill();
      ctx.restore();
    }
    const light = ctx.createRadialGradient(center.x, center.y, 14, center.x, center.y, 119);
    light.addColorStop(0, '#addfffbc');
    light.addColorStop(1, '#6ad4f900');
    ellipse(ctx, center.x, center.y, 119, 119, light);
    const glass = ctx.createRadialGradient(center.x - 13, center.y - 18, 2, center.x, center.y, 45);
    glass.addColorStop(0, '#edffff');
    glass.addColorStop(0.47, '#8cceee');
    glass.addColorStop(1, '#3b69ac');
    ellipse(ctx, center.x, center.y, 45, 45, glass);
    if (orbArt.naturalWidth) ctx.drawImage(orbArt, center.x - 45, center.y - 45, 90, 90);
    ctx.restore();
  }

  function speech(ctx, name, line, anchor) {
    ctx.save();
    ctx.font = '600 20px Archivo, sans-serif';
    const lines = [''];
    for (const word of line.split(' ')) {
      const i = lines.length - 1;
      const next = lines[i] ? lines[i] + ' ' + word : word;
      if (ctx.measureText(next).width > 390) lines.push(word);
      else lines[i] = next;
    }
    const width = Math.max(180, ...lines.map(text => ctx.measureText(text).width + 42));
    const height = 54 + lines.length * 25;
    const x = clamp(anchor.x - width / 2, 45, W - width - 45);
    const y = clamp(anchor.y - height - 40, 48, H - height - 80);
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 18);
    ctx.fillStyle = '#171c2bee';
    ctx.fill();
    ctx.strokeStyle = '#c5a779';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const tail = clamp(anchor.x, x + 26, x + width - 26);
    ctx.beginPath();
    ctx.moveTo(tail - 10, y + height - 1);
    ctx.lineTo(tail, y + height + 15);
    ctx.lineTo(tail + 10, y + height - 1);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#efc78c';
    ctx.fillText(name, x + 21, y + 28);
    ctx.fillStyle = '#fff6e6';
    lines.forEach((text, i) => ctx.fillText(text, x + 21, y + 56 + i * 25));
    ctx.restore();
  }

  function label(ctx, text, x, y, size, color = '#fff2db') {
    ctx.font = `700 ${size}px Archivo, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  function hud(ctx, run) {
    game.paintCaveHealth(ctx, run.hp, W / 2, H - 30, run.tuning.player_health);
    ctx.save();
    ctx.translate(W / 2, 56);
    const frame = new Path2D('M -168 4 Q -170 -15 -150 -24 H -30 Q -20 -37 0 -37 Q 20 -37 30 -24 H 150 Q 170 -15 168 4 L 150 23 H -150 Z');
    const enamel = ctx.createLinearGradient(0, -36, 0, 25);
    enamel.addColorStop(0, '#623e55');
    enamel.addColorStop(1, '#241d34');
    ctx.fillStyle = enamel;
    ctx.fill(frame);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#b88e72';
    ctx.stroke(frame);
    const arms = [
      'M 7 31 C 56 46 112 41 157 22 C 192 8 179 -27 155 -28 C 143 -30 140 -42 151 -45',
      'M 12 30 C 47 45 84 25 109 25 C 139 26 139 42 162 39 C 175 37 182 29 178 21',
      'M 13 29 C 49 27 77 37 94 32 C 120 24 105 13 119 13',
      'M 10 31 C 32 49 58 48 66 40 C 75 31 65 24 55 28'
    ].map(path => new Path2D(path));
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      ctx.lineCap = 'round';
      arms.forEach((path, i) => {
        ctx.lineWidth = 14 - i * 1.7;
        ctx.strokeStyle = '#3d253d';
        ctx.stroke(path);
        ctx.lineWidth -= 3;
        ctx.strokeStyle = ['#9e6159', '#ad6d60', '#b97a65', '#8c4c52'][i];
        ctx.stroke(path);
      });
      for (const [x, y] of [[43, 41], [55, 42], [77, 39], [91, 37], [104, 33], [120, 32],
        [135, 33], [149, 39], [163, 39], [174, 33], [172, 13], [180, 1], [179, -11], [172, -21], [162, -27]]) {
        ellipse(ctx, x, y, 3.2, 2.4, '#ecc1a0');
        ellipse(ctx, x, y, 1.4, 1.1, '#934f4e');
      }
      ctx.restore();
    }
    const head = ctx.createRadialGradient(-8, 23, 3, 0, 33, 29);
    head.addColorStop(0, '#c27860');
    head.addColorStop(1, '#62374d');
    ellipse(ctx, 0, 32, 30, 23, head);
    for (const x of [-11, 11]) {
      ellipse(ctx, x, 30, 7, 5.2, '#e5b075');
      ctx.save();
      ctx.translate(x, 30);
      ctx.scale(0.4, 0.48);
      ctx.fillStyle = '#302039';
      ctx.fill(pupil);
      ctx.restore();
    }
    ctx.fillStyle = '#1b1627';
    ctx.beginPath(); ctx.roundRect(-124, 6, 248, 11, 5); ctx.fill();
    if (run.bossHp > 0) {
      const health = ctx.createLinearGradient(0, 6, 0, 17);
      health.addColorStop(0, '#e98d91');
      health.addColorStop(1, '#a34667');
      ctx.fillStyle = health;
      ctx.beginPath(); ctx.roundRect(-123, 7, 246 * run.bossHp / run.tuning.boss_health, 9, 4); ctx.fill();
    }
    label(ctx, 'The Octopus', 0, -4, 20);
    ctx.restore();
  }

  function draw(room, _dt, transit) {
    const run = room.octopus;
    if (!run) return;
    const ctx = game.ctx;
    const white = run.phase === 'farewell';
    const dead = white || ['vision-return', 'slice', 'pieces'].includes(run.phase);
    const line = run.phase === 'intro' ? dialogue(run, opening) : null;
    const visionAge = run.age - visionPause;
    const visionLine = white && farewell[Math.floor(visionAge / lineTime)];
    const focus = visionLine?.[2] && !Portfolio.reduceMotion.matches;
    const visionFish = { x: 290, y: 320, facing: 1, angle: 0 };
    ctx.save();
    ctx.scale(game.view.w / W, game.view.h / H);
    if (white) {
      game.paintVisionGround(ctx, W, H);
      ellipse(ctx, 290, 417, 100, 12, '#c3c2b74f');
      ellipse(ctx, 752, 472, 181, 14, '#c3c2b75c');
    } else {
      cavern(ctx, room, run);
      if (treasurePhases.includes(run.phase)) {
        const covered = ['pieces', 'approach', 'chest'].includes(run.phase);
        treasureNiche(ctx, covered, run.phase === 'pieces' ? smooth(run.age / 1.8) : 1);
      }
    }
    ctx.save();
    if (focus) {
      ctx.translate(W / 2, H * 0.53);
      ctx.scale(1.48, 1.48);
      ctx.translate(visionLine[0] === 'Fish' ? -visionFish.x : -723, -331);
    }
    if (run.phase === 'warp' && !Portfolio.reduceMotion.matches) {
      const zoom = smooth(run.age / 0.85);
      const center = point(run.fish, boss, 0.5);
      ctx.translate(center.x, center.y);
      ctx.transform(1 + zoom * 0.52, -zoom * 0.12, zoom * 0.10, 1 + zoom * 0.52, 0, 0);
      ctx.translate(-center.x, -center.y);
    }
    if (run.phase === 'pieces') {
      const t = smooth(run.age / 1.8);
      corpseCtx.clearRect(0, 0, W, H);
      creature(corpseCtx, run, true, false);
      for (const { polygon, angle } of run.chunks) {
        ctx.save();
        ctx.globalAlpha = 1 - t;
        ctx.translate(Math.cos(angle) * 66 * t, Math.sin(angle) * 66 * t);
        ctx.beginPath();
        polygon.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(corpseCanvas, 0, 0);
        ctx.restore();
      }
    } else if (!treasurePhases.includes(run.phase)) {
      ctx.save();
      if (white) ctx.translate(-135, -37);
      creature(ctx, run, dead, white);
      ctx.restore();
    }
    if (['orb', 'breach', 'exit', 'departing'].includes(run.phase)) {
      const dim = run.phase === 'orb' ? smooth(run.age / riseTime) : 1;
      ctx.fillStyle = `rgba(8,13,34,${0.63 * dim})`;
      ctx.fillRect(0, 0, W, H);
      orb(ctx, run);
      ctx.save();
      ctx.filter = `brightness(${1 - 0.56 * dim})`;
      treasureNiche(ctx, false, 1, true);
      ctx.restore();
      if (!transit) {
        ctx.save();
        ctx.scale(W / game.view.w, H / game.view.h);
        game.paintWallBreak(room);
        ctx.restore();
      }
    }
    if (run.phase === 'opening' && run.age < breakTime) {
      const age = run.age;
      ctx.save();
      ctx.globalAlpha = 1 - smooth(age / breakTime);
      for (const piece of run.lidPieces) {
        ctx.save();
        ctx.translate(chest.x + piece.x + piece.vx * age,
          chest.y + piece.y + piece.vy * age + 210 * age * age);
        ctx.rotate(piece.spin * age);
        ctx.fillStyle = piece.metal ? '#b58b61' : '#a36a44';
        ctx.strokeStyle = '#55352d';
        ctx.beginPath();
        ctx.moveTo(-piece.size, -2);
        ctx.lineTo(piece.size * 0.7, -4);
        ctx.lineTo(piece.size, 1);
        ctx.lineTo(-piece.size * 0.5, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }
    for (const shot of run.shots) {
      ellipse(ctx, shot.x, shot.y, 8, 8, '#64dcd988');
      ellipse(ctx, shot.x - 2, shot.y - 2, 3, 2, '#d5fff7');
    }
    for (const hit of white ? [] : run.blood) {
      const age = run.time - hit.at;
      ctx.save();
      ctx.globalAlpha *= clamp(1 - age / 0.95, 0, 1);
      const cloud = ctx.createRadialGradient(hit.x, hit.y, 4, hit.x, hit.y, 24 + age * 18);
      cloud.addColorStop(0, '#f14950cc');
      cloud.addColorStop(1, '#b9153300');
      ellipse(ctx, hit.x, hit.y, 24 + age * 18, 24 + age * 18, cloud);
      for (const drop of hit.drops) {
        const drift = (1 - Math.exp(-3 * age)) / 3;
        ellipse(ctx, hit.x + drop.vx * drift, hit.y + drop.vy * drift,
          drop.r * (1 + age), drop.r * 0.7, '#d73243', Math.atan2(drop.vy, drop.vx));
      }
      ctx.restore();
    }
    for (const shot of run.ink) ellipse(ctx, shot.x, shot.y, 14, 9, '#26142e', shot.angle);
    if (!transit) {
      if (run.cut) paintSliceTrail(ctx, run);
      paintFish(ctx, white ? { ...run, fish: visionFish } : run);
    }
    const cuts = run.phase === 'slice' ? [...run.cuts, run.cut].filter(Boolean) : [];
    for (const cut of cuts) {
      const progress = smooth((cut.age - cut.lead) / slashTime);
      if (progress <= cut.streakStart) continue;
      const start = point(cut.a, cut.b, cut.streakStart);
      const tip = point(cut.a, cut.b, Math.min(progress, cut.streakEnd));
      const angle = Math.atan2(tip.y - start.y, tip.x - start.x);
      const nx = -Math.sin(angle), ny = Math.cos(angle);
      const mid = point(start, tip, 0.5);
      for (const [width, tint] of [[7, '#a6d5e8'], [3.6, '#fff']]) {
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.quadraticCurveTo(mid.x + nx * width, mid.y + ny * width, tip.x, tip.y);
        ctx.quadraticCurveTo(mid.x - nx * width, mid.y - ny * width, start.x, start.y);
        ctx.fillStyle = tint;
        ctx.fill();
      }
    }
    ctx.restore();
    if (!transit && line) {
      const anchor = line[0] === 'Fish' ? run.fish : boss;
      speech(ctx, line[0], line[1], anchor);
      label(ctx, 'Press Space to skip', W / 2, H - 18, 16);
    }
    if (!transit && run.phase === 'play') hud(ctx, run);
    if (!transit && run.phase === 'slice' && !run.cut) label(ctx, 'Slice him up.', W / 2, H - 85, 24, '#ffe09a');
    if (!transit && run.phase === 'orb' && run.age >= 5 && run.age < 9) {
      speech(ctx, 'Fish', run.age < 7 ? "It's…" : '…beautiful…', run.fish);
    }
    if (visionLine) {
      const age = visionAge % lineTime;
      game.paintVisionSpeech(ctx, visionLine, smooth(Math.min(age / 0.26, (lineTime - age) / 0.25)), W, H);
      label(ctx, 'Press Space to skip', W / 2, H - 15, 15, '#59493c');
    }
    const fade = run.phase === 'warp' ? smooth(run.age / 0.85)
      : white ? Math.max(1 - run.age / 0.45, smooth((run.age - visionEnd) / visionFade))
      : run.phase === 'vision-return' ? 1 - smooth(run.age / returnFade) : 0;
    if (fade > 0) {
      ctx.fillStyle = `rgba(255,255,255,${fade})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (!transit && run.inkSplashes.length) paintInkSplashes(ctx, run.inkSplashes);
    ctx.restore();
  }

  return {
    setup, draw, steer, tap, action, continuous: true,
    showDeath: room => room.octopus?.phase === 'failed',
    ahead: () => [arenaWater, () => arenaStone(false), () => arenaStone(true)],
    adaptiveResolution: room => room.octopus?.phase === 'play',
    solids: () => [],
    holds: room => !!room.octopus && !room.won,
    drawsOwnFrame: true,
    keepFrame: room => !!room.octopus,
    fishEffect: room => ({ alpha: room.octopus ? 0 : 1 }),
    inset: () => ({
      x: (W - exitX) * game.view.w / W,
      top: game.borderTop(),
      y: game.border()
    }),
    breakWallTexture() {
      const wall = arenaStone(false);
      const snapshot = game.bake('octopus-breach:' + mouthHalf() + ':' + stoneOverlap(), wall.width, H, () => {
        const ctx = game.ctx;
        ctx.drawImage(wall, 0, 0);
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = 'rgba(8,13,34,0.63)';
        ctx.fillRect(0, 0, wall.width, H);
      }, 1);
      const scale = game.view.w / W;
      return [snapshot, -stoneOverlap() * scale, 0, wall.width * scale, game.view.h];
    },
    transitionWater: tunnelColor,
    transitionFishLength: () => fishLength * game.view.w / W,
    crosshair: room => room.octopus?.phase === 'play',
    drawCursor: game.drawAimCursor,
    hideGoal: room => !['play', 'chest', 'exit'].includes(room.octopus?.phase),
    collapseHint: room => room.octopus?.phase === 'play',
    hintStage: room => room.octopus?.phase,
    goal: room => ({
      chest: 'Dash into the chest to open it.',
      exit: 'Swim into the tunnel.'
    })[room.octopus?.phase]
  };
});
