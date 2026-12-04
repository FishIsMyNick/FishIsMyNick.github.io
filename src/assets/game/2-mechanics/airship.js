/* The first World 3 room. World coordinates use one 1000 × 600 unit screen. */
(() => {
  'use strict';

  Portfolio.game.mechanic('airship', game => {
    const { clamp, lerp, rand } = game;
    const width = 1000, height = 600;
    const worldWidth = width * 3, surface = height * 3;
    const gravity = height;
    const diveArcTime = 1.7;
    const diveLaunchSpeed = 200;
    const splashDuration = 1.85;
    const balloonHeight = 1.2;
    const balloonOffset = 104 + 50 * (balloonHeight - 1);
    const colors = { fish: '#ff6b2c', puffer: '#e1a15e', jelly: '#c98ce4', shark: '#668ba2' };

    function shiftWind(run) {
      run.wind = rand(22, 67) * (Math.random() < 0.5 ? -1 : 1);
      run.windAt = run.time + rand(10, 15);
    }

    function setup(room) {
      const t = room.balance.airship;
      const escort = { scale: 0.82, damage: t.escort_damage, interval: [t.escort_interval_min, t.escort_interval_max],
        speed: width * 0.78 * t.enemy_shot_speed, range: width * 0.65, handling: 0.52 * t.enemy_handling };
      const fleet = [
        { pilot: 'fish', hp: t.player_health, scale: 1, damage: t.player_damage, interval: t.player_interval,
          speed: t.player_shot_speed, handling: t.player_handling },
        { ...escort, pilot: 'puffer', hp: t.puffer_health },
        { ...escort, pilot: 'jelly', hp: t.jelly_health },
        { pilot: 'shark', hp: t.shark_health, scale: 1.26, damage: t.shark_damage, interval: t.shark_interval,
          speed: width * 1.2 * t.enemy_shot_speed, range: width * 1.12, handling: 0.52 * t.enemy_handling }
      ];
      const ships = fleet.map((spec, i) => ({
        ...spec, maxHp: spec.hp, x: [840, 1240, 1410, 1710][i],
        y: surface - [68, 440, 570, 490][i], vx: 0, vy: 0,
        aim: i ? Math.PI : 0, nextShot: 0, fired: -10, lift: 0, fans: [{ phase: 0, speed: 0 }, { phase: 0, speed: 0 }], cracks: [], tears: []
      }));
      room.flight = {
        stats: game.world3Stats(room),
        ships, shots: [], blasts: [], time: 0, phaseTime: 0, phase: room.review ? 'fight' : 'intro',
        wind: 0, windAt: 0, camera: { x: 0, y: surface + 35 }
      };
      if (room.review) {
        ships[0].y = surface - 410;
        room.flight.camera.x = ships[0].x - width / 2;
        room.flight.camera.y = ships[0].y - height / 2;
      }
      if (room.review && room.reviewScenario === 1) {
        ships[3].x = ships[0].x + 255;
        ships[3].y = ships[0].y - 42;
        room.flight.previewStrike = true;
      }
      shiftWind(room.flight);
      room.flight.sockWind = room.flight.wind;
      game.paintNext(() => seaWall(0), () => seaWall(1), () => seaWall(2));
    }

    function point(run, x, y) {
      return { x: (x - run.camera.x) / width * game.view.w, y: (y - run.camera.y) / height * game.view.h };
    }

    function aimAt(run, x, y) {
      return { x: run.camera.x + x / game.view.w * width, y: run.camera.y + y / game.view.h * height };
    }

    function visible(run, ship) {
      return ship.x >= run.camera.x && ship.x <= run.camera.x + width &&
        ship.y >= run.camera.y && ship.y <= run.camera.y + height;
    }

    function shipInView(run, ship) {
      const s = ship.scale;
      const halfWidth = 56 * s;
      const y = ship.y - run.camera.y;
      const x = ship.x - run.camera.x;
      return x + halfWidth > 0 && x - halfWidth < width &&
        y + Math.max(62, 46 + Math.sin(ship.aim) * 38) * s > 0 &&
        y - (balloonOffset + 48 * balloonHeight) * s < height;
    }

    function cannon(ship) {
      return { x: ship.x + Math.cos(ship.aim) * 37 * ship.scale,
        y: ship.y + (38 + Math.sin(ship.aim) * 37) * ship.scale };
    }

    const cannonSound = ship => game.sound()?.cannon?.(ship.damage);

    function shoot(run, ship) {
      if (run.phase !== 'fight' || ship.hp <= 0 || run.time < ship.nextShot) return;
      const muzzle = cannon(ship);
      run.shots.push({ ...muzzle, owner: ship, vx: Math.cos(ship.aim) * ship.speed,
        vy: Math.sin(ship.aim) * ship.speed, trail: [{ ...muzzle }], age: 0 });
      addBlast(run, muzzle.x, muzzle.y, 28 * ship.scale, ship.aim);
      ship.fired = run.time;
      ship.nextShot = run.time + (Array.isArray(ship.interval) ? rand(...ship.interval) : ship.interval);
      if (ship.pilot === 'fish' || visible(run, ship)) cannonSound(ship);
    }

    function tap(room, x, y) {
      const run = room.flight;
      if (run?.phase !== 'fight') return;
      const ship = run.ships[0];
      const goal = aimAt(run, x, y);
      ship.aim = Math.atan2(goal.y - ship.y - 38, goal.x - ship.x);
      shoot(run, ship);
    }

    // Entry time of a projectile segment into an axis-aligned hit region.
    function hitTime(x, y, dx, dy, cx, cy, rx, ry) {
      let first = 0, last = 1;
      for (const [p, d, low, high] of [[x, dx, cx - rx, cx + rx], [y, dy, cy - ry, cy + ry]]) {
        if (d === 0) {
          if (p < low || p > high) return Infinity;
          continue;
        }
        const a = (low - p) / d, b = (high - p) / d;
        first = Math.max(first, Math.min(a, b));
        last = Math.min(last, Math.max(a, b));
        if (first > last) return Infinity;
      }
      return first;
    }

    function addBlast(run, x, y, size, angle) {
      const particles = Array.from({ length: 9 }, () => ({
        angle: angle === undefined ? rand(0, Math.PI * 2) : angle + rand(-0.43, 0.43),
        distance: rand(0.55, 1.3), radius: rand(0.13, 0.32)
      }));
      run.blasts.push({ x, y, size, particles, at: run.time, duration: angle === undefined ? 0.56 : 0.36 });
    }

    function bowlCrack(x, y) {
      const angle = Math.atan2((y - 6) / 25, x / 27) + rand(-0.28, 0.28);
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const start = [dx * 32, 6 + dy * 31];
      const edge = [dx * 23, 6 + dy * 18];
      const kink = rand(-4, 4);
      const elbow = [edge[0] - dy * kink, edge[1] + dx * kink];
      const bend = [elbow[0] - dx * 5 + dy * 3, elbow[1] - dy * 5 - dx * 3];
      return [[start, elbow, bend, [bend[0] - dx * 4, bend[1] - dy * 4]],
        [elbow, [elbow[0] - dx * 3 - dy * 5, elbow[1] - dy * 3 + dx * 5]]];
    }

    function damage(ship, part, amount, run, impact) {
      if (ship.pilot === 'fish' && amount > 0) game.sound()?.thump?.(0.9);
      if (impact) {
        const x = (impact.x - ship.x) / ship.scale;
        const y = (impact.y - ship.y) / ship.scale;
        if (part === 'bowl') ship.cracks.push(...bowlCrack(x, y));
        else ship.tears.push({ x: x * 0.88, y: (y + balloonOffset) * 0.83 / balloonHeight, size: rand(4, 8) + amount * 0.35,
          angle: rand(0, Math.PI), curl: rand(-0.35, 0.35) });
        addBlast(run, impact.x, impact.y, 12 + amount * 3.8);
        if (part === 'bowl') game.sound()?.tap(0.8);
        else game.sound()?.shipHit?.();
      }
      const lost = Math.min(ship.hp, amount);
      ship.hp -= lost;
      if (ship.pilot === 'fish') {
        run.stats.damageTaken += lost;
      } else if (impact && !run.previewStrike) {
        run.stats.damageDealt += lost;
        if (lost > 0 && !ship.hp) {
          run.stats.enemiesKilled++;
          ship.killedByFish = true;
        }
      }
      ship.hitAt = run.time;
      if (ship.hp > 0) return;
      ship.wreck = part;
      if (ship.pilot !== 'fish') {
        const facing = Math.sign(run.ships[0].x - ship.x) || 1;
        ship.fall = startFall(ship, facing);
      }
      if (part === 'bowl') {
        ship.detached = { x: ship.x, y: ship.y - balloonOffset * ship.scale };
        ship.vy = Math.max(ship.vy, 75);
        game.sound()?.shatter(0.55);
      } else {
        if (impact) ship.fire = { x: (impact.x - ship.x) * 0.76 / ship.scale,
          y: (impact.y - ship.y) * 0.76 / ship.scale - balloonOffset * 0.24, at: run.time };
        ship.vy = Math.max(ship.vy, 35);
        game.sound()?.crumble(0.45);
      }
    }

    function projectiles(run, dt, canHit = true) {
      for (const shot of run.shots) {
        const dx = shot.vx * dt, dy = (shot.vy + gravity * dt / 2) * dt;
        let first = Infinity, target, part;
        for (const ship of canHit ? run.ships : []) {
          if (ship.hp <= 0 || (ship.pilot === 'fish') === (shot.owner.pilot === 'fish')) continue;
          const s = ship.scale;
          const balloon = hitTime(shot.x, shot.y, dx, dy, ship.x, ship.y - balloonOffset * s, 49 * s, 45 * s * balloonHeight);
          const bowl = hitTime(shot.x, shot.y, dx, dy, ship.x, ship.y + 5 * s, 27 * s, 26 * s);
          if (Math.min(balloon, bowl) >= first) continue;
          first = Math.min(balloon, bowl);
          target = ship;
          part = balloon < bowl ? 'balloon' : 'bowl';
        }
        if (target) {
          const amount = shot.owner.pilot === 'fish' ? game.playerDamage(shot.owner.damage) : shot.owner.damage;
          if (amount > 0) damage(target, part, amount, run, { x: shot.x + dx * first, y: shot.y + dy * first });
        }
        const previous = shot.trail.at(-1);
        if (Math.hypot(shot.x - previous.x, shot.y - previous.y) >= 9) {
          shot.trail.push({ x: shot.x, y: shot.y });
          if (shot.trail.length > 8) shot.trail.shift();
        }
        shot.spent = !!target;
        shot.x += dx;
        shot.y += dy;
        shot.vy += gravity * dt;
        shot.age += dt;
      }
      run.shots = run.shots.filter(s => !s.spent && s.age < 4 && s.y < surface && s.x > -60 && s.x < worldWidth + 60);
    }

    function moveShip(run, ship, dt, direction, thrust) {
      const s = ship.scale;
      const lift = clamp((ship.y - 120) / (height - 120), 0, 1);
      const maneuver = ship.handling;
      for (const [index, fan] of ship.fans.entries()) {
        const side = index * 2 - 1;
        const target = Math.max(0, -side * direction) * 28;
        fan.speed = lerp(fan.speed, target, 1 - Math.exp(-5 * dt));
        fan.phase += side * fan.speed * dt;
      }
      ship.lift = thrust * lift;
      ship.vx += (direction * 460 * maneuver / s + run.wind / s - ship.vx * 1.2) * dt;
      ship.vy += (145 - ship.lift * 425 / s - ship.vy * 1.4) * dt * maneuver;
      const x = ship.x + ship.vx * dt;
      ship.x = clamp(x, 58 * s, worldWidth - 58 * s);
      if (x !== ship.x) ship.vx = 0;
      ship.y = Math.max(120 * s, ship.y + ship.vy * dt);
      if (ship.y === 120 * s) ship.vy = Math.max(0, ship.vy);
      if (ship.y + 35 * s >= surface) damage(ship, 'balloon', ship.hp, run);
    }

    function enemy(run, ship, i, dt) {
      const [fish, , , boss] = run.ships;
      const fleeing = boss.hp <= 0;
      const dx = fish.x - ship.x, dy = fish.y - ship.y;
      const screen = dx >= 0 ? 1 : -1;
      const targetX = fleeing ? (ship.x <= fish.x ? 0 : worldWidth) :
        i === 3 ? fish.x - screen * 470 : lerp(fish.x, boss.x, i === 1 ? 0.44 : 0.66);
      const targetY = fleeing ? 155 : i === 3 ? fish.y - 75 : lerp(fish.y, boss.y, 0.48) + (i === 1 ? -90 : 105);
      moveShip(run, ship, dt, clamp((targetX - ship.x) / 125, -1, 1), clamp((ship.y - targetY + 45) / 105, 0, 1));
      if (fleeing && (ship.x <= 59 * ship.scale || ship.x >= worldWidth - 59 * ship.scale)) ship.fled = true;
      const travel = Math.min(1.2, Math.hypot(dx, dy) / ship.speed);
      const aimSway = Math.sin(run.time * 3 + i) * (i === 3 ? 0.24 : 0.16);
      ship.aim = Math.atan2(dy - 38 * ship.scale - gravity * travel * travel / 2, dx) + aimSway;
      if (!fleeing && run.phaseTime > 1.2 && visible(run, ship) &&
          Math.hypot(dx, dy) < ship.range) shoot(run, ship);
    }

    function moveSurvivors(run, dt) {
      run.ships.slice(1).forEach((ship, index) => {
        if (ship.hp > 0 && !ship.fled) enemy(run, ship, index + 1, dt);
      });
    }

    function wreckTop(ship) {
      return ship.y - (ship.wreck === 'bowl' ? 28 : balloonOffset + 48 * balloonHeight) * ship.scale;
    }

    function wreckage(run, dt) {
      const lost = run.phase === 'sinking' || run.phase === 'failed';
      for (const ship of lost ? run.ships.slice(0, 1) : run.ships) {
        if (!ship.wreck) continue;
        if (ship.fall) advanceFall(ship.fall, dt);
        if (ship.detached) {
          ship.detached.x += run.wind * dt * 0.3;
          ship.detached.y -= dt * 108;
        }
        let end = surface + (ship.wreck === 'balloon' ? 145 : 35);
        if (run.phase === 'victory' && ship === run.ships[3]) {
          end = Math.max(end, run.camera.y + height + ship.y - wreckTop(ship) + 2);
        }
        if (ship.y >= end) continue;
        ship.vy = Math.min(ship.wreck === 'balloon' ? 170 : 450, ship.vy + dt * 240);
        ship.y = Math.min(end, ship.y + ship.vy * dt);
        ship.x += ship.vx * dt * 0.22;
        if (!ship.splashed && ship.y >= surface) {
          ship.splashed = true;
          if (visible(run, ship)) game.sound()?.splash(0.65);
        }
      }
    }

    function startFall(ship, facing = 1) {
      const y = Math.min(surface - 1, ship.y + 6);
      return { x: ship.x, y, startY: y, vx: ship.vx * 0.45, vy: Math.max(0, ship.vy), angle: 0, facing };
    }

    function advanceFall(fall, dt) {
      fall.vy = Math.min(540, fall.vy + dt * 510);
      fall.x = clamp(fall.x + fall.vx * dt, 0, worldWidth);
      fall.y = Math.min(surface, fall.y + fall.vy * dt);
      const drop = (fall.y - fall.startY) / (surface - fall.startY);
      fall.angle = -Math.PI * smooth(clamp(drop, 0, 1));
    }

    function camera(run, x, y, dt) {
      const ease = 1 - Math.exp(-5 * dt);
      const diving = run.phase === 'dive';
      const start = diving ? run.diveStart : null;
      let targetX = clamp((start?.x ?? x) - width / 2, 0, worldWidth - width);
      let targetY = clamp((start ? start.y - 6 : y) - height / 2, 0, surface - height + 140);
      if (diving) {
        // Ease from the bowl's combat framing to Fish's unrestricted path.
        const blend = smooth(clamp(run.phaseTime / 0.85, 0, 1));
        const focus = lerp(0.5, 0.65, clamp((y - surface) / 120, 0, 1));
        const diveY = clamp(y - height * focus, 0, surface - height * 0.1);
        targetX = lerp(targetX, x - width / 2, blend);
        targetY = lerp(targetY, diveY, blend);
      }
      run.camera.x = lerp(run.camera.x, targetX, ease);
      run.camera.y = lerp(run.camera.y, targetY, ease);
    }

    const swimTime = 0.82;
    const surfaceTime = 2.2;
    const landingTime = 3.58;
    const settleTime = landingTime + 0.34;
    const smooth = t => t * t * (3 - 2 * t);

    function bezier(a, b, c, d, t) {
      const ab = lerp(a, b, t), bc = lerp(b, c, t), cd = lerp(c, d, t);
      const left = lerp(ab, bc, t), right = lerp(bc, cd, t);
      return [lerp(left, right, t), right - left];
    }

    function exitWall(run) {
      const { w, h } = game.view;
      if (run.wall?.w === w && run.wall.h === h) return run.wall;
      const edge = game.border() / w * width;
      const gap = game.gapH() / h * height / 2;
      const top = surface + 35, middle = top + height / 2;
      const span = [top - 100, top + height + 100];
      const seed = 23;
      const left = -150;
      const tileWidth = Math.ceil(edge + 65 - left);
      const upper = game.makeRock([[left, top - 100], [edge, top - 100],
        [edge, middle - gap], [left, middle - gap]], [false, true, true, false], seed, span);
      const lower = game.makeRock([[left, top + height + 100], [left, middle + gap],
        [edge, middle + gap], [edge, top + height + 100]], [false, true, true, false], seed, span);
      const tile = game.bake(`airship-exit:${w}:${h}`, tileWidth, height, () => {
        game.ctx.translate(-left, -top);
        game.paintRock(upper, seed);
        game.paintRock(lower, seed);
      });
      return run.wall = { w, h, clear: edge + 65, tile, tileWidth, left, top };
    }

    function openingSwim(run, ship, dt) {
      const t = run.phaseTime;
      if (!run.entry) {
        const fish = game.fish;
        run.entry = { ...aimAt(run, fish.x, fish.y), len: fish.len * width / game.view.w };
      }
      const entry = run.entry;
      const clear = exitWall(run).clear;
      const riseX = Math.min(entry.x + clear + 90, ship.x - 350);
      const shoreX = ship.x - 165;
      if (t < swimTime) {
        const progress = t / swimTime;
        run.camera.x = clear * progress;
        return { x: lerp(entry.x, riseX, progress), y: entry.y, angle: 0, len: entry.len, alpha: 1 };
      }
      if (t < surfaceTime) {
        const progress = (t - swimTime) / (surfaceTime - swimTime);
        const [x, vx] = bezier(riseX, riseX + 125, shoreX - 22, shoreX, progress);
        const [y, vy] = bezier(entry.y, entry.y, surface + 132, surface + 6, progress);
        run.camera.x = lerp(clear, 340, smooth(progress));
        run.camera.y = lerp(surface + 35, surface - 370, smooth(progress));
        return { x, y, angle: Math.atan2(vy, vx), len: entry.len, alpha: 1 };
      }
      if (t < landingTime) {
        const jump = (t - surfaceTime) / (landingTime - surfaceTime);
        const [x, vx] = bezier(shoreX, shoreX + 22, ship.x, ship.x, jump);
        const [y, vy] = bezier(surface + 6, surface - 208, ship.y - 162, ship.y + 2, jump);
        return { x, y, angle: Math.atan2(vy, vx), len: lerp(entry.len, 28, smooth(jump)), alpha: 1 };
      }
      if (t < settleTime) {
        const settle = (t - landingTime) / (settleTime - landingTime);
        return { x: ship.x, y: ship.y + 2 + 4 * smooth(settle),
          angle: lerp(Math.PI / 2, 0, smooth(settle)), len: 28, alpha: 1 };
      }
      moveShip(run, ship, dt, 0, 0.85);
      if (ship.y < surface - 385) { run.phase = 'fight'; run.phaseTime = 0; }
      return { x: ship.x, y: ship.y, angle: 0, alpha: 0 };
    }

    function splashAtSurface(run, pose, diving) {
      const previous = run.pose;
      const fraction = previous && previous.y !== pose.y
        ? clamp((surface - previous.y) / (pose.y - previous.y), 0, 1) : 1;
      const power = diving ? 1.18 : 1;
      run.splash = {
        x: previous ? lerp(previous.x, pose.x, fraction) : pose.x,
        at: run.time, power,
        droplets: Array.from({ length: 32 }, (_, i) => ({
          vx: (i % 2 ? 1 : -1) * rand(24, 170) * power,
          vy: rand(75, 215) * power, size: rand(1.2, 4.4)
        }))
      };
      if (diving) game.sound()?.bigSplash();
      else game.sound()?.splash(0.75);
    }

    function steer(room, dt, [dx, dy]) {
      const run = room.flight;
      const ship = run.ships[0];
      run.time += dt;
      run.sockWind = lerp(run.sockWind, run.wind, 1 - Math.exp(-3.5 * dt));
      run.blasts = run.blasts.filter(blast => run.time - blast.at < blast.duration);
      run.phaseTime += dt;
      let pose = { x: ship.x, y: ship.y, alpha: 0, angle: 0 };
      if (run.phase !== 'fight' && run.shots.length) projectiles(run, dt, false);
      if (run.phase === 'intro') {
        pose = openingSwim(run, ship, dt);
        if (!run.bowlLanded && run.phaseTime >= landingTime) {
          run.bowlLanded = true;
          game.sound()?.splash(0.22);
        }
        if (run.pose?.y >= surface && pose.y < surface) splashAtSurface(run, pose, false);
      } else if (run.phase === 'fight') {
        if (run.previewStrike) {
          const shark = run.ships[3];
          damage(shark, 'bowl', shark.hp, run, { x: shark.x - 24, y: shark.y + 5 });
          run.previewStrike = false;
          run.previewEnding = true;
        }
        if (run.time >= run.windAt) shiftWind(run);
        moveShip(run, ship, dt, dx, dy < 0 ? 1 : 0);
        const aim = game.aim;
        if (aim.inside) {
          const p = aimAt(run, aim.x, aim.y);
          ship.aim = Math.atan2(p.y - ship.y - 38, p.x - ship.x);
          if (aim.firing) shoot(run, ship);
        }
        moveSurvivors(run, dt);
        projectiles(run, dt);
        if (ship.hp <= 0) {
          run.phase = 'sinking';
          run.phaseTime = 0;
          run.fall = startFall(ship);
          pose = { ...run.fall, len: 28, alpha: 1 };
        }
        else if (run.ships[3].hp <= 0) {
          run.phase = 'victory';
          run.phaseTime = 0;
          game.prepareRoom();
        }
      } else if (run.phase === 'sinking') {
        const fall = run.fall;
        advanceFall(fall, dt);
        pose = { ...fall, len: 28, alpha: 1 };
        if (fall.y === surface) {
          run.phase = 'failed';
          game.sound()?.splash(0.65);
        }
      } else if (run.phase === 'failed') {
        pose = run.pose;
      } else if (run.phase === 'victory') {
        moveSurvivors(run, dt);
        if (wreckTop(run.ships[3]) >= run.camera.y + height) {
          run.sharkOffscreenAt ??= run.phaseTime;
          if (run.phaseTime - run.sharkOffscreenAt >= 0.5) {
            run.phase = 'dive';
            run.phaseTime = 0;
            const direction = ship.x > worldWidth - 180 ? -1 : 1;
            // Convert the 60-degree screen angle to the battle's world coordinates.
            const scale = (game.view.h / height) / (game.view.w / width);
            const horizontalSpeed = diveLaunchSpeed * scale / Math.tan(Math.PI / 3);
            run.diveStart = { x: ship.x, y: ship.y + 6, direction, horizontalSpeed };
            game.sound()?.splash(0.18);
            pose = { x: ship.x, y: ship.y + 6, angle: Math.atan2(-diveLaunchSpeed, horizontalSpeed),
              facing: direction, len: 28, alpha: 1 };
            game.sound()?.eagle();
          }
        } else {
          run.sharkOffscreenAt = undefined;
        }
      } else if (run.phase === 'dive') {
        const t = run.phaseTime;
        moveSurvivors(run, dt);
        const start = run.diveStart;
        const launchSpeed = diveLaunchSpeed, acceleration = 242;
        const touchdown = (launchSpeed + Math.sqrt(launchSpeed ** 2 + 2 * acceleration * (surface - start.y))) / acceleration;
        const swimTime = Math.max(0, t - touchdown);
        const impactSpeed = acceleration * touchdown - launchSpeed;
        const swimSpeed = 260, waterDrag = 3;
        const y = t < touchdown ? start.y - launchSpeed * t + acceleration * t * t / 2 :
          surface + swimSpeed * swimTime + (impactSpeed - swimSpeed) * (1 - Math.exp(-waterDrag * swimTime)) / waterDrag;
        const reach = clamp(t / diveArcTime, 0, 1);
        const [distance, tangent] = bezier(0, start.horizontalSpeed * diveArcTime / 3, 116, 116, reach);
        const angle = Math.atan2(acceleration * Math.min(t, touchdown) - launchSpeed, tangent * 3 / diveArcTime);
        pose = { x: start.x + start.direction * distance, y, angle,
          facing: start.direction, len: lerp(28, 74, smooth(reach)), alpha: 1 };
        if (y >= surface && !run.diveSplash) {
          run.diveSplash = true;
          splashAtSurface(run, pose, true);
        }
        if (y >= surface + 180) {
          // Translate the battle into the sea's coordinate system around the jump.
          const waveOffset = start.x - seaMouth;
          run.stats.airshipCleared = true;
          run.stats.airshipBossOnly = run.ships[3].killedByFish &&
            !run.ships.slice(1, 3).some(escort => escort.killedByFish);
          run.stats.airshipSwept = run.ships.slice(1).every(enemy => enemy.killedByFish);
          game.beatRoom();
          if (game.nextRoom(room, { review: !!run.previewEnding, seaEntry: {
            x: pose.x - waveOffset, y: pose.y, angle: pose.facing < 0 ? Math.PI - pose.angle : pose.angle,
            facing: pose.facing, time: run.time, waveOffset,
            splash: run.splash && { ...run.splash, x: run.splash.x - waveOffset },
            camera: { x: run.camera.x - waveOffset, y: run.camera.y }
          } })) return { ...point(run, pose.x, pose.y), positioned: true, len: 76 * game.view.w / width };
          room.gone.right = room.opened.right = true;
          room.gone.bottom = room.opened.bottom = room.titled;
          run.phase = 'complete';
          return { x: game.view.w / 2, y: game.view.h / 2, positioned: true, len: 75 };
        }
      }
      wreckage(run, dt);
      if (run.phase !== 'intro' || run.phaseTime >= settleTime) {
        camera(run, pose.x, pose.y, dt);
      }
      run.pose = pose;
      return { ...point(run, pose.x, pose.y), positioned: true, facing: 1, len: pose.len ? pose.len / width * game.view.w : 76 };
    }

    function oval(ctx, x, y, rx, ry, color) {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }

    function shape(ctx, points, color) {
      ctx.beginPath();
      points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }

    function fillPath(ctx, path, color) {
      ctx.fillStyle = color;
      ctx.fill(new Path2D(path));
    }

    function drawShot(ctx, shot) {
      for (let i = 0; i < shot.trail.length; i++) {
        const { x, y } = shot.trail[i];
        const t = (i + 1) / shot.trail.length;
        oval(ctx, x, y, 2 + (1 - t) * 4, 2 + (1 - t) * 4, `rgba(194, 181, 156, ${t * 0.33})`);
      }
      const iron = ctx.createRadialGradient(shot.x - 2, shot.y - 2, 0.2, shot.x, shot.y, 5.5);
      iron.addColorStop(0, '#b6bbaf');
      iron.addColorStop(0.36, '#596675');
      iron.addColorStop(1, '#201e2b');
      oval(ctx, shot.x, shot.y, 5.5, 5.5, iron);
    }

    function drawBlast(ctx, blast, time) {
      const t = (time - blast.at) / blast.duration;
      const radius = blast.size * (0.31 + t * 0.69);
      ctx.save();
      ctx.translate(blast.x, blast.y);
      ctx.globalAlpha = (1 - t) ** 1.3;
      for (const particle of blast.particles) {
        const offset = radius * particle.distance;
        const x = Math.cos(particle.angle) * offset, y = Math.sin(particle.angle) * offset;
        const r = radius * particle.radius;
        oval(ctx, x, y, r * 1.18, r, t < 0.26 ? '#d9ac77' : '#69747a');
        if (t < 0.45) oval(ctx, x * 0.76, y * 0.76, r * 0.62, r * 0.54, '#ffd393');
      }
      if (t < 0.42) {
        const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
        glow.addColorStop(0, '#fffce5');
        glow.addColorStop(0.24, '#fff0b8');
        glow.addColorStop(0.52, '#ffb95a9c');
        glow.addColorStop(1, '#ed793c00');
        oval(ctx, 0, 0, radius, radius, glow);
      }
      ctx.restore();
    }

    function text(ctx, value, x, y, size, color = '#fff4d9', outline = false) {
      ctx.font = `700 ${size}px Archivo, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = color;
      if (outline) {
        ctx.strokeStyle = '#251820';
        ctx.lineWidth = 3;
        ctx.lineJoin = 'round';
        ctx.strokeText(value, x, y);
      }
      ctx.fillText(value, x, y);
    }

    function pilot(ctx, kind, x, y, size, time, facing, angle = 0) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle * facing);
      ctx.scale(kind === 'puffer' ? -facing : facing, 1);
      game.paintApocCreature(kind, 0, 0, size, time);
      ctx.restore();
    }

    function paintPose(ctx, pose, effort = 1, absoluteHeading = false) {
      const correction = game.view.w / width / (game.view.h / height);
      const facing = pose.facing ?? 1;
      const heading = absoluteHeading && facing < 0 ? pose.angle - Math.PI : pose.angle;
      const angle = Math.atan2(Math.sin(heading) / correction, Math.cos(heading)) * (absoluteHeading ? 1 : facing);
      ctx.save();
      ctx.translate(pose.x, pose.y);
      ctx.scale(1, correction);
      game.paintFish(0, 0, angle, facing, pose.len ?? 74, 'tricorn', 0, effort);
      ctx.restore();
    }

    function balloon(ctx, ship, x, y) {
      const s = ship.scale;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s, s * balloonHeight);
      const envelope = new Path2D('M 0 -48 C -46 -48 -61 -19 -48 9 C -41 27 -20 38 -12 50 Q 0 54 12 50 C 20 38 41 27 48 9 C 61 -19 46 -48 0 -48 Z');
      const cover = ctx.createRadialGradient(-20, -27, 4, -5, -8, 68);
      cover.addColorStop(0, '#ffe7ba72');
      cover.addColorStop(0.45, '#ffc59013');
      cover.addColorStop(0.7, '#15243739');
      cover.addColorStop(1, '#101724e8');
      ctx.save();
      ctx.clip(envelope);
      ctx.fillStyle = ship.pilot === 'fish' ? '#131418' : '#425c71';
      ctx.fillRect(-56, -49, 112, 105);
      const player = ship.pilot === 'fish';
      if (player) jollyRoger(ctx);
      else {
        fillPath(ctx, 'M -12 -49 C -38 -22 -28 34 -7 52 L 7 52 C 28 34 38 -22 12 -49 Z', '#ded9c9');
        fillPath(ctx, 'M 12 -49 L 57 -49 L 57 54 L 7 54 C 28 34 38 -22 12 -49 Z', '#a14448');
        fillPath(ctx, 'M -38 25 Q -28 18 -17 27 Q -8 19 0 29 Q 8 19 17 27 Q 28 18 38 25 L 18 42 Q 10 36 0 43 Q -10 36 -18 42 Z', '#c48c57');
      }
      ctx.fillStyle = cover;
      ctx.fillRect(-56, -49, 112, 105);
      ctx.strokeStyle = player ? '#aaa6a233' : '#f4d5a442';
      ctx.lineWidth = 1.25;
      for (const seam of [-48, -25, 0, 25, 48]) {
        ctx.beginPath();
        ctx.moveTo(0, -48);
        ctx.bezierCurveTo(seam * 1.32, -36, seam * 1.18, 23, seam * 0.23, 50);
        ctx.stroke();
      }
      for (const tear of ship.tears) drawTear(ctx, tear);
      if (ship.wreck === 'balloon' && !ship.tears.length) {
        drawTear(ctx, { x: -10, y: -20, size: 17, angle: -0.6, curl: 0.2 });
      }
      ctx.restore();
      ctx.strokeStyle = '#192b35';
      ctx.lineWidth = 1.4;
      ctx.stroke(envelope);
      oval(ctx, 0, 50, 12, 3.5, '#6c5544');
      ctx.restore();
    }

    function jollyRoger(ctx) {
      const bone = '#eee7d2';
      for (const angle of [-0.48, 0.48]) {
        ctx.save();
        ctx.translate(0, 14);
        ctx.rotate(angle);
        fillPath(ctx, 'M -15 -2 C -20 -7 -23 -1 -19 1 C -22 5 -17 8 -14 3 Q 0 1 14 3 C 17 8 22 5 19 1 C 23 -2 20 -7 15 -2 Q 0 0 -15 -2 Z', bone);
        ctx.restore();
      }
      fillPath(ctx, 'M -20 -4 L -12 -8 Q -7 -18 3 -17 C 11 -17 17 -13 20 -8 L 17 -4 L 9 -3 L 15 1 C 5 8 -6 4 -12 -1 L -21 3 L -18 -1 Z', bone);
      fillPath(ctx, 'M -12 -7 L -17 -14 L -14 -16 L -7 -10 Z', bone);
      oval(ctx, 9, -10, 4.2, 3.7, '#222127');
      oval(ctx, 17, -7.4, 1, 0.8, '#222127');
      fillPath(ctx, 'M -5 -8 Q -8 -4 -4 1 L -2 0 Q -5 -4 -2 -7 Z', '#222127');
    }

    function drawTear(ctx, tear) {
      ctx.save();
      ctx.translate(tear.x, tear.y);
      ctx.rotate(tear.angle);
      ctx.scale(tear.size, tear.size);
      const rip = new Path2D(`M -1 -0.27 Q -0.51 -0.23 -0.35 -0.46 L -0.19 -0.19
        Q 0.3 ${-0.56 + tear.curl} 0.51 -0.33 L 1 -0.04 Q 0.64 0.01 0.42 0.19
        L 0.22 0.44 L 0.04 0.21 Q -0.41 0.56 -0.52 0.22 Z`);
      ctx.strokeStyle = '#dab086a4';
      ctx.lineWidth = 0.14;
      ctx.stroke(rip);
      ctx.fillStyle = '#192231';
      ctx.fill(rip);
      ctx.restore();
    }

    function drawShip(ctx, run, ship) {
      const s = ship.scale;
      if (ship.fled) return;
      if (ship.detached) balloon(ctx, ship, ship.detached.x, ship.detached.y);
      if (ship.y > surface + 130) return;
      if (ship.wreck === 'bowl') return;
      balloon(ctx, ship, ship.x, ship.y - balloonOffset * s);
      ctx.save();
      ctx.translate(ship.x, ship.y);
      ctx.scale(s, s);
      if (ship.fire) drawBalloonFire(ctx, run, ship.fire);
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#513b30';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      for (const side of [-1, 1]) {
        ctx.moveTo(side * 10, 49 * balloonHeight - balloonOffset); ctx.lineTo(side * 18, -14);
        ctx.moveTo(side * 14, -27); ctx.lineTo(side * 9, -21);
      }
      ctx.stroke();
      ctx.strokeStyle = '#b08c5e';
      ctx.lineWidth = 1;
      ctx.stroke();
      if (ship.lift > 0.03 && !ship.wreck) drawFlame(ctx, run.time, ship.lift);
      fillPath(ctx, 'M -16 -13 L -10 -23 L -6 -23 L -12 -13 Z M 16 -13 L 10 -23 L 6 -23 L 12 -13 Z', '#604d44');
      oval(ctx, 0, -21, 9, 4.2, '#352d31');
      oval(ctx, 0, -23, 8, 2.7, '#a78056');

      const bowl = new Path2D('M -19 -13 C -18 -8 -29 -5 -27 10 C -25 25 -13 30 0 30 C 13 30 25 25 27 10 C 29 -5 18 -8 19 -13 Z');
      const glass = ctx.createLinearGradient(-25, -19, 19, 26);
      glass.addColorStop(0, '#e0f7e082');
      glass.addColorStop(0.47, '#7bc7c657');
      glass.addColorStop(1, '#1a3049d9');
      ctx.save();
      ctx.clip(bowl);
      ctx.fillStyle = glass;
      ctx.fillRect(-29, -16, 58, 47);
      const bowlWater = ctx.createLinearGradient(0, -4, 0, 30);
      bowlWater.addColorStop(0, '#5caab7bb');
      bowlWater.addColorStop(1, '#24435be8');
      fillPath(ctx, 'M -29 2 Q -12 9 4 3 Q 19 -3 29 2 L 29 32 L -29 32 Z', bowlWater);
      if (ship.pilot === 'fish') {
        if (!ship.wreck && run.phase !== 'dive' && (run.phase !== 'intro' || run.phaseTime >= landingTime)) {
          const pose = run.phase === 'intro' && run.phaseTime < settleTime ? run.pose : null;
          paintPose(ctx, { x: 0, y: pose ? pose.y - ship.y : 6, angle: pose?.angle ?? 0, len: 28 }, 0.5);
        }
      } else if (!ship.wreck) {
        pilot(ctx, ship.pilot, 0, 7, 0.83, run.time, Math.sign(run.ships[0].x - ship.x) || 1);
      }
      if (run.ships[3].hp <= 0 && ship.pilot !== 'fish' && ship.hp > 0) {
        for (let i = 0; i < 3; i++) {
          const t = (run.time * 3 + i / 3) % 1;
          oval(ctx, -13 + i * 13, -17 + t * 16, 2, 4, '#a8eafa');
        }
      }
      ctx.strokeStyle = '#d5f8f3ce';
      ctx.lineWidth = 0.8;
      for (const crack of ship.cracks) {
        ctx.beginPath();
        crack.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
        ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = '#a4c9c7';
      ctx.lineWidth = 1.5;
      ctx.stroke(bowl);
      ctx.strokeStyle = '#eefff0b8';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-16, -5);
      ctx.quadraticCurveTo(-26, 4, -20, 14);
      ctx.stroke();
      oval(ctx, 0, -13, 19, 4.5, '#44646c');
      ctx.strokeStyle = '#634735'; ctx.lineWidth = 3.8;
      ctx.beginPath(); ctx.ellipse(0, -13, 19, 4.5, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#c6a06f'; ctx.lineWidth = 1.3;
      ctx.setLineDash([2, 2]); ctx.stroke(); ctx.setLineDash([]);
      for (const side of [-1, 1]) {
        oval(ctx, side * 18, -14, 3.4, 3, '#bb9466');
        fillPath(ctx, `M ${side * 23} 9 L ${side * 35} 6 L ${side * 38} 11 L ${side * 23} 16 Z`, '#604d44');
        drawPropeller(ctx, side * 37, 9, ship.fans[(side + 1) / 2].phase);
      }

      fillPath(ctx, 'M -15 28 L 15 28 L 7 39 Q 0 48 -7 39 Z', '#754d35');
      ctx.strokeStyle = '#b9895f';
      ctx.lineWidth = 1.7;
      ctx.stroke(new Path2D('M -15 28 L 15 28 L 7 39 Q 0 48 -7 39 Z'));
      ctx.save(); ctx.translate(0, 38); ctx.rotate(ship.aim);
      const recoil = clamp(1 - (run.time - ship.fired) / 0.14, 0, 1);
      ctx.scale(1 - recoil * 0.3, 1);
      const barrel = ctx.createLinearGradient(0, -8, 0, 9);
      barrel.addColorStop(0, '#97a3a2');
      barrel.addColorStop(0.31, '#4d5b64');
      barrel.addColorStop(1, '#202630');
      oval(ctx, -13, 0, 4, 4.5, '#4a5559');
      fillPath(ctx, 'M -13 -3 Q -9 -8 -1 -8 L 26 -5.5 L 26 -7.5 L 34 -7.5 Q 38 -7 38 0 Q 38 7 34 7.5 L 26 7.5 L 26 5.5 L -1 8 Q -9 8 -13 3 Z', barrel);
      oval(ctx, 35, 0, 3, 5.8, '#171e29');
      oval(ctx, 0, 0, 3.4, 3.4, '#a67c53');
      ctx.restore();
      if (ship.pilot !== 'fish' && ship.hp > 0) {
        const hp = 42 * ship.hp / ship.maxHp;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-21, 58); ctx.lineTo(21, 58);
        ctx.strokeStyle = '#291f2a'; ctx.lineWidth = 7; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-21, 58); ctx.lineTo(-21 + hp, 58);
        ctx.strokeStyle = '#ffb35c'; ctx.lineWidth = 4; ctx.stroke();
      }
      ctx.restore();
    }

    function drawFlame(ctx, time, thrust) {
      const sway = Math.sin(time * 21) * 2.5 + Math.sin(time * 37 + 0.7);
      const tip = -13 - thrust * (11 + Math.sin(time * 28) * 3 + Math.sin(time * 53) * 1.5);
      const shoulder = tip * 0.49;
      ctx.save();
      ctx.translate(0, -21);
      const fire = ctx.createLinearGradient(0, tip, 0, 1);
      fire.addColorStop(0, '#f05b2b');
      fire.addColorStop(0.53, '#ff9a32');
      fire.addColorStop(1, '#fff088');
      fillPath(ctx, `M 0 1 C -10 1 -10 ${shoulder - 2} -5 ${shoulder}
        Q ${sway - 1} ${tip + 6} ${sway} ${tip}
        C ${sway + 4} ${tip + 5} 11 ${shoulder - 1} 8 -4 Q 5 0 0 1 Z`, fire);
      fillPath(ctx, `M 0 0 C -5 -1 -4 -6 -2 -8 Q ${sway * 0.55} -10 ${sway * 0.65} ${tip * 0.63}
        C ${sway + 4} -9 6 -2 0 0 Z`, '#fff3ab');
      ctx.restore();
    }

    function drawBalloonFire(ctx, run, fire) {
      const age = run.time - fire.at;
      const spread = Math.min(1, age / 0.6);
      const wind = run.wind / 67;
      ctx.save();
      ctx.translate(fire.x, fire.y);
      for (let i = 0; i < 8; i++) {
        const drift = (age * 0.8 + i * 0.14) % 1;
        if (drift > age * 2) continue;
        const x = wind * drift * 48 + Math.sin(i + drift * 4) * 9;
        ctx.globalAlpha = 0.43 * (1 - drift);
        oval(ctx, x, -12 - drift * 79, 5 + drift * 12, 5 + drift * 10, '#342c35');
      }
      for (let i = -1; i <= 1; i++) {
        ctx.save();
        const size = (0.47 + spread * 0.69) * (i === 0 ? 1 : 0.7);
        ctx.globalAlpha = 0.94;
        ctx.translate(i * (4 + 9 * spread), i === 0 ? -6 : 0);
        ctx.rotate(wind * 0.28 + i * 0.27);
        ctx.scale(size, size * 1.4);
        ctx.translate(0, 21);
        drawFlame(ctx, run.time + i * 0.27, 0.85);
        ctx.restore();
      }
      ctx.restore();
    }

    function drawPropeller(ctx, x, y, phase) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(phase);
      const blade = new Path2D('M 0 1 C 1 -4 2 -8 8 -13 Q 13 -15 14 -10 C 14 -4 8 1 2 3 Z');
      const metal = ctx.createLinearGradient(0, 0, 13, -12);
      metal.addColorStop(0, '#7a583b');
      metal.addColorStop(0.55, '#ccaa6c');
      metal.addColorStop(1, '#f1d49d');
      ctx.fillStyle = metal;
      for (let i = 0; i < 3; i++) {
        ctx.fill(blade);
        ctx.rotate(Math.PI * 2 / 3);
      }
      oval(ctx, 0, 0, 3.1, 3.1, '#715640');
      oval(ctx, -0.5, -0.8, 1.35, 1.35, '#ecd1a0');
      ctx.restore();
    }

    function landscape(ctx, run, w = width, h = height) {
      const top = run.camera.y;
      const sky = ctx.createLinearGradient(0, -top, 0, surface - top);
      const skyColor = y => {
        const t = clamp(y / surface, 0, 1);
        return `rgb(${Math.round(12 + 93 * t)}, ${Math.round(17 + 122 * t)}, ${Math.round(33 + 123 * t)})`;
      };
      sky.addColorStop(0, skyColor(0));
      sky.addColorStop(1, skyColor(surface));
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 38; i++) {
        const x = i * 389 % worldWidth - run.camera.x;
        const y = i * 173 % 580 - top;
        if (x > 0 && x < w && y > 0 && y < h) oval(ctx, x, y, 1.2, 1.2, '#e0eee68c');
      }
      const horizon = surface - 95 - top;
      if (horizon < h + 100) {
        const haze = ctx.createLinearGradient(0, horizon - 190, 0, horizon + 90);
        haze.addColorStop(0, '#e0b89800');
        haze.addColorStop(0.67, '#dfb09454');
        haze.addColorStop(1, '#e4c8a17a');
        ctx.fillStyle = haze;
        ctx.fillRect(0, horizon - 190, w, 280);
      }
      for (let i = 0; i < 17; i++) {
        const x = (i * 377 + 150) % (worldWidth + 320) - run.camera.x * 0.68;
        const y = 780 + i * 263 % 875 - top;
        if (x < -200 || x > w + 200 || y < -70 || y > h + 70) continue;
        const radius = 100 + (i * 13 % 58);
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1, 0.26);
        const cloud = ctx.createRadialGradient(-18, -10, 4, 0, 0, radius);
        cloud.addColorStop(0, '#e0d3c266');
        cloud.addColorStop(0.58, '#9fa6aa3d');
        cloud.addColorStop(1, '#7c899800');
        oval(ctx, 0, 0, radius, radius, cloud);
        ctx.restore();
      }
    }

    function oceanGradient(ctx, y) {
      const water = ctx.createLinearGradient(0, y, 0, y + seaFloor - surface);
      water.addColorStop(0, '#497989');
      water.addColorStop(0.09, '#285363');
      water.addColorStop(1, '#122a40');
      return water;
    }

    function ocean(ctx, run, w = width, h = height) {
      const y = surface - run.camera.y;
      if (y > h + 3) return;
      ctx.fillStyle = oceanGradient(ctx, y);
      if (y < -24) {
        ctx.fillRect(0, 0, w, h);
        return;
      }
      ctx.beginPath();
      ctx.moveTo(0, y);
      const splash = run.splash;
      const age = splash ? run.time - splash.at : Infinity;
      for (let x = 0; x < w + 5; x += 5) {
        const worldX = x + run.camera.x;
        const wave = Math.sin((worldX + (run.waveOffset ?? 0)) / 25 + run.time * 3) * 3;
        let ripple = 0;
        if (age < splashDuration) {
          const front = Math.abs(worldX - splash.x) - age * 145;
          ripple = Math.cos(front * 0.16) * Math.exp(-((front / 35) ** 2)) *
            13 * splash.power * (1 - age / splashDuration);
        }
        ctx.lineTo(x, y + wave - ripple);
      }
      ctx.lineTo(w + 5, h); ctx.lineTo(0, h);
      ctx.fill();
      ctx.save();
      ctx.clip();
      const surfaceX = run.camera.x + (run.waveOffset ?? 0);
      const wrap = w + 120;
      for (let i = 0; i < 25; i++) {
        const depth = (i * 23 + 9) % 120;
        const x = ((i * 167 - surfaceX * 0.55 + run.time * 14) % wrap + wrap) % wrap - 60;
        ctx.strokeStyle = depth < 18 ? '#e3cdaa3f' : '#a7d3cb22';
        ctx.beginPath();
        ctx.moveTo(x, y + depth);
        ctx.quadraticCurveTo(x + 25, y + depth - 3, x + 75 - depth / 3, y + depth);
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawSplash(ctx, run) {
      if (!run.splash) return;
      const { x, at, droplets, power } = run.splash;
      const age = run.time - at;
      if (age >= splashDuration) return;
      const sy = surface - run.camera.y;
      const sx = x - run.camera.x;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.lineCap = 'round';
      for (const delay of [0, 0.13, 0.27]) {
        const spread = age - delay;
        if (spread <= 0) continue;
        const radius = (9 + spread * 145) * power;
        ctx.globalAlpha = 0.82 * (1 - age / splashDuration) ** 1.35;
        ctx.strokeStyle = '#b8e5e8';
        ctx.lineWidth = 2 + 1.8 * (1 - age / splashDuration);
        ctx.beginPath();
        ctx.ellipse(0, 4, radius, 3 + spread * 15, 0, 0.12, Math.PI - 0.12);
        ctx.stroke();
        ctx.globalAlpha *= 0.55;
        ctx.beginPath();
        ctx.ellipse(0, 4, radius, 3 + spread * 15, 0, Math.PI + 0.12, Math.PI * 2 - 0.12);
        ctx.stroke();
      }
      const burst = clamp(1 - age / 0.6, 0, 1);
      if (burst > 0) {
        ctx.globalAlpha = burst;
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.scale(side * power, power);
          ctx.translate(age * 37, 0);
          const rise = Math.sin(Math.PI * clamp(age / 0.54, 0, 1));
          ctx.scale(1, 0.18 + rise);
          fillPath(ctx, 'M 0 5 C 8 -5 14 -26 29 -30 Q 24 -19 26 -14 Q 33 -18 40 -17 Q 34 -9 30 -4 Q 22 6 0 5 Z', '#cbe9ea');
          fillPath(ctx, 'M 0 5 Q 13 -3 20 -12 Q 21 -4 30 -4 Q 20 6 0 5 Z', '#84bdc8');
          ctx.restore();
        }
      }
      for (const drop of droplets) {
        const dy = -drop.vy * age + 245 * age * age;
        if (dy > 1) continue;
        ctx.globalAlpha = clamp(1 - age / 0.95, 0, 1);
        oval(ctx, drop.vx * age, dy, drop.size * (1 - age * 0.42), drop.size * 1.25, '#edfafa');
      }
      ctx.restore();
    }

    function healthBar(ctx, x, y, w, h, ratio) {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, h / 2);
      ctx.fillStyle = '#2a1c23';
      ctx.fill();
      if (ratio <= 0) return;
      ctx.beginPath();
      ctx.roundRect(x, y, w * ratio, h, Math.min(h, w * ratio) / 2);
      ctx.fillStyle = `hsl(${ratio * 120} 72% 56%)`;
      ctx.fill();
    }

    const fishCarving = new Path2D('M -16 0 Q -12 -6 -6 -4 L -3 0 L -6 4 Q -12 6 -16 0 Z M -3 0 H 12 L 17 -5 L 17 5 L 12 0 M -1 0 Q 0 -3 3 -4 M -1 0 Q 0 3 3 4 M 4 0 Q 5 -3 8 -4 M 4 0 Q 5 3 8 4 M 9 0 Q 10 -2 12 -3 M 9 0 Q 10 2 12 3 M -11 -0.5 H -10');
    function carveFish(ctx) {
      ctx.save();
      ctx.translate(88, 16);
      ctx.rotate(0.035);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.translate(0, 1);
      ctx.strokeStyle = '#edbd81';
      ctx.lineWidth = 1.5;
      ctx.stroke(fishCarving);
      ctx.translate(0, -1);
      ctx.strokeStyle = '#583426';
      ctx.lineWidth = 1.7;
      ctx.stroke(fishCarving);
      ctx.restore();
    }

    const skullCarving = new Path2D('M 133 31 C 133 24 139 19 145 16 C 152 12 157 13 162 19 C 166 23 169 26 170 30 Q 171 32 168 34 L 165 35 L 161 33 L 160 37 L 156 34 L 154 37 L 151 34 Q 148 33 146 35 C 150 40 156 42 163 39 Q 166 38 165 41 C 164 44 161 46 156 46 C 150 47 145 44 141 40 Q 133 36 133 31 Z');
    function carveSkull(ctx) {
      ctx.save();
      ctx.translate(154, 50);
      ctx.rotate(-Math.PI / 4);
      ctx.scale(1.5, 1.5);
      ctx.translate(-150, -30);
      ctx.fillStyle = '#97613e';
      ctx.fill(skullCarving);
      ctx.strokeStyle = '#482a24';
      ctx.lineWidth = 1.05;
      ctx.lineJoin = 'round';
      ctx.stroke(skullCarving);
      fillPath(ctx, 'M 147 21 Q 152 21 158 27 Q 155 30 151 28 Q 147 26 147 21 Z', '#4c2d25');
      oval(ctx, 163, 29, 1.7, 1.3, '#553327');
      ctx.strokeStyle = '#654033';
      ctx.lineWidth = 1.2;
      ctx.lineCap = 'round';
      ctx.stroke(new Path2D('M 141 25 Q 137 30 141 36 M 144 27 Q 141 31 144 34'));
      ctx.restore();
    }

    const woodVines = new Path2D('M 25 17 C 35 10 44 12 51 17 Q 60 23 64 17 Q 65 12 60 14 M 34 13 Q 38 9 44 11 Q 42 13 39 14 M 49 16 Q 46 21 42 20 Q 43 17 46 16 M 111 18 Q 118 13 125 17 Q 128 20 124 21 M 116 16 Q 117 12 122 13 Q 121 15 118 16 M 10 59 C 32 56 45 61 62 58 Q 67 56 65 55 M 77 59 C 92 56 105 61 122 58');

    const sharkJaw = new Path2D('M 0 -1 C -3 -1 -5 -4 -8 -2 C -13 0 -13 5 -16 9 C -19 14 -15 16 -13 17 C -11 23 -6 24 0 24 C 6 24 11 23 13 17 C 15 16 19 14 16 9 C 13 5 13 0 8 -2 C 5 -4 3 -1 0 -1 Z');
    const jawOpening = new Path2D('M 0 2 C -6 0 -10 4 -12 9 C -15 15 -9 21 0 21 C 9 21 15 15 12 9 C 10 4 6 0 0 2 Z');
    // Four teeth per side in each row. The opposite side is mirrored.
    const jawTeeth = new Path2D('M 0.35 0.5 L 2.75 0.6 L 1.8 6.4 Z M 3.1 0.6 L 5.5 1 L 4.4 6.3 Z M 5.85 0.9 L 8.15 2.1 L 7.2 7.2 Z M 8.5 2.5 L 10.9 4.8 L 9.8 8.7 Z M 0.35 22.2 L 2.75 22.1 L 1.65 17.2 Z M 3.1 22 L 5.55 21.8 L 4.15 16.8 Z M 5.95 21.6 L 8.35 20.8 L 6.9 16.2 Z M 8.7 20.6 L 11.15 18.9 L 9.4 15.3 Z');

    function carveSharkJaw(ctx) {
      ctx.save();
      ctx.fillStyle = '#c59464';
      ctx.fill(sharkJaw);
      ctx.strokeStyle = '#59372a';
      ctx.lineWidth = 1.3;
      ctx.stroke(sharkJaw);
      ctx.fillStyle = '#4d2b24';
      ctx.fill(jawOpening);
      ctx.clip(jawOpening);
      ctx.fillStyle = '#dfba86';
      ctx.fill(jawTeeth);
      ctx.scale(-1, 1);
      ctx.fill(jawTeeth);
      ctx.restore();
    }

    function woodPanel(ctx, bottom) {
      ctx.save();
      ctx.translate(width / 2, bottom - 68);
      const border = new Path2D('M -138 72 L -142 10 Q -116 2 -80 6 Q -42 0 -22 3 Q 0 -3 22 3 Q 42 0 80 6 Q 116 2 142 10 L 138 72');
      const outline = new Path2D(border);
      outline.closePath();
      const wood = ctx.createLinearGradient(0, 2, 0, 68);
      wood.addColorStop(0, '#bd8551');
      wood.addColorStop(0.32, '#99623d');
      wood.addColorStop(1, '#503027');
      ctx.fillStyle = wood;
      ctx.fill(outline);
      ctx.strokeStyle = '#382125';
      ctx.lineWidth = 6;
      ctx.stroke(border);
      ctx.strokeStyle = '#e0a96b';
      ctx.lineWidth = 2;
      ctx.stroke(border);
      ctx.save();
      ctx.clip(outline);
      for (let i = 0; i < 22; i++) {
        const y = 6 + i * 2.75;
        ctx.strokeStyle = i % 3 === 0 ? '#e6ae6d62' : '#48212645';
        ctx.lineWidth = i % 3 === 0 ? 1 : 1.6;
        ctx.beginPath();
        ctx.moveTo(-172, y);
        ctx.bezierCurveTo(-87, y - 13 + i * 0.8, 30, y + 10 - i * 0.3, 171, y - 2);
        ctx.stroke();
      }
      ctx.restore();
      ctx.save();
      ctx.clip(outline);
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#d6a26c';
        ctx.lineWidth = 1;
        ctx.translate(0, 1);
        ctx.stroke(woodVines);
        ctx.translate(0, -1);
        ctx.strokeStyle = '#67402e';
        ctx.lineWidth = 1.4;
        ctx.stroke(woodVines);
        carveFish(ctx);
        ctx.restore();
      }
      ctx.restore();
      carveSharkJaw(ctx);
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        carveSkull(ctx);
        ctx.restore();
      }
      ctx.restore();
    }

    function windSock(ctx, run, bottom) {
      ctx.save();
      const scale = 1.5;
      ctx.translate(width - 117, bottom + 4);
      ctx.scale(scale, scale);
      ctx.lineCap = 'round';
      const wind = run.sockWind;
      const strength = clamp((Math.abs(wind) - 22) / 45, 0, 1);
      const engagement = clamp(Math.abs(wind) / 22, 0, 1);
      const time = run.time;
      const segments = 20;
      const upper = [], lower = [];
      let x = 0, y = -53;
      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const bendStart = lerp(0.18, 0.62, strength);
        const bend = smooth(clamp((t - bendStart) / (1 - bendStart), 0, 1));
        const flutter = Math.sin(time * (8 + strength * 6) - t * 8) * (0.07 + 0.06 * strength) * t * t;
        const pitch = bend * lerp(1.52, 0.1, strength) + flutter;
        const angle = lerp(Math.PI / 2, wind < 0 ? Math.PI - pitch : pitch, engagement);
        const radius = lerp(9, 3.4, t);
        const dx = Math.cos(angle), dy = Math.sin(angle);
        upper.push([x + dy * radius, y - dx * radius]);
        lower.push([x - dy * radius, y + dx * radius]);
        x += dx * 66 / segments;
        y += dy * 66 / segments;
      }
      const silhouette = [...upper, ...lower.slice().reverse()];
      shape(ctx, silhouette, '#d44f32');
      const band = segments / 5;
      for (const stripe of [1, 3]) {
        const start = stripe * band, end = start + band + 1;
        shape(ctx, [...upper.slice(start, end), ...lower.slice(start, end).reverse()], '#f5e4cb');
      }
      const fabric = ctx.createLinearGradient(0, -62, 0, -18);
      fabric.addColorStop(0, '#fff1d544');
      fabric.addColorStop(1, '#4123385c');
      shape(ctx, silhouette, fabric);
      const poleEnd = (height - bottom) / scale + 6;
      ctx.strokeStyle = '#252c38';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -66); ctx.lineTo(0, poleEnd);
      ctx.moveTo(...upper[0]); ctx.lineTo(...lower[0]);
      ctx.stroke();
      ctx.strokeStyle = '#ada391';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-1, -65); ctx.lineTo(-1, poleEnd);
      ctx.stroke();
      oval(ctx, 0, -66, 3, 3, '#df8958');

      ctx.strokeStyle = '#cce7ed';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 4; i++) {
        const drift = (time * (0.38 + strength * 0.8) + i * 0.31) % 1;
        const x = Math.sign(wind) * (drift * 108 - 54);
        const y = -69 + i * 12;
        const length = wind / 67 * (14 + i * 3);
        ctx.globalAlpha = Math.sin(drift * Math.PI) * engagement * (0.14 + strength * 0.23);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + length * 0.45, y - 3, x + length, y - 1);
        ctx.stroke();
      }
      ctx.restore();
    }

    function dashboard(ctx, run, review) {
      const fish = run.ships[0];
      const bottom = height - (review ? 50 : 0);
      woodPanel(ctx, bottom);
      healthBar(ctx, width / 2 - 124, bottom - 37, 248, 22, fish.hp / fish.maxHp);
      text(ctx, `${Math.ceil(fish.hp)} / ${fish.maxHp} HP`, width / 2, bottom - 26, 15, '#fff4d9', true);
      windSock(ctx, run, bottom);
      for (const ship of run.ships.slice(1)) {
        if (ship.hp <= 0 || ship.fled || shipInView(run, ship) || run.phase !== 'fight') continue;
        const sx = ship.x - run.camera.x, sy = ship.y - run.camera.y;
        const dx = sx - width / 2, dy = sy - height / 2;
        const distance = Math.min((width / 2 - 32) / Math.max(1, Math.abs(dx)), (height / 2 - 105) / Math.max(1, Math.abs(dy)));
        const px = width / 2 + dx * distance, py = height / 2 + dy * distance;
        ctx.save(); ctx.translate(px, py); ctx.rotate(Math.atan2(dy, dx));
        shape(ctx, [[12, -12], [29, 0], [12, 12]], colors[ship.pilot]);
        ctx.restore();
        oval(ctx, px, py, 17, 17, '#243542');
        ctx.beginPath(); ctx.arc(px, py, 17, 0, Math.PI * 2);
        ctx.strokeStyle = colors[ship.pilot]; ctx.lineWidth = 2; ctx.stroke();
        const damaged = ship.hp < ship.maxHp;
        pilot(ctx, ship.pilot, px, py - (damaged ? 3 : 0), 0.66, run.time, Math.sign(fish.x - ship.x) || 1);
        if (damaged) healthBar(ctx, px - 11, py + 8, 22, 4.5, ship.hp / ship.maxHp);
      }
    }

    const seaFloor = surface + height * 4;
    const seaWidth = width * 2;
    const seaMouth = seaWidth / 2;
    const seaBackY = surface + height;

    function revisit(room, pose) {
      room.sea = { x: seaMouth, y: seaFloor - 95, angle: -Math.PI / 2, facing: 1,
        vx: 0, vy: 0, time: 0, camera: { x: seaMouth - width / 2, y: seaFloor - height + 50 },
        shots: [], shotAt: 0, dashAt: 0, ...pose };
    }

    function seaShot(room, x, y) {
      const run = room.sea;
      if (run.time < run.shotAt) return;
      const angle = Math.atan2(run.camera.y + y * height / game.view.h - run.y, run.camera.x + x * width / game.view.w - run.x);
      run.shots.push({ x: run.x, y: run.y, angle, at: run.time });
      run.shotAt = run.time + 1;
      game.sound()?.bubble(0.45);
    }

    function seaAction(room, key) {
      if (!room.sea || key !== ' ' || document.activeElement?.matches('button, a')) return false;
      const run = room.sea;
      if (!run.breach && run.time >= run.dashAt) {
        const [x, y] = game.keyDir();
        const aim = game.aim;
        const angle = x || y ? Math.atan2(y, x) : aim.inside
          ? Math.atan2(run.camera.y + aim.y * height / game.view.h - run.y, run.camera.x + aim.x * width / game.view.w - run.x)
          : run.angle;
        run.dash = { angle, until: run.time + .28 };
        run.dashAt = run.time + .75;
        game.sound()?.bubble(.9);
      }
      return true;
    }

    function startBreach(fish, surfaceY, time) {
      const flips = -fish.vy > 860 ? 2 : 1;
      const duration = flips === 2 ? 1.22 : 0.98;
      fish.breach = { time, duration, flips, vx: fish.vx * 0.32, surfaceY };
      fish.y = surfaceY;
      fish.dash = null;
      game.sound()?.splash(0.35);
    }

    function advanceBreach(fish, time, dt, left, right) {
      const jump = fish.breach;
      const t = clamp((time - jump.time) / jump.duration, 0, 1);
      fish.x = clamp(fish.x + jump.vx * dt, left, right);
      fish.y = jump.surfaceY - (jump.flips === 2 ? 185 : 135) * 4 * t * (1 - t);
      fish.angle = -Math.PI / 2 + Math.PI * t + fish.facing * jump.flips * Math.PI * 2 * smooth(t);
      if (t === 1) {
        fish.breach = null;
        fish.y = jump.surfaceY + 19;
        fish.angle = Math.PI / 2;
        fish.vx = jump.vx;
        fish.vy = 215;
        game.sound()?.splash(0.32);
      }
    }

    function swimSea(room, dt, [dx, dy]) {
      const run = room.sea;
      run.time += dt;
      const dash = run.dash?.until > run.time ? run.dash : null;
      const ease = dash ? 1 : 1 - Math.exp(-11 * dt);
      if (run.bounceUntil > run.time) {
        run.vx *= Math.exp(-3.8 * dt);
        run.vy *= Math.exp(-3.8 * dt);
      } else {
        run.vx = lerp(run.vx, dash ? Math.cos(dash.angle) * 1050 : dx * 295, ease);
        run.vy = lerp(run.vy, dash ? Math.sin(dash.angle) * 1050 : dy * 295, ease);
      }
      if (Math.hypot(run.vx, run.vy) > 14) run.angle = Math.atan2(run.vy, run.vx);
      if (Math.abs(run.vx) > 8) run.facing = Math.sign(run.vx);
      const atBackMouth = Math.abs(run.y - seaBackY) < game.gapH() * height / game.view.h / 2;
      if (run.breach) advanceBreach(run, run.time, dt, 46, seaWidth - 46);
      else if (dash && run.vy < 0 && run.y + run.vy * dt <= surface + 19) startBreach(run, surface, run.time);
      else {
        const rawX = run.x + run.vx * dt, rawY = run.y + run.vy * dt;
        run.x = clamp(rawX, atBackMouth ? 20 : 46, seaWidth - 46);
        run.y = clamp(rawY, surface + 19, seaFloor - 17);
        const hitSide = run.x !== rawX && !(atBackMouth && rawX < run.x);
        const hatchMouth = Math.abs(run.x - seaMouth) < game.holeW() * width / game.view.w / 2;
        const hitFloor = run.y !== rawY && !hatchMouth;
        if (dash && (hitSide || hitFloor)) {
          run.dash = null;
          run.vx *= hitSide ? -0.70 : 0.32;
          run.vy *= hitFloor ? -0.70 : 0.32;
          run.bounceUntil = run.time + 0.39;
          game.sound()?.thump?.();
        } else {
          if (hitSide) run.vx = 0;
          if (hitFloor) run.vy = 0;
        }
      }
      const cameraY = clamp(run.y - height / 2, surface - (run.breach ? 245 : 80), seaFloor - height + 50);
      run.camera.x = lerp(run.camera.x, clamp(run.x - width / 2, 0, seaWidth - width), 1 - Math.exp(-8 * dt));
      run.camera.y = lerp(run.camera.y, cameraY, 1 - Math.exp(-8 * dt));
      const aim = game.aim;
      if (aim.firing && aim.inside) seaShot(room, aim.x, aim.y);
      run.shots = run.shots.filter(shot => run.time - shot.at < 1.5);
      const nose = 36;
      if (!run.breach && run.vy > 0 && run.y + nose >= seaFloor &&
          Math.abs(run.x - seaMouth) < game.holeW() * width / game.view.w / 2) {
        game.nextRoom(room, { seaEntry: { ...run, fromHatch: true } });
      } else if (run.vx < 0 && run.x - nose <= 0 && atBackMouth) game.goBackWorld();
      return { x: (run.x - run.camera.x) * game.view.w / width, y: (run.y - run.camera.y) * game.view.h / height,
        positioned: true, facing: run.facing, len: 76 * game.view.w / width };
    }

    function seaRock() {
      const half = game.holeW() * width / game.view.w / 2;
      const left = game.makeRock([[-120, 90], [-120, 0], [seaMouth - half, 0], [seaMouth - half, 90]],
        [false, true, true, false], 9, [0, seaWidth]);
      const right = game.makeRock([[seaWidth + 120, 90], [seaMouth + half, 90], [seaMouth + half, 0], [seaWidth + 120, 0]],
        [false, true, true, false], 12, [0, seaWidth]);
      return game.bake(`airship-sea-floor:${half}`, seaWidth, 128, () => {
        game.ctx.translate(0, 30);
        game.paintRock(left, 9, .4);
        game.paintRock(right, 12, .4);
      }, 1);
    }

    function seaWall(i) {
      const gap = game.gapH() * height / game.view.h / 2;
      const depth = seaFloor - surface;
      const wallTop = -95, wallBottom = depth + 95, inset = 28;
      const mouthY = seaBackY - surface;
      return game.bake(`airship-sea-wall:${i}:${gap}`, 180, wallBottom - wallTop, () => {
        const sides = [
          [[-130, wallBottom], [-130, wallTop], [inset, wallTop], [inset, mouthY - gap], [-130, mouthY - gap]],
          [[-130, wallBottom], [-130, mouthY + gap], [inset, mouthY + gap], [inset, wallBottom]],
          [[95, wallTop], [95, wallBottom], [-inset, wallBottom], [-inset, wallTop]]
        ];
        game.ctx.translate(i === 2 ? 45 : 130, -wallTop);
        const rock = game.makeRock(sides[i], [false, false, true, i === 0], 23 + i, [wallTop, wallBottom]);
        game.paintRock(rock, 23 + i, 0.4);
      }, 1);
    }

    const seaParticles = (() => {
      let seed = 193;
      const sample = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      return Array.from({ length: 145 }, () => ({
        x: sample() * seaWidth, y: surface + sample() * (seaFloor - surface),
        phase: sample() * Math.PI * 2, radius: 0.5 + sample() * 1.25, alpha: 0.08 + sample() * 0.18
      }));
    })();

    function paintSea(ctx, run, { floor = true, walls = true, lights = true, particles = 1, w = width, h = height } = {}) {
      ctx.save();
      if (run.camera.y < surface + 24) landscape(ctx, run, w, h);
      ocean(ctx, run, w, h);
      ctx.translate(-run.camera.x, -run.camera.y);
      for (const mote of seaParticles) {
        const y = mote.y + Math.sin(mote.phase + run.time * 0.33) * 5;
        const x = mote.x + Math.cos(mote.phase + run.time * 0.21) * 16;
        if (y > surface + 8 && y >= run.camera.y && y < run.camera.y + h &&
            x >= run.camera.x && x < run.camera.x + w) {
          oval(ctx, x, y, mote.radius, mote.radius, `rgba(181,219,229,${mote.alpha * particles})`);
        }
      }
      for (const shot of run.shots ?? []) {
        const travel = 680 * (run.time - shot.at);
        const y = shot.y + Math.sin(shot.angle) * travel;
        if (y > surface && y < seaFloor) oval(ctx, shot.x + Math.cos(shot.angle) * travel, y, 8, 8, '#9ad8dba3');
      }
      if (walls) {
        if (run.camera.x < 50) {
          if (lights) game.mouthLight(0, seaBackY, 150);
          ctx.drawImage(seaWall(0), -130, surface - 95);
          ctx.drawImage(seaWall(1), -130, surface - 95);
        }
        if (run.camera.x + w > seaWidth - 50) ctx.drawImage(seaWall(2), seaWidth - 45, surface - 95);
      }
      if (floor && seaFloor - run.camera.y < h + 35) {
        if (run.floorPaint) run.floorPaint(ctx, run.camera, w, h);
        else {
          if (lights) game.mouthLight(seaMouth, seaFloor, 170);
          ctx.drawImage(seaRock(), 0, seaFloor - 30);
        }
      }
      ctx.restore();
    }

    function drawSea(run, inTransit) {
      const ctx = game.ctx;
      ctx.save();
      ctx.scale(game.view.w / width, game.view.h / height);
      ctx.beginPath(); ctx.rect(0, 0, width, height); ctx.clip();
      paintSea(ctx, run);
      if (!inTransit) {
        ctx.translate(-run.camera.x, -run.camera.y);
        const speed = Math.hypot(run.vx, run.vy);
        paintPose(ctx, { x: run.x, y: run.y, angle: run.angle, facing: run.facing, len: 76 },
          0.85 + Math.min(0.65, speed / 650), true);
      }
      ctx.restore();
    }

    function draw(room, _dt, inTransit) {
      if (room.sea) { drawSea(room.sea, inTransit); return; }
      const run = room.flight;
      if (!run || room.won) return;
      const ctx = game.ctx;
      const pose = run.pose;
      const paintFreeFish = !inTransit && pose?.alpha && (run.phase !== 'intro' || run.phaseTime < landingTime);
      ctx.save();
      ctx.scale(game.view.w / width, game.view.h / height);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, height);
      ctx.clip();
      landscape(ctx, run);
      ctx.save();
      ctx.translate(-run.camera.x, -run.camera.y);
      for (const ship of run.ships) {
        if (shipInView(run, ship) || ship.detached) drawShip(ctx, run, ship);
      }
      for (const ship of run.ships) {
        const fall = ship.fall;
        if (fall && fall.y < surface) {
          pilot(ctx, ship.pilot, fall.x, fall.y, ship.scale * 0.83, run.time, fall.facing, fall.angle);
        }
      }
      for (const shot of run.shots) drawShot(ctx, shot);
      for (const blast of run.blasts) drawBlast(ctx, blast, run.time);
      if (paintFreeFish && pose.y < surface) paintPose(ctx, pose);
      ctx.restore();
      ocean(ctx, run);
      drawSplash(ctx, run);
      if (run.phase === 'intro') {
        const roomWater = 1 - smooth(clamp((run.phaseTime - swimTime) / 0.24, 0, 1));
        if (roomWater > 0) {
          ctx.save();
          ctx.scale(width / game.view.w, height / game.view.h);
          game.paintLevelWater(room.i, roomWater);
          ctx.restore();
        }
      }
      ctx.save();
      ctx.translate(-run.camera.x, -run.camera.y);
      if (paintFreeFish && pose.y >= surface) paintPose(ctx, pose);
      ctx.restore();
      ctx.restore();
      ctx.save();
      ctx.translate(-run.camera.x, -run.camera.y);
      if (run.phase === 'intro' && run.camera.x < exitWall(run).clear) {
        const { tile, tileWidth, left, top } = exitWall(run);
        ctx.drawImage(tile, left, top, tileWidth, height);
      }
      ctx.restore();
      if (run.phase !== 'intro' && run.phase !== 'dive') dashboard(ctx, run, room.review);
      ctx.restore();
    }

    return {
      setup, revisit, draw, action: seaAction,
      seaEnvironment: { surface, floor: seaFloor, mouth: seaMouth, width: seaWidth, backY: seaBackY,
        paint: paintSea, startBreach, advanceBreach },
      continuous: true, drawsOwnFrame: true,
      steer: (room, dt, direction) => room.sea ? swimSea(room, dt, direction) : steer(room, dt, direction),
      tap: (room, x, y) => room.sea ? seaShot(room, x, y) : tap(room, x, y),
      solids: () => [],
      ahead: () => [() => exitWall({})],
      deferPaintNear: room => !room.won,
      reviewSounds: {
        cannon: room => game.sound()?.cannon?.(room.balance.airship.player_damage),
        shipHit: () => game.sound()?.shipHit?.(),
        glassPing: () => game.sound()?.tap(0.8)
      },
      holds: room => !room.won || !!room.sea,
      keepFrame: room => !!room.sea,
      strokeRate: room => room.sea ? Aquarium.strokeRate(Math.hypot(room.sea.vx, room.sea.vy)) : undefined,
      transitionFishLength: room => room.sea ? 76 * game.view.w / width : undefined,
      crosshair: room => !!room.sea || room.flight?.phase === 'fight',
      drawCursor: game.drawAimCursor,
      showBubbles: room => room.sea ? room.sea.y > surface : (room.flight?.pose?.y ?? -Infinity) > surface,
      fishEffect: room => ({ alpha: !room.sea && (room.won || !room.flight?.pose) ? 1 : 0 }),
      hideGoal: room => !!room.sea || room.flight?.phase === 'intro',
      showDeath: room => room.flight?.phase === 'failed'
    };
  });
})();
