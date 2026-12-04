/* World 3.2: the pursuit into the shark's cave. */
(() => {
  'use strict';

  Portfolio.game.mechanic('shark-cave', game => {
    const { clamp, lerp, rand } = game;
    const width = 1000, height = 600, mapWidth = width * 3, mapHeight = height * 3;
    const fishLength = 76;
    const sharkScale = 3 * fishLength / (127 * 0.32);
    const swordScale = 1.85;
    const swordLength = 97 * swordScale * 0.92;
    const hatchX = 420, hatchWidth = 100, hatchY = -176;
    const entranceX = hatchX + hatchWidth / 2;
    const entranceExit = 69;
    const exitX = mapWidth - width, exitY = mapHeight - height;
    const door = { x: mapWidth - 24, y: exitY + height / 2, top: exitY + 236, bottom: exitY + 364, unlockTime: 0.7 };
    const exitTrigger = mapWidth - 31;
    const chaseSeconds = 2;
    const chaseGap = 880;
    const sharkSwimSpeed = 110;
    const fishChaseSpeed = sharkSwimSpeed + chaseGap / (2 * chaseSeconds);
    const hatchContact = hatchY - 12 - fishLength * 0.58;
    const fishStop = hatchContact - 10;
    const fishAtDive = hatchY - chaseGap / 2;
    const brakingTime = 2 * (fishStop - fishAtDive) / fishChaseSpeed;
    const tailImpact = 1.02;
    const spinStart = 0.76;
    const spinEnd = 1.32;
    const spinRecovery = 1.54;
    const sharkStart = hatchY - 220;
    const fishStart = sharkStart - chaseGap;
    const shaftX = entranceX - 2640;
    const upperHatchY = hatchY - 1420;
    const bendY = upperHatchY + 640;
    const wallEnd = hatchY - 24;
    const passageSpeed = 575;
    const exitGlowReach = 226;
    const keyPickupTime = 0.85;
    const tunnelHalfHeight = () => game.gapH() * height / game.view.h / 2;
    const shaftHalfWidth = () => game.holeW() * width / game.view.w / 2;
    const turnRadius = 120;
    const passageRoute = [];
    function routePoint(x, y) {
      const last = passageRoute.at(-1);
      passageRoute.push({ x, y, at: last ? last.at + Math.hypot(x - last.x, y - last.y) : 0 });
    }
    routePoint(shaftX, upperHatchY - 78);
    routePoint(shaftX, bendY - turnRadius);
    for (let i = 1; i <= 16; i++) {
      const t = i / 16 * Math.PI / 2;
      routePoint(shaftX + turnRadius * (1 - Math.cos(t)), bendY - turnRadius * (1 - Math.sin(t)));
    }
    const titleStart = passageRoute.at(-1).at;
    routePoint(entranceX - turnRadius, bendY);
    const titleEnd = passageRoute.at(-1).at;
    for (let i = 1; i <= 16; i++) {
      const t = i / 16 * Math.PI / 2;
      routePoint(entranceX - turnRadius * (1 - Math.sin(t)), bendY + turnRadius * (1 - Math.cos(t)));
    }
    routePoint(entranceX, entranceExit);
    const passageLength = passageRoute.at(-1).at;
    // Room indices are in map order. Each connection supplies the opening on both sides.
    const links = [
      [0, 1, 48, 184], [1, 2, 254, 384], [2, 5, 678, 802], [5, 4, 253, 389],
      [4, 3, 227, 365], [3, 6, 106, 226], [6, 7, 42, 172], [7, 8, 42, 172]
    ];
    const roomPlans = [
      { beds: [[250, 961]], lamps: [[90, 143, -1, -1], [620, 80], [932, 328, 1, -1]],
        rocks: [[[520, 0], [583, 0], [545, 100], [498, 158], [412, 222], [329, 246], [392, 195], [467, 132]]],
        guards: [[[795, 107], [613, 118], [414, 357], [930, 373]]] },
      { beds: [[56, 484]], lamps: [[72, 253, 0, -1], [926, 94, 1, -1]],
        rocks: [[[0, 184], [24, 191], [94, 181], [229, 161], [261, 163], [272, 174], [252, 185], [107, 200], [0, 219]]],
        guards: [[[814, 284], [196, 265]]] },
      { beds: [[38, 667], [815, 956]], lamps: [],
        guards: [[[578, 294], [393, 387]], [[857, 294], [838, 418]]], talk: 0 },
      { beds: [[475, 899]], lamps: [[192, 448, 1, -1], [306, 390, 0, -1], [911, 132, 1, -0.65]],
        rocks: [
          [[212, 600], [232, 527], [217, 421], [215, 323], [247, 263], [327, 198],
            [451, 172], [714, 174], [685, 199], [468, 209], [345, 243], [283, 294],
            [267, 388], [277, 520], [310, 600]],
          [[1000, 160], [932, 196], [855, 252], [768, 284], [661, 313], [543, 363],
            [634, 374], [771, 343], [878, 307], [952, 253], [1000, 224]]
        ],
        guards: [[[220, 131], [102, 140], [91, 402], [737, 85]],
          [[567, 459], [362, 442], [365, 300], [366, 442], [822, 466]]] },
      { beds: [[468, 943]], lamps: [[63, 132, -1, -1], [484, 108], [882, 132, 1, -1]],
        guards: [[[817, 283], [173, 270]]], jellies: [[234, 129], [712, 129], [181, 466]] },
      { beds: [], lamps: [[274, 100], [878, 105]],
        jellies: [[165, 99], [196, 281], [409, 123], [554, 347], [709, 230], [775, 443]] },
      { beds: [[126, 912]], lamps: [[285, 109], [819, 109]],
        rocks: [[[225, 0], [280, 0], [259, 104], [267, 199], [249, 316], [251, 394],
          [231, 421], [219, 394], [224, 302], [231, 191], [225, 99], [236, 42]]],
        guards: [[[450, 350], [335, 486], [164, 486], [142, 272]], [[633, 350], [880, 200]]],
        patrolTurns: [1, 2], talk: 1 },
      { beds: [[65, 923]], lamps: [[385, 139, 1, -1], [526, 143, -1, -1]],
        rocks: [[[437, 0], [493, 0], [478, 98], [479, 182], [475, 281],
          [480, 403], [453, 404], [436, 337], [440, 232], [426, 145], [442, 78]]],
        guards: [[[236, 361], [132, 346], [248, 76]], [[812, 132], [689, 109], [564, 350]]],
        jellies: [[349, 233], [534, 244], [831, 319]] },
      { beds: [[55, 510]], lamps: [[78, 237], [920, 106, 1, -1]],
        rocks: [
          [[0, 172], [33, 180], [92, 169], [248, 157], [268, 164], [274, 175], [252, 182], [83, 190], [0, 211]],
          [[1000, 0], [922, 0], [945, 90], [968, 161], [958, 201], [892, 236], [1000, 236]],
          [[1000, 600], [908, 600], [939, 524], [965, 433], [950, 397], [892, 364], [1000, 364]]
        ] }
    ];
    const roomX = index => index % 3 * width;
    const roomY = index => Math.floor(index / 3) * height;
    const roomAt = ({ x, y }) => clamp(Math.floor(y / height), 0, 2) * 3 + clamp(Math.floor(x / width), 0, 2);
    const globalPoint = (index, [x, y]) => [x + roomX(index), y + roomY(index)];

    function chamberRocks(plan, index) {
      const openings = [[], [], [], []]; // Top, right, bottom, left.
      if (index === 0) openings[0].push([hatchX - 22, hatchX + hatchWidth + 22]);
      for (const [a, b, low, high] of links) {
        const other = index === a ? b : index === b ? a : index;
        const side = [-3, 1, 3, -1].indexOf(other - index);
        if (side !== -1) openings[side].push([low, high]);
      }
      const walls = openings.flatMap((gaps, side) => {
        if (index === 8 && side === 1) return [];
        const horizontal = side % 2 === 0;
        const length = horizontal ? width : height;
        const point = (along, depth) => horizontal
          ? [along, side === 0 ? depth : height - depth]
          : [side === 3 ? depth : width - depth, along];
        let start = 0;
        const segments = [];
        for (const [end, next] of [...gaps, [length, length]]) {
          if (end > start) {
            const span = end - start;
            const mid = (start + end) / 2;
            const inset = 26 + ((index * 13 + side * 17) % 14);
            const cap = Math.min(24, span * 0.28);
            segments.push([point(start, 0), point(end, 0), point(end, 5),
              point(end - cap * 0.3, 17), point(end - cap, inset - 3),
              point(mid, inset - 5), point(start + cap, inset),
              point(start + cap * 0.3, 17), point(start, 5)]);
          }
          start = next;
        }
        return segments;
      });
      const corners = [[0, 0], [width, 0], [width, height], [0, height]].map(([x, y], i) => {
        const sx = x === 0 ? 1 : -1, sy = y === 0 ? 1 : -1;
        const horizontal = openings[y === 0 ? 0 : 2];
        const vertical = openings[x === 0 ? 3 : 1];
        const reachX = Math.min(65, ...horizontal.map(([low, high]) => x === 0 ? low : width - high));
        const reachY = Math.min(65, ...vertical.map(([low, high]) => y === 0 ? low : height - high));
        return [[x, y], [x + reachX * sx, y], [x + reachX * 0.64 * sx, y + reachY * 0.36 * sy],
          [x, y + reachY * sy]];
      });
      return [...walls, ...corners, ...(plan.rocks ?? [])].map(poly => poly.map(point => globalPoint(index, point)));
    }

    const chamberWalls = roomPlans.map(chamberRocks);
    const wallSolids = chamberWalls.map(polys => polys.map(polygonBounds));
    const wallEdges = chamberWalls.map(polys => polys.flatMap(poly => poly.map(([x, y], i) => {
      const [qx, qy] = poly[(i + 1) % poly.length];
      const dx = qx - x, dy = qy - y;
      return { x, y, dx, dy, length: dx * dx + dy * dy, left: Math.min(x, qx),
        right: Math.max(x, qx), top: Math.min(y, qy), bottom: Math.max(y, qy) };
    })));
    const kelpBeds = roomPlans.flatMap((room, index) => room.beds.map(([start, end]) =>
      [start + roomX(index), end + roomX(index), roomY(index) + height - 28]));
    const roomOrder = [0, 1, 2, 5, 4, 3, 6, 7, 8];
    const doorways = links.map(([a, b, low, high]) => {
      const horizontal = roomY(a) === roomY(b);
      const edge = horizontal ? Math.max(roomX(a), roomX(b)) : Math.max(roomY(a), roomY(b));
      const start = low + (horizontal ? roomY(a) : roomX(a));
      return { a, b, horizontal, edge, low: start, high: start + high - low };
    });
    const doorsByRoom = roomPlans.map((_, i) => doorways.filter(gap => gap.a === i || gap.b === i));
    function doorwayPoint(gap, depth = 0) {
      const middle = (gap.low + gap.high) / 2;
      return gap.horizontal ? { x: gap.edge + depth, y: middle } : { x: middle, y: gap.edge + depth };
    }

    const navigation = roomPlans.map((_, index) => {
      const points = [[155, 120], [500, 113], [830, 114], [177, 326], [378, 345], [517, 373],
        [817, 339], [155, 485], [426, 460], [817, 429], [80, 480], [170, 550], [560, 505], [714, 110], [309, 470]];
      const gaps = doorsByRoom[index].map(gap => {
        const origin = gap.horizontal ? roomX(index) : roomY(index);
        return doorwayPoint(gap, origin === gap.edge ? 48 : -48);
      });
      return [...points.map(point => {
        const [x, y] = globalPoint(index, point);
        return { x, y };
      }), ...gaps];
    });

    const doorCenters = doorways.map(gap => doorwayPoint(gap));
    const navPoints = [...navigation.flat(), ...doorCenters];
    const navIndex = new Map(navPoints.map((point, index) => [point, index]));
    const navRooms = navPoints.map(point => {
      const doorIndex = doorCenters.indexOf(point);
      return doorIndex < 0 ? [roomAt(point)] : [doorways[doorIndex].a, doorways[doorIndex].b];
    });
    const navEdges = new Map();

    const conversations = [
      { loop: 9, lines: [
        [0, 'Soo, what are we doing here?'],
        [1, "Don't know, they just told us to patrol."],
        [0, 'Patrol for what? Nothing ever happens here.'],
        [1, "Don't know, don't care. Nothing happening is fine by me."],
        [0, 'Well, what if something does happen?'],
        [1, '....'],
        [1, 'Just stand here and act natural.'],
        [1, 'Peas and carrots, peas and carrots.'],
        [0, 'Ok... Peas and carrots, peas and carrots.'],
        [1, 'Peas and carrots, peas and carrots.'],
        [0, 'Peas and carrots, peas and carrots.']
      ] },
      { waitAtStart: true, lines: [
        [0, 'Hey, do you like fish sticks?'],
        [1, 'Yeah, I love them!'],
        [0, 'What are you, a gay fish? lol'],
        [1, '...'],
        [1, "Don't talk to me again..."]
      ] }
    ];

    const lineDuration = 4;
    const visionPause = 2;
    const visionFade = 2;
    const visionReturnTime = 2;
    const stretchTime = 1.55;
    const visionSlashHold = 0.24, visionSlashTime = 0.46, visionSlashPause = 1.45;
    const slashStart = () => visionPause + (dialogue.length - 1) * lineDuration;
    const finalLineStart = () => slashStart() + visionSlashPause;
    const speechEnd = () => finalLineStart() + lineDuration;
    const visionLineAt = t => t >= finalLineStart() ? dialogue.length - 1
      : t >= slashStart() ? -1 : Math.floor((t - visionPause) / lineDuration);
    const slashProgress = t => smooth(clamp((t - slashStart() - visionSlashHold) / visionSlashTime, 0, 1));
    const slashContactX = 705, slashFromX = 290, slashToX = 900;
    let exitSnapshotId = 0;
    const dialogue = [
      ['Fish', 'You can rest now. Your leader will be joining you soon...'],
      ['Shark', "Hahaha, you fool of a Fish! You don't even know what you're up against."],
      ['Fish', "I know full well, which is precisely why I'm determined to stop it."],
      ['Shark', 'HAH! Big words for a small Fish...'],
      ['Shark', 'In a big pond... With even big..'],
      ['Fish', "Enough! I don't have time for this. Where is the key?"],
      ['Shark', "I ate it! You'll have to pry it from my cold dead body, fish scum!"],
      ['Fish', 'That can be arranged...'],
      ['Fish', 'Requiescat in pace.']
    ];
    const smooth = t => t * t * (3 - 2 * t);
    const unit = (x, y) => {
      const d = Math.hypot(x, y) || 1;
      return [x / d, y / d];
    };
    const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

    function enemy(kind, hp, route) {
      const [[x, y]] = route;
      return { kind, hp, maxHp: hp, x, y, route: route.map(([x, y]) => ({ x, y })), waypoint: 1, routeStep: 1, angle: Math.PI, next: 0, attacks: 0 };
    }

    function setup(room, sub) {
      const tuning = room.balance.cave;
      if (sub.lamp_room) {
        const lamp = { x: 650, y: 260, mountX: 650, mountY: 24, radius: 225, hp: 10 };
        room.cave = {
          stats: game.world3Stats(room), tuning,
          finalLamp: lamp, phase: 'play', time: 0, elapsed: 0, camera: 0, cameraY: 0, zoom: 1,
          fish: { x: 90, y: height / 2, hp: tuning.player_health, vx: 0, vy: 0, facing: 1, angle: 0 },
          enemies: [], talks: [], shark: {}, lamps: [lamp], shots: [], bursts: [], dashAt: 0, shotAt: 0
        };
        return;
      }
      const talks = [];
      const enemies = roomPlans.flatMap((plan, index) => {
        const guards = (plan.guards ?? []).map(route =>
          enemy('swordfish', tuning.swordfish_health, route.map(point => globalPoint(index, point))));
        if (plan.patrolTurns) guards[0].patrolTurns = plan.patrolTurns;
        if (plan.talk !== undefined) {
          const talk = { ...conversations[plan.talk], actors: guards, line: 0, age: 0 };
          talks.push(talk);
          guards.forEach((guard, i) => {
            guard.angle = i === 0 ? 0 : Math.PI;
            guard.rollTo = i === 0 ? 1 : -1;
            guard.talk = talk;
          });
        }
        const jellies = (plan.jellies ?? []).map((point, i) => {
          const orbit = i * 2.4;
          const [x, y] = globalPoint(index, point);
          const foe = enemy('jelly', tuning.jelly_health, [[x, y]]);
          return Object.assign(foe, { homeX: x - Math.cos(orbit) * 22, homeY: y - Math.sin(orbit) * 22,
            orbit, contactAt: 0 });
        });
        return [...guards, ...jellies].map(foe => Object.assign(foe, { chamber: index }));
      });
      const shark = enemy('shark', tuning.shark_health, [[exitX + 745, door.y + 36], [exitX + 315, door.y + 40]]);
      shark.chamber = 8;
      enemies.push(shark);
      enemies.forEach((foe, i) => { foe.coneOffset = i % 11 * 0.01; });
      room.cave = {
        stats: game.world3Stats(room), tuning, talks, chamber: 0,
        phase: 'intro', elapsed: 0, time: 0, camera: 0, cameraY: fishStart - 100, zoom: 0.51, hatch: 0, hatchHits: 0,
        fish: { x: entranceX, y: fishStart, hp: tuning.player_health, vx: 0, vy: 0, facing: 1, angle: Math.PI / 2 },
        enemies, shark,
        lamps: lampFixtures().map(lamp => ({ ...lamp })),
        kelp: plantedKelp(),
        shots: [], bursts: [], dashAt: 0, shotAt: 0
      };
      if (!rootSolids) kelpRuns.add(room.cave);
      warmEntrance(true);
      warmCaveArt();
      game.paintNext(game.warmKelpFish);
    }

    function revisit(room) {
      setup(room, {});
      const run = room.cave;
      Object.assign(run, { revisit: true, phase: 'play', chamber: 8, camera: exitX, cameraY: exitY, zoom: 1,
        hatchHits: 3, slammed: true, enemies: [], talks: [], shark: {} });
      Object.assign(run.fish, { x: mapWidth - 90, y: door.y, angle: Math.PI, facing: -1 });
    }

    // Both mechanics use the same sea, with the hatch at the center of its floor.
    function seaOffsets() {
      const sea = game.airshipSea();
      return { sea, ox: sea.mouth - entranceX, oy: sea.floor - (hatchY - 24) };
    }

    function seaEntry(room, entry) {
      const { sea, ox, oy } = seaOffsets();
      const run = room.cave;
      if (!run || run.finalLamp) return;
      const x = clamp(entry.x, 46, sea.width - 46);
      const cameraX = entry.camera.x + x - entry.x;
      Object.assign(run.fish, { x: x - ox, y: entry.y - oy, angle: entry.angle, facing: entry.facing,
        vx: entry.vx ?? 0, vy: entry.vy ?? 0 });
      Object.assign(run, { camera: cameraX - ox, cameraY: entry.camera.y - oy, time: entry.time,
        elapsed: 0, zoom: 1, waveOffset: entry.waveOffset ?? 0, seaSplash: entry.splash });
      if (entry.fromHatch) {
        run.phase = 'hatch';
        run.hatchHits = 3;
        run.slammed = true;
        return;
      }
      run.phase = 'dive-lead';
      run.diveLead = {
        x: run.fish.x, y: run.fish.y, cx: run.camera, cy: run.cameraY,
        duration: Math.max(1.25, (fishStart - run.fish.y) / 410)
      };
    }

    const isChasing = run => run?.phase === 'dive-lead' || run?.phase === 'intro';

    function leaveChaseBubbles(run) {
      run.chaseBubbles ??= [];
      run.chaseBubbles = run.chaseBubbles.filter(bubble => run.time - bubble.at < 1.4);
      if (run.time < (run.nextChaseBubble ?? 0)) return;
      run.chaseBubbles.push({ x: run.fish.x, y: run.fish.y - 34, at: run.time, radius: rand(2.3, 5) });
      run.nextChaseBubble = run.time + rand(0.42, 0.65);
    }

    function diveLead(run, dt) {
      const { fish, diveLead: start } = run;
      const t = clamp(run.elapsed / start.duration, 0, 1);
      const settle = smooth(t);
      const x = lerp(start.x, entranceX, settle);
      const y = lerp(start.y, fishStart, t);
      turn(fish, Math.atan2(y - fish.y, x - fish.x), dt, 12);
      fish.facing = 1;
      fish.x = x;
      fish.y = y;
      leaveChaseBubbles(run);
      run.zoom = lerp(1, 0.51, settle);
      run.camera = x - lerp(start.x - start.cx, entranceX, settle);
      run.cameraY = y - lerp(start.y - start.cy, 100, settle);
      if (t === 1) {
        fish.angle = Math.PI / 2;
        run.phase = 'intro';
        run.elapsed = 0;
      }
      return { x: (entranceX * (1 - run.zoom) + (x - run.camera) * run.zoom) * game.view.w / width,
        y: (y - run.cameraY) * run.zoom * game.view.h / height,
        facing: fish.facing, positioned: true, len: fishLength * game.view.w / width };
    }

    function finishSeaPassage(room, run) {
      const { ox, oy } = seaOffsets();
      const dx = entranceX - shaftX + ox;
      const dy = hatchY - upperHatchY + oy;
      game.returnToSea(room, {
        x: run.fish.x + dx, y: run.fish.y + dy, angle: run.fish.angle, facing: run.fish.facing,
        vy: -160, time: run.time, waveOffset: run.waveOffset,
        camera: { x: run.camera + dx, y: run.cameraY + dy },
        floorPaint: (ctx, camera, w, h) => paintEntrance(ctx, dx, dy, camera.x, w, camera.y, h)
      });
    }

    function inside(x, y, points) {
      let hit = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [ax, ay] = points[i], [bx, by] = points[j];
        if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) hit = !hit;
      }
      return hit;
    }

    function rocksIn(left, top, right, bottom, rooms = chamberWalls) {
      const first = roomAt({ x: left, y: top });
      const last = roomAt({ x: right, y: bottom });
      if (first === last) return rooms[first];
      const walls = [];
      for (let row = Math.floor(first / 3); row <= Math.floor(last / 3); row++) {
        for (let column = first % 3; column <= last % 3; column++) {
          walls.push(...rooms[row * 3 + column]);
        }
      }
      return walls;
    }

    function nearestWall(x, y, range) {
      let nearest = null;
      let best = range ** 2;
      const left = x - range, right = x + range, top = y - range, bottom = y + range;
      for (const edge of rocksIn(left, top, right, bottom, wallEdges)) {
        if (!edge.length || edge.left > right || edge.right < left || edge.top > bottom || edge.bottom < top) continue;
        const t = clamp(((x - edge.x) * edge.dx + (y - edge.y) * edge.dy) / edge.length, 0, 1);
        const nx = x - (edge.x + edge.dx * t), ny = y - (edge.y + edge.dy * t);
        const d = nx * nx + ny * ny;
        if (d >= best) continue;
        best = d;
        nearest = { nx, ny, d };
      }
      return nearest;
    }

    function blocked(x, y, r) {
      if (x < r || x > mapWidth - 8 - r || y > mapHeight - r) return true;
      if (y < 0 && (x < hatchX + r || x > hatchX + hatchWidth - r || y < hatchY)) return true;
      return containsSolid(wallSolids[roomAt({ x, y })], x, y) || !!nearestWall(x, y, r);
    }

    const rayCellSize = 112;
    const rayColumns = Math.floor(mapWidth / rayCellSize) + 1;
    const rayRows = Math.floor(mapHeight / rayCellSize) + 1;
    const rayCells = Array.from({ length: rayColumns * rayRows }, () => []);
    for (const edge of wallEdges.flat()) {
      const firstRow = Math.floor(edge.top / rayCellSize), lastRow = Math.floor(edge.bottom / rayCellSize);
      const firstCol = Math.floor(edge.left / rayCellSize), lastCol = Math.floor(edge.right / rayCellSize);
      for (let row = firstRow; row <= lastRow; row++) {
        for (let column = firstCol; column <= lastCol; column++) rayCells[row * rayColumns + column].push(edge);
      }
    }

    // Walk only cells reached by the ray, stopping at the first wall face.
    function ray(x, y, dx, dy, length) {
      let column = Math.floor(x / rayCellSize), row = Math.floor(y / rayCellSize), stop = length;
      const stepX = Math.sign(dx), stepY = Math.sign(dy);
      const deltaX = stepX ? rayCellSize / Math.abs(dx) : Infinity;
      const deltaY = stepY ? rayCellSize / Math.abs(dy) : Infinity;
      let nextX = stepX ? ((column + (stepX > 0 ? 1 : 0)) * rayCellSize - x) / dx : Infinity;
      let nextY = stepY ? ((row + (stepY > 0 ? 1 : 0)) * rayCellSize - y) / dy : Infinity;
      for (;;) {
        if (column >= 0 && column < rayColumns && row >= 0 && row < rayRows) {
          for (const edge of rayCells[row * rayColumns + column]) {
            const cross = dx * edge.dy - dy * edge.dx;
            if (Math.abs(cross) < 1e-8) continue;
            const px = edge.x - x, py = edge.y - y;
            const t = (px * edge.dy - py * edge.dx) / cross;
            if (t < 0 || t >= stop) continue;
            const u = (px * dy - py * dx) / cross;
            if (u >= 0 && u <= 1) stop = t;
          }
        }
        if (Math.min(nextX, nextY) > stop) return stop;
        if (nextX < nextY) {
          column += stepX;
          nextX += deltaX;
        } else {
          row += stepY;
          nextY += deltaY;
        }
      }
    }

    function rayThrough(x, y, dx, dy, length, outlines, closed = true) {
      let stop = length;
      for (const poly of outlines) {
        for (let i = 0; i < poly.length - (closed ? 0 : 1); i++) {
          const [ax, ay] = poly[i], [bx, by] = poly[(i + 1) % poly.length];
          const ex = bx - ax, ey = by - ay;
          const cross = dx * ey - dy * ex;
          if (Math.abs(cross) < 1e-8) continue;
          const px = ax - x, py = ay - y;
          const t = (px * ey - py * ex) / cross;
          const u = (px * dy - py * dx) / cross;
          if (t >= 0 && t < stop && u >= 0 && u <= 1) stop = t;
        }
      }
      return stop;
    }

    function makeLamp(x, y, dx, dy, radius) {
      [dx, dy] = unit(dx, dy);
      const reach = ray(x, y, dx, dy, radius) + 4;
      const mountX = x + dx * reach, mountY = y + dy * reach;
      const ropeX = Math.abs(dx) < 0.1 ? mountX : mountX - Math.sign(dx) * 23;
      if (ropeX !== mountX) {
        const room = roomAt({ x, y });
        const baseY = Math.max(y, mountY + 63);
        const hanging = [0, 14, 28].flatMap(drop => [13, 22, 30].map(offset =>
          ({ x: ropeX - Math.sign(dx) * offset, y: baseY + drop })))
          .find(point => roomAt(point) === room && !blocked(point.x, point.y, 21));
        if (hanging) ({ x, y } = hanging);
      }
      return { x, y, radius, hp: 10, mountX, mountY, ropeX };
    }

    let caveFixtures;
    function lampFixtures() {
      return caveFixtures ??= roomPlans.flatMap((plan, index) =>
        plan.lamps.map(([x, y, dx = 0, dy = -1]) =>
          makeLamp(...globalPoint(index, [x, y]), dx, dy, 310)));
    }

    function canSee(a, b) {
      const [dx, dy] = unit(b.x - a.x, b.y - a.y);
      const d = distance(a, b);
      return ray(a.x, a.y, dx, dy, d) >= d - 1;
    }

    const slideAngles = [Math.PI / 8, Math.PI / 4, 3 * Math.PI / 8, 7 * Math.PI / 16]
      .flatMap(angle => [-angle, angle]);

    function move(actor, dx, dy, radius, stopOnImpact = false, obstructed = blocked, impact) {
      const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 7));
      const sx = dx / steps, sy = dy / steps;
      const heading = Math.atan2(sy, sx);
      for (let i = 0; i < steps; i++) {
        const { x, y } = actor;
        if (!obstructed(x + sx, y + sy, radius)) {
          actor.x += sx;
          actor.y += sy;
          continue;
        }

        // Reach the contact first. A tangent measured before contact can point
        // into the next face at a bevel or around a doorway corner.
        let clear = 0, blockedAt = 1;
        for (let j = 0; j < 7; j++) {
          const fraction = (clear + blockedAt) / 2;
          if (obstructed(x + sx * fraction, y + sy * fraction, radius)) blockedAt = fraction;
          else clear = fraction;
        }
        actor.x += sx * clear;
        actor.y += sy * clear;
        const wall = nearestWall(actor.x, actor.y, radius + 0.4);
        const [nx, ny] = wall?.d ? unit(wall.nx, wall.ny) : unit(-sx, -sy);
        if (impact && !impact.normal) impact.normal = [nx, ny];

        const rx = sx * (1 - clear), ry = sy * (1 - clear);
        const tryDirection = (tx, ty) => {
          const projected = rx * tx + ry * ty;
          if (projected <= 0.02) return false;
          for (const scale of [1, 0.5, 0.25]) {
            const x = actor.x + tx * projected * scale, y = actor.y + ty * projected * scale;
            if (obstructed(x, y, radius)) continue;
            actor.x = x;
            actor.y = y;
            return true;
          }
          return false;
        };
        const side = Math.sign(ry * nx - rx * ny);
        if (side && tryDirection(-ny * side, nx * side)) continue;
        if (Math.abs(sx * ny - sy * nx) > 0.05 || !wall) {
          if (slideAngles.some(angle => tryDirection(Math.cos(heading + angle), Math.sin(heading + angle)))) continue;
        }
        if (stopOnImpact) return false;
        break;
      }
      return true;
    }

    const clearance = foe => foe.kind === 'shark' ? 28 : foe.kind === 'jelly' ? 14 : 17;
    const heading = (actor, target) => Math.atan2(target.y - actor.y, target.x - actor.x);

    function turn(actor, angle, dt, rate = 8) {
      const delta = angle - actor.angle;
      actor.angle += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-rate * dt));
    }

    function pointSegmentDistance2(px, py, x, y, dx, dy, length) {
      const t = length ? clamp(((px - x) * dx + (py - y) * dy) / length, 0, 1) : 0;
      return (px - x - dx * t) ** 2 + (py - y - dy * t) ** 2;
    }

    function clearPath(from, to, radius) {
      if (blocked(to.x, to.y, radius)) return false;
      const { x, y } = from;
      const dx = to.x - x, dy = to.y - y;
      const length = dx * dx + dy * dy;
      if (!length) return true;
      const left = Math.min(x, to.x) - radius, right = Math.max(x, to.x) + radius;
      const top = Math.min(y, to.y) - radius, bottom = Math.max(y, to.y) + radius;
      const limit = radius * radius;
      for (const edge of rocksIn(left, top, right, bottom, wallEdges)) {
        if (!edge.length || edge.left > right || edge.right < left || edge.top > bottom || edge.bottom < top) continue;
        const px = edge.x - x, py = edge.y - y;
        const cross = dx * edge.dy - dy * edge.dx;
        if (cross) {
          const t = (px * edge.dy - py * edge.dx) / cross;
          const u = (px * dy - py * dx) / cross;
          if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return false;
        }
        if (pointSegmentDistance2(edge.x, edge.y, x, y, dx, dy, length) < limit ||
            pointSegmentDistance2(edge.x + edge.dx, edge.y + edge.dy, x, y, dx, dy, length) < limit ||
            pointSegmentDistance2(x, y, edge.x, edge.y, edge.dx, edge.dy, edge.length) < limit ||
            pointSegmentDistance2(to.x, to.y, edge.x, edge.y, edge.dx, edge.dy, edge.length) < limit) return false;
      }
      return true;
    }

    function staticNav(radius) {
      const graph = navPoints.map(() => []);
      const neighbors = navRooms.map(rooms => new Set(rooms.flatMap(room => [
        room, ...doorways.filter(door => door.a === room || door.b === room).map(door => door.a === room ? door.b : door.a)
      ])));
      for (let a = 0; a < navPoints.length; a++) {
        const from = navPoints[a];
        if (blocked(from.x, from.y, radius)) continue;
        for (let b = a + 1; b < navPoints.length; b++) {
          if (!navRooms[b].some(room => neighbors[a].has(room))) continue;
          const clear = clearPath(from, navPoints[b], radius);
          graph[a].push([b, clear]);
          graph[b].push([a, clear]);
        }
      }
      return graph;
    }

    function navClear(from, to, radius) {
      const a = navIndex.get(from), b = navIndex.get(to);
      if (a === undefined || b === undefined) return clearPath(from, to, radius);
      let graph = navEdges.get(radius);
      if (!graph) {
        graph = navPoints.map(() => new Map());
        navEdges.set(radius, graph);
      }
      if (!graph[a].has(b)) {
        const clear = !blocked(from.x, from.y, radius) && clearPath(from, to, radius);
        graph[a].set(b, clear);
        graph[b].set(a, clear);
      }
      return graph[a].get(b);
    }

    function nextLeg(actor, target, radius) {
      const current = roomAt(actor), destination = roomAt(target);
      const nodes = [actor, ...navigation[current]];
      if (current !== destination) {
        const position = roomOrder.indexOf(current);
        const next = roomOrder[position + Math.sign(roomOrder.indexOf(destination) - position)];
        const gap = doorsByRoom[current].find(link => link.a === next || link.b === next);
        const origin = gap.horizontal ? roomX(next) : roomY(next);
        const center = doorCenters[doorways.indexOf(gap)];
        const shift = origin === gap.edge ? 48 : -48;
        const across = navigation[next].find(point => point.x === center.x + (gap.horizontal ? shift : 0) &&
          point.y === center.y + (gap.horizontal ? 0 : shift));
        nodes.push(center, across);
        if (next === destination) nodes.push(...navigation[next]);
        else target = across;
      }
      nodes.push(target);
      const costs = nodes.map(() => Infinity);
      const first = [];
      const visited = new Set();
      costs[0] = 0;
      let nearest = actor;
      let nearestLeg = actor;
      while (visited.size < nodes.length) {
        let index = -1;
        for (let i = 0; i < nodes.length; i++) {
          if (!visited.has(i) && costs[i] < (index === -1 ? Infinity : costs[index])) index = i;
        }
        if (index === -1) break;
        const point = nodes[index];
        if (point === target) return first[index];
        if (distance(point, target) < distance(nearest, target)) {
          nearest = point;
          nearestLeg = first[index];
        }
        visited.add(index);
        for (let i = 1; i < nodes.length; i++) {
          if (visited.has(i)) continue;
          const cost = costs[index] + distance(point, nodes[i]);
          if (cost < costs[i] && navClear(point, nodes[i], radius)) {
            costs[i] = cost;
            first[i] = index === 0 ? nodes[i] : first[index];
          }
        }
      }
      return nearestLeg;
    }

    function approach(actor, target, speed, dt) {
      const radius = clearance(actor);
      actor.navRetry = Math.max(0, (actor.navRetry ?? 0) - dt);
      if (!clearPath(actor, target, radius)) {
        const moved = !actor.navTarget || roomAt(target) !== roomAt(actor.navTarget) || distance(target, actor.navTarget) >= 42;
        const stuck = actor.navLeg === actor;
        if (moved || !actor.navLeg || (stuck ? !actor.navRetry
          : distance(actor, actor.navLeg) < 1 || !clearPath(actor, actor.navLeg, radius))) {
          actor.navLeg = nextLeg(actor, target, radius);
          actor.navTarget = { x: target.x, y: target.y };
          actor.navRetry = 0.15;
        }
        target = actor.navLeg;
      } else {
        actor.navLeg = null;
      }
      if (distance(actor, target) < 0.1) return;
      const angle = heading(actor, target);
      turn(actor, angle, dt);
      const travel = Math.min(speed * dt, distance(actor, target));
      move(actor, Math.cos(angle) * travel, Math.sin(angle) * travel, radius);
    }

    function lookAround(run, foe, stop, dt) {
      const progress = clamp((run.time - stop.start) / (stop.end - stop.start), 0, 1);
      turn(foe, stop.angle + Math.sin(smooth(progress) * Math.PI * 2) * 0.52, dt, 1.8);
      return progress >= 1;
    }

    function pause(run, foe, duration) {
      return { start: run.time, end: run.time + duration, angle: foe.angle };
    }

    function patrol(run, foe, dt) {
      if (foe.stop) {
        if (!lookAround(run, foe, foe.stop, dt)) return;
        foe.stop = null;
        if (foe.waypoint === 0 || foe.waypoint === foe.route.length - 1) foe.routeStep *= -1;
        foe.waypoint += foe.routeStep;
        foe.patrolSpeed = 0;
      }
      const target = foe.route[foe.waypoint];
      const remaining = distance(foe, target);
      const speed = foe.kind === 'shark' ? 108 : 143;
      const wanted = speed * clamp(remaining / 85, 0.12, 1);
      foe.patrolSpeed = lerp(foe.patrolSpeed ?? 0, wanted, 1 - Math.exp(-3 * dt));
      approach(foe, target, foe.patrolSpeed, dt);
      if (distance(foe, target) <= 0.5) {
        if (foe.patrolTurns?.includes(foe.waypoint)) foe.waypoint += foe.routeStep;
        else foe.stop = pause(run, foe, rand(1.8, 2));
      }
    }

    function nearSegment(target, x, y, bx, by, radius) {
      const dx = bx - x, dy = by - y;
      const t = clamp(((target.x - x) * dx + (target.y - y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      return Math.hypot(target.x - x - t * dx, target.y - y - t * dy) <= radius;
    }

    const unlitRange = foe => foe.kind === 'jelly' ? 80 : 230;
    const closeRange = (run, foe) => unlitRange(foe) * run.tuning.sight_range;

    function visionRange(run, foe) {
      const lit = run.lamps.some(lamp => lamp.hp > 0 && distance(foe, lamp) < lamp.radius && canSee(foe, lamp));
      return lit ? (foe.kind === 'jelly' ? 225 : width) * run.tuning.sight_range : closeRange(run, foe);
    }

    const visionHalfAngle = foe => foe.awareness ? 1.04 : 0.52;
    const bodyLength = foe => foe.kind === 'shark' ? 3 * fishLength : foe.kind === 'jelly' ? 50 : swordLength;

    function seesFish(run, foe) {
      const fish = run.fish;
      const acrossRooms = roomAt(fish) !== roomAt(foe);
      if (acrossRooms && !foe.tracking) return false;
      const d = distance(foe, fish);
      const nearby = Math.min(110, bodyLength(foe) / 2 + 32);
      if (fish.hidden && d > nearby) return false;
      const facing = foe.kind === 'jelly' || Math.cos(heading(foe, fish) - foe.angle) >= Math.cos(visionHalfAngle(foe));
      return (facing || (foe.tracking && !fish.hidden)) &&
        (acrossRooms || d <= visionRange(run, foe)) && canSee(foe, fish);
    }

    function observeFish(run, foe) {
      const fish = run.fish;
      const visible = seesFish(run, foe);
      const wasTracking = foe.tracking;
      foe.tracking = visible;
      if (!visible) {
        if (wasTracking && foe.lastSeen) {
          foe.awareness = 'suspicious';
          foe.search = { target: foe.lastSeen, until: run.time + 5 };
        }
        return false;
      }
      foe.lastSeen = { x: fish.x, y: fish.y };
      if (distance(foe, fish) <= closeRange(run, foe)) {
        if (foe.awareness !== 'alarmed') {
          foe.next = Math.max(foe.next, run.time + (foe.kind === 'shark' ? 0 : 0.18));
          if (foe !== run.shark) run.alarmedEnemies = true;
        }
        foe.awareness = 'alarmed';
        foe.search = foe.investigate = null;
      } else if (foe.awareness !== 'alarmed') {
        foe.awareness = 'suspicious';
        foe.search ??= { target: foe.lastSeen, until: run.time + 5 };
      }
      return true;
    }

    function markDashSight(run, dash) {
      for (const talk of run.talks) {
        if (talk.active) interruptTalk(run, talk);
      }
      for (const foe of run.enemies) {
        if (foe.hp && !foe.talk?.active && observeFish(run, foe)) dash.spotted.add(foe);
      }
    }

    function investigate(run, foe, target, turnFirst = false) {
      if (foe.kind === 'shark' && foe.attack) return;
      if (foe.tracking && !seesFish(run, foe)) foe.tracking = false;
      if (foe.awareness === 'alarmed' && foe.tracking) return;
      foe.awareness = 'suspicious';
      foe.lastSeen = foe.search = null;
      const travel = foe.kind === 'jelly' ? distance(foe, target) / run.tuning.jelly_speed : 0;
      foe.investigate = { target, until: run.time + 5 + travel, faceUntil: run.time + (turnFirst ? 0.42 : 0) };
      if (!committedAttack(foe) && foe.attack?.kind !== 'grab' && !(foe === run.shark && tailPrompt(run))) foe.attack = null;
    }

    function burst(run, x, y, color) {
      run.bursts.push({ x, y, color, at: run.time, particles: Array.from({ length: 18 }, () => ({
        vx: rand(-125, 125), vy: rand(-90, 90), r: rand(2, 8)
      })) });
    }

    function bloodSplatter(run, x, y, origin) {
      const angle = heading(origin, { x, y });
      const drops = Array.from({ length: 23 }, () => {
        const direction = angle + rand(-1.15, 1.15) + (rand(0, 1) < 0.28 ? Math.PI : 0);
        const speed = rand(35, 210);
        return { vx: Math.cos(direction) * speed, vy: Math.sin(direction) * speed,
          r: rand(1.4, 5.2), shade: rand(0, 1) < 0.3 ? '#d24b61' : '#831f39' };
      });
      run.bursts.push({ x, y, at: run.time, blood: true, particles: drops });
    }

    function hurtFish(run, amount, scale = run.tuning.enemy_damage) {
      const fish = run.fish;
      amount *= scale;
      run.stats.damageTaken += Math.min(fish.hp, amount);
      fish.hp = Math.max(0, fish.hp - amount);
      fish.hurt = run.time + 0.22;
      game.sound()?.thump?.(0.85);
      if (!fish.hp) run.phase = 'failed';
    }

    function hitLamp(run, lamp, amount) {
      lamp.hp = Math.max(0, lamp.hp - game.playerDamage(amount));
      if (lamp.hp) return;
      run.lightRevision = (run.lightRevision ?? 0) + 1;
      lamp.brokenAt = run.time;
      lamp.breakTilt = lampTilt(lamp, run.time);
      lamp.shards = lampPieces().map((image, i) => ({
        image, vx: Math.cos(i * Math.PI / 3) * rand(35, 85),
        vy: Math.sin(i * Math.PI / 3) * rand(30, 70), spin: rand(-4, 4)
      }));
      burst(run, lamp.x, lamp.y, '#f4c68c');
      game.sound()?.shatter(0.5);
      for (const foe of run.enemies) {
        if (foe.hp && roomAt(foe) === roomAt(lamp) && distance(foe, lamp) < 590) investigate(run, foe, lamp);
      }
    }

    function hitEnemy(run, foe, amount, slash, origin) {
      const damage = Math.min(foe.hp, game.playerDamage(amount));
      foe.hp -= damage;
      run.stats.damageDealt += damage;
      if (damage > 0 && !foe.hp) run.stats.enemiesKilled++;
      foe.hurt = run.time + 0.23;
      if (slash) game.sound()?.swordSlash?.(0.95);
      else game.sound()?.combatHit?.(0.6);
      if (slash && damage > 0) bloodSplatter(run, foe.x, foe.y, origin);
      if (foe.hp) {
        if (!seesFish(run, foe)) investigate(run, foe, origin, true);
        return;
      }
      if (slash && (foe.kind === 'swordfish' || foe.kind === 'jelly')) {
        foe.cut = captureCut(foe, run.time);
      } else if (foe.kind === 'jelly' || foe.kind === 'swordfish') {
        foe.fall = { at: run.time, angle: foe.angle, bank: foe.bank ?? Math.sign(Math.cos(foe.angle)) };
      }
      foe.attack = null;
      if (foe === run.shark) {
        run.phase = 'warp';
        run.elapsed = 0;
        run.visionShot = { x: (run.fish.x + foe.x) / 2, y: (run.fish.y + foe.y) / 2 };
        foe.corpseFacing = Math.cos(foe.angle) < 0 ? -1 : 1;
      }
    }

    function tailPrompt(run) {
      const spin = run.shark.attack;
      return spin?.kind === 'tail' && !spin.swung && spin.caught ? spin : null;
    }

    function action(room, key) {
      const run = room.cave;
      if (run.phase === 'vision' && key === ' ') {
        const line = visionLineAt(run.elapsed);
        if (line < 0 || run.elapsed >= speechEnd()) return true;
        if (line < dialogue.length - 2) run.closingLine = { index: line, at: run.time };
        else run.closingLine = null;
        run.elapsed = line === dialogue.length - 1 ? speechEnd() : visionPause + (line + 1) * lineDuration;
        return true;
      }
      const tail = tailPrompt(run);
      if (tail && (key.length === 1 || key.startsWith('Arrow'))) {
        if (tail.answerTime === undefined) {
          const t = clamp((run.time - tail.at) / tailImpact, 0, 1);
          tail.answerTime = t;
          tail.flashAt = run.time;
          tail.dodged = key === tail.key && Math.abs(lerp(82, 22, t) - 29) <= 7;
        }
        return true;
      }
      if (!['hatch', 'play', 'unlock', 'exit-open'].includes(run.phase)) return false;
      if (key !== ' ' || document.activeElement?.matches('button, a')) return false;
      if (run.fish.breach || run.time < run.dashAt || run.fish.dodge?.until > run.time || run.shark.attack?.kind === 'grab') return true;
      const [mx, my] = game.keyDir();
      const fish = run.fish;
      const aim = game.aim;
      const [dx, dy] = mx || my ? [mx, my] : aim.inside
        ? unit(run.camera + aim.x * width / game.view.w - fish.x,
          run.cameraY + aim.y * height / game.view.h - fish.y)
        : run.phase === 'hatch' ? [0, 1] : [fish.facing, 0];
      fish.dash = { dx, dy, until: run.time + 0.28, hit: new Set(), spotted: new Set(), trail: [] };
      run.dashAt = run.time + 0.75;
      game.sound()?.bubble(0.9);
      return true;
    }

    function tap(room, x, y) {
      const run = room.cave;
      if (run.phase !== 'play' || tailPrompt(run) || run.fish.dodge?.until > run.time || run.time < run.shotAt || run.shark.attack?.kind === 'grab') return;
      const fish = run.fish;
      const [dx, dy] = unit(run.camera + x * width / game.view.w - fish.x, run.cameraY + y * height / game.view.h - fish.y);
      run.shots.push({ x: fish.x, y: fish.y, dx, dy, age: 0, origin: { x: fish.x, y: fish.y } });
      run.shotAt = run.time + run.tuning.bubble_interval;
      game.sound()?.bubble(0.45);
    }

    function shots(run, dt) {
      for (const shot of run.shots) {
        const travel = run.tuning.bubble_speed * dt;
        const stop = run.finalLamp ? travel : ray(shot.x, shot.y, shot.dx, shot.dy, travel);
        let impact = stop;
        let target;
        for (const candidate of [...run.enemies, ...run.lamps]) {
          if (!candidate.hp) continue;
          const radius = candidate.kind === 'shark' ? 66 : 24;
          const dx = candidate.x - shot.x, dy = candidate.y - shot.y;
          const forward = dx * shot.dx + dy * shot.dy;
          const across = dx * shot.dy - dy * shot.dx;
          if (Math.abs(across) > radius) continue;
          const half = Math.sqrt(radius ** 2 - across ** 2);
          const near = Math.max(0, forward - half);
          if (forward + half >= 0 && near <= impact && (run.finalLamp || canSee(shot, candidate))) {
            impact = near;
            target = candidate;
          }
        }
        if (target?.kind) hitEnemy(run, target, run.tuning.bubble_damage, false, shot.origin);
        else if (target) hitLamp(run, target, run.tuning.bubble_damage);
        shot.spent = !!target || stop < travel;
        shot.x += shot.dx * impact;
        shot.y += shot.dy * impact;
        shot.age += dt;
        if (run.phase !== 'play') break;
      }
      run.shots = run.shots.filter(shot => !shot.spent && shot.age < 1.7 && (!run.finalLamp || insideLampRoom(shot.x, shot.y, 0)));
    }

    function insideLampRoom(x, y, radius) {
      const wall = game.border() * width / game.view.w;
      const top = game.borderTop() * height / game.view.h;
      const floor = game.border() * height / game.view.h;
      const leftGap = Math.abs(y - height / 2) < tunnelHalfHeight() - radius;
      return y >= top + radius && y <= height - floor - radius &&
        x <= width - wall - radius && x >= (leftGap ? 0 : wall + radius);
    }

    const inKelp = (x, y) => kelpBeds.some(([left, right, base]) =>
      x > left && x < right && y > base - 150 && y < base + 23);

    function swim(run, dt, [dx, dy]) {
      const fish = run.fish;
      if (run.shark.attack?.kind === 'grab' || tailPrompt(run)) return;
      const dash = fish.dash && fish.dash.until > run.time ? fish.dash : null;
      const dodge = fish.dodge && fish.dodge.until > run.time ? fish.dodge : null;
      const motion = dodge || dash;
      const speed = dodge ? (dodge.speed ?? 850) : dash ? run.tuning.dash_speed : run.tuning.swim_speed;
      const blend = motion ? 1 : 1 - Math.exp(-11 * dt);
      const bounce = run.time < (fish.bounceUntil ?? 0);
      fish.vx = bounce ? fish.vx * Math.exp(-5 * dt) : lerp(fish.vx, (motion?.dx ?? dx) * speed, blend);
      fish.vy = bounce ? fish.vy * Math.exp(-5 * dt) : lerp(fish.vy, (motion?.dy ?? dy) * speed, blend);
      if (Math.abs(fish.vx) > 8) fish.facing = Math.sign(fish.vx);
      if (Math.hypot(fish.vx, fish.vy) > 14) fish.angle = Math.atan2(fish.vy, fish.vx);
      const x = fish.x, y = fish.y;
      const gateClosed = !run.revisit && run.phase !== 'exit-open';
      const attackDash = dash && !dodge && run.phase === 'play' ? dash : null;
      if (attackDash) markDashSight(run, attackDash);
      const obstructed = (px, py, radius) => run.finalLamp ? !insideLampRoom(px, py, radius)
        : blocked(px, py, radius) || (gateClosed && py >= exitY && px + fishLength * 0.46 > door.x);
      const impact = dash && !dodge ? {} : null;
      const free = move(fish, fish.vx * dt, fish.vy * dt, 17, !!impact, obstructed, impact);
      fish.hidden = !run.finalLamp && inKelp(fish.x, fish.y);
      if (impact?.normal) {
        const [nx, ny] = impact.normal;
        const inward = fish.vx * nx + fish.vy * ny;
        const kelpImpact = !run.finalLamp && (fish.hidden || inKelp(x, y));
        if (kelpImpact && inward < -35) {
          const recoil = Math.min(-inward * 0.14, 115);
          fish.vx = (fish.vx - inward * nx) * 0.66 + recoil * nx;
          fish.vy = (fish.vy - inward * ny) * 0.66 + recoil * ny;
          fish.dash = null;
          fish.bounceUntil = run.time + 0.12;
          game.sound()?.thump?.(0.4);
        } else if (!free && !kelpImpact && game.rebound(fish, nx, ny)) fish.bounceUntil = run.time + 0.24;
      }
      if (!attackDash) return;
      if (run.awaitingKey && Math.hypot(fish.x - x, fish.y - y) > 0.1) {
        const shark = run.shark;
        const corpse = floatingShark(run);
        if (nearSegment(corpse, x, y, fish.x, fish.y, 68) && canSee(fish, corpse)) {
          shark.cut = captureCut(corpse, run.time);
          shark.cut.y = corpse.y;
          run.awaitingKey = false;
          run.keyPickup = { x: corpse.x, y: corpse.y, age: 0 };
          bloodSplatter(run, corpse.x, corpse.y, { x, y });
          game.sound()?.swordSlash?.(0.95);
        }
      }
      markDashSight(run, attackDash);
      for (const target of [...run.enemies, ...run.lamps]) {
        if (target.hp <= 0 || dash.hit.has(target) ||
            !nearSegment(target, x, y, fish.x, fish.y, target.kind === 'shark' ? 66 : 33) ||
            (!run.finalLamp && !canSee(fish, target))) continue;
        dash.hit.add(target);
        if (target.kind) hitEnemy(run, target, dash.spotted.has(target) ? run.tuning.spotted_dash_damage : run.tuning.unseen_dash_damage, true, { x, y });
        else hitLamp(run, target, run.tuning.unseen_dash_damage);
        if (run.phase !== 'play') break;
      }
    }

    function finishAttack(run, foe) {
      foe.attack = null;
      foe.next = run.time + (foe.kind === 'shark' ? rand(3, 6) : rand(1.1, 1.7)) * run.tuning.enemy_attack_interval;
    }

    function committedAttack(foe) {
      return ['lunge-approach', 'charge', 'recoil'].includes(foe.attack?.kind) && foe.kind === 'swordfish';
    }

    function beginCharge(run, foe, attack, target) {
      if (foe.kind === 'swordfish') {
        attack.target = { x: target.x, y: target.y };
        let angle = heading(foe, target);
        // Choose a clear runway facing the locked target, including when a corner cuts across the direct line.
        const start = distance(foe, target) <= swordLength && clearPath(foe, target, clearance(foe));
        if (!start) {
          let best = Infinity;
          for (const offset of [0, -0.35, 0.35, -0.7, 0.7, -1.15, 1.15, -1.57, 1.57, Math.PI]) {
            const direction = heading(foe, target) + offset;
            const runway = { x: target.x - Math.cos(direction) * swordLength,
              y: target.y - Math.sin(direction) * swordLength };
            if (!clearPath(runway, target, clearance(foe))) continue;
            const first = nextLeg(foe, runway, clearance(foe));
            if (first === foe) continue;
            const cost = distance(foe, runway) + (first === runway ? 0 : 160) + 60 * Math.abs(offset);
            if (cost >= best) continue;
            best = cost;
            attack.runway = runway;
            angle = direction;
          }
          if (attack.runway) {
            attack.kind = 'lunge-approach';
            attack.at = run.time;
            return;
          }
        }
        launchLunge(run, foe, attack, angle);
        return;
      }
      attack.dx = Math.cos(foe.angle);
      attack.dy = Math.sin(foe.angle);
      attack.remaining = clamp(distance(target, foe), 65, 640);
      attack.at = run.time;
      attack.kind = 'charge';
    }

    function launchLunge(run, foe, attack, angle) {
      foe.angle = angle;
      attack.dx = Math.cos(angle);
      attack.dy = Math.sin(angle);
      attack.remaining = distance(foe, attack.target) + swordLength;
      attack.at = run.time;
      attack.kind = 'charge';
    }

    function rebound(run, foe, attack) {
      const radius = clearance(foe);
      attack.kind = 'recoil';
      attack.at = run.time;
      attack.dx *= -1;
      attack.dy *= -1;
      burst(run, foe.x - attack.dx * radius, foe.y - attack.dy * radius, '#988680');
    }

    function attack(run, foe, dt) {
      const fish = run.fish;
      const moveState = foe.attack;
      const age = run.time - moveState.at;
      if (moveState.kind === 'windup') {
        const duration = 2;
        const target = foe.tracking ? fish : foe.lastSeen;
        if (!target) { finishAttack(run, foe); return; }
        if (distance(foe, target) > 16) turn(foe, heading(foe, target), dt, 10);
        moveState.coil = smooth(clamp(age / duration, 0, 1));
        const retreat = 20 * Math.sin(Math.PI * clamp(age / duration, 0, 1));
        move(foe, -Math.cos(foe.angle) * retreat * dt, -Math.sin(foe.angle) * retreat * dt, clearance(foe));
        if (age >= duration) {
          beginCharge(run, foe, moveState, target);
        }
        return;
      }
      if (moveState.kind === 'lunge-approach') {
        const remaining = distance(foe, moveState.runway);
        approach(foe, moveState.runway, 455, dt);
        if (distance(foe, moveState.runway) < 0.8) {
          launchLunge(run, foe, moveState, heading(foe, moveState.target));
          dt = Math.max(0, dt - remaining / 455);
        } else if (age > 3) {
          const angle = heading(foe, moveState.target);
          moveState.dx = Math.cos(angle);
          moveState.dy = Math.sin(angle);
          rebound(run, foe, moveState);
          return;
        } else return;
      }
      if (moveState.kind === 'charge') {
        const sword = foe.kind === 'swordfish';
        const x = foe.x, y = foe.y;
        // The tail stroke builds speed before contact. Only ease out in the wake past the target.
        const coast = Math.sqrt(clamp(moveState.remaining / (swordLength * 0.7), 0, 1));
        const speed = sword ? lerp(120, lerp(670, 1190, smooth(clamp((run.time - moveState.at) / 0.105, 0, 1))), coast) : 545;
        const travel = Math.min(moveState.remaining, speed * dt);
        const clear = move(foe, moveState.dx * travel, moveState.dy * travel, clearance(foe), true);
        moveState.remaining -= travel;
        if (!moveState.hit && nearSegment(fish, x, y, foe.x, foe.y, sword ? 40 : 76) && canSee(foe, fish)) {
          hurtFish(run, sword ? 10 : 8);
          if (!sword) {
            game.sound()?.chomp?.();
            foe.attack = { kind: 'grab', at: run.time, shakes: 0 };
            return;
          }
          moveState.hit = true;
        }
        if (!clear) rebound(run, foe, moveState);
        else if (moveState.remaining <= 0) finishAttack(run, foe);
        return;
      }
      if (moveState.kind === 'recoil') {
        const speed = 220 * Math.exp(-age * 9);
        move(foe, moveState.dx * speed * dt, moveState.dy * speed * dt, clearance(foe));
        if (age > (foe.kind === 'swordfish' ? 0.72 : 0.32)) finishAttack(run, foe);
        return;
      }
      if (moveState.kind === 'grab') {
        const x = foe.x + Math.cos(foe.angle) * 49;
        const y = foe.y + Math.sin(foe.angle) * 39 + Math.sin(age * 24) * 11;
        move(fish, x - fish.x, y - fish.y, 17);
        if (age >= 0.22 * (moveState.shakes + 1) && moveState.shakes < 4) {
          moveState.shakes++;
          game.sound()?.chomp?.();
          hurtFish(run, 4);
        }
        if (age >= 1.12) {
          fish.dodge = { dx: Math.cos(foe.angle), dy: Math.sin(foe.angle), until: run.time + 0.24 };
          finishAttack(run, foe);
        }
        return;
      }
      if (moveState.kind === 'tail-approach') {
        const target = foe.tracking ? fish : foe.lastSeen;
        if (!target) { finishAttack(run, foe); return; }
        approach(foe, target, 410, dt);
        if (foe.tracking && distance(foe, fish) <= 126) {
          foe.attack = { kind: 'tail', at: run.time, key: 'wasd'[Math.floor(rand(0, 4))], caught: canSee(foe, fish) };
          if (foe.attack.caught) {
            fish.vx = fish.vy = 0;
            fish.dash = fish.dodge = null;
          }
        } else if (age > 1.3) finishAttack(run, foe);
        return;
      }
      if (age >= tailImpact && !moveState.swung) {
        moveState.swung = true;
        if (moveState.caught) {
          const [dx, dy] = unit(fish.x - foe.x || 1, fish.y - foe.y);
          const dodged = moveState.dodged;
          if (moveState.answerTime === undefined) {
            moveState.answerTime = 1;
            moveState.flashAt = run.time;
          }
          fish.dodge = { dx, dy, speed: dodged ? 850 : 620, until: run.time + (dodged ? 0.32 : 0.26) };
          if (dodged) game.sound()?.bubble(0.7);
          else hurtFish(run, 15);
        }
      }
      if (age >= spinRecovery) finishAttack(run, foe);
    }

    function jellyOrbit(run, foe, dt, center = { x: foe.homeX, y: foe.homeY }) {
      foe.orbit += dt * 1.55;
      const target = {
        x: center.x + Math.cos(foe.orbit) * 22,
        y: center.y + Math.sin(foe.orbit) * 22
      };
      approach(foe, target, run.tuning.jelly_speed, dt);
    }

    function jellyContact(run, foe) {
      if (run.time >= foe.contactAt && distance(foe, run.fish) <= 34 && canSee(foe, run.fish)) {
        foe.contactAt = run.time + 1;
        hurtFish(run, run.tuning.jelly_damage, 1);
      }
    }

    const inView = (run, x, y, margin = 0) => x >= run.camera - margin && x <= run.camera + width + margin &&
      y >= run.cameraY - margin && y <= run.cameraY + height + margin;

    function interruptTalk(run, talk) {
      const witnesses = talk.actors.filter(foe => foe.hp && seesFish(run, foe));
      if (!witnesses.length) return false;
      const { x, y } = run.fish;
      const target = { x, y };
      talk.finished = true;
      talk.active = talk.visible = false;
      talk.interruption = { target, until: run.time + 0.42 };
      for (const foe of talk.actors) {
        if (!foe.hp) continue;
        investigate(run, foe, target);
        if (witnesses.includes(foe)) observeFish(run, foe);
      }
      return true;
    }

    function updateTalks(run, dt) {
      for (const talk of run.talks) {
        talk.active = talk.visible = false;
        if (talk.finished || talk.actors.some(foe => !foe.hp)) continue;
        const visible = talk.actors.some(foe => inView(run, foe.x, foe.y) && canSee(run.fish, foe));
        if (!talk.started && !visible) continue;
        talk.started = true;
        if (interruptTalk(run, talk)) continue;
        if (talk.actors.some(foe => foe.awareness || foe.attack)) continue;
        if (talk.loop !== undefined && talk.line >= talk.loop && !visible) continue;
        talk.active = true;
        talk.visible = visible;
        const words = talk.lines[talk.line][1];
        talk.age += dt;
        if (talk.age < clamp(1.4 + words.length * 0.043, 1.6, 4.2)) continue;
        talk.age = 0;
        if (++talk.line < talk.lines.length) continue;
        if (talk.loop !== undefined) talk.line = talk.loop;
        else {
          talk.finished = true;
          talk.active = talk.visible = false;
        }
      }
    }

    function enemyStep(run, foe, dt) {
      if (!foe.hp) return;
      const jelly = foe.kind === 'jelly';
      if (foe.talk?.active) {
        const partner = foe.talk.actors.find(actor => actor !== foe);
        turn(foe, heading(foe, partner), dt);
      }
      const side = Math.cos(foe.angle);
      if (Math.abs(side) > 0.28) foe.rollTo = Math.sign(side);
      foe.bank = lerp(foe.bank ?? -1, foe.rollTo ?? -1, 1 - Math.exp(-19 * dt));
      if (foe.talk?.active || (foe.talk?.waitAtStart && !foe.talk.started && !foe.awareness)) return;
      const fish = run.fish;
      const visible = observeFish(run, foe);
      const interruption = foe.talk?.interruption;
      if (interruption?.until > run.time) {
        turn(foe, heading(foe, interruption.target), dt, 9);
        return;
      }
      if (foe.attack) { attack(run, foe, dt); return; }
      if (visible && foe.awareness === 'alarmed') {
        if (jelly) {
          jellyContact(run, foe);
          if (run.phase !== 'failed') approach(foe, fish, run.tuning.jelly_speed, dt);
        } else if (run.time >= foe.next && distance(foe, fish) < 690) {
          foe.attacks++;
          const spin = foe.kind === 'shark' && foe.attacks % 4 === 0;
          foe.attack = { kind: spin ? 'tail-approach' : 'windup', at: run.time };
        } else if (distance(foe, fish) > 190) approach(foe, fish, 125, dt);
        else turn(foe, heading(foe, fish), dt, 5);
        return;
      }
      if (foe.investigate?.faceUntil > run.time) {
        turn(foe, heading(foe, foe.investigate.target), dt, 9);
        return;
      }
      const search = foe.search ?? foe.investigate;
      if (search) {
        const target = search.target;
        const reached = distance(foe, target) <= (foe.lastSeen || jelly ? 14 : 42);
        if (!search.stop && !reached && run.time < search.until) {
          approach(foe, target, jelly ? run.tuning.jelly_speed : foe.lastSeen ? 155 : 180, dt);
        } else {
          search.stop ??= pause(run, foe, foe.lastSeen ? 1.5 : 3);
          if (jelly) {
            search.orbitCenter ??= reached ? target : { x: foe.x, y: foe.y };
            jellyOrbit(run, foe, dt, search.orbitCenter);
          }
          if (jelly ? run.time >= search.stop.end : lookAround(run, foe, search.stop, dt)) {
            foe.search = foe.lastSeen = foe.investigate = foe.stop = null;
            foe.patrolSpeed = 0;
            foe.awareness = null;
          }
        }
        return;
      }
      if (jelly) jellyOrbit(run, foe, dt);
      else patrol(run, foe, dt);
    }

    function fireHeld(room) {
      const aim = game.aim;
      if (aim.firing && aim.inside) tap(room, aim.x, aim.y);
    }

    function play(room, run, dt, direction) {
      const holdingDown = direction[0] === 0 && direction[1] > 0;
      if (!holdingDown || run.fish.dash?.until > run.time) run.arrivalHold = false;
      if (!run.arrivalHold) swim(run, dt, direction);
      const fish = run.fish;
      const noseY = fish.y + Math.sin(fish.angle) * fishLength * 0.48;
      const mouthLine = game.borderTop() * height / game.view.h;
      if (run.phase === 'play' && fish.vy < 0 && noseY <= mouthLine &&
          Math.abs(fish.x - entranceX) <= hatchWidth / 2) {
        startPassage(run, true);
        return;
      }
      if (run.phase !== 'play') return;
      fireHeld(room);
      shots(run, dt);
      if (run.phase !== 'play') return;
      updateTalks(run, dt);
      const chamber = roomAt(fish);
      for (const foe of run.enemies) {
        const location = roomAt(foe);
        if (location !== chamber && !foe.awareness && !foe.tracking && location === foe.chamber &&
            !inView(run, foe.x, foe.y, 80) && !foe.talk?.active &&
            !doorsByRoom[chamber].some(gap => gap.a === location || gap.b === location)) continue;
        enemyStep(run, foe, dt);
        if (run.phase !== 'play') break;
      }
      if (run.revisit && roomAt(fish) === 8 && fish.x >= exitTrigger) {
        run.phase = 'exit-tunnel';
        game.nextRoom(room, { transition: true });
        return;
      }
      if (run.phase === 'play' && run.key && distance(run.fish, door) < 57) {
        run.phase = 'unlock';
        run.elapsed = 0;
        game.sound()?.ding(0.75);
      }
    }

    function startPassage(run, reverse = false) {
      run.phase = 'passage';
      run.cameraVX = run.cameraVY = 0;
      run.cameraLookX = run.cameraLookY = 0;
      run.passageDirection = reverse ? -1 : 1;
      // Start on the straight leg at Fish's current depth.
      run.passageAt = reverse ? passageLength - (entranceExit - run.fish.y)
        : Math.max(0, run.fish.y - hatchY + 78);
      run.fish.dash = null;
      if (!reverse) {
        run.fish.x = shaftX;
        run.fish.y += upperHatchY - hatchY;
        run.camera += shaftX - entranceX;
        run.cameraY += upperHatchY - hatchY;
      }
    }

    function swimPassage(room, run, dt) {
      const fish = run.fish;
      const direction = run.passageDirection;
      const onTitleLeg = direction > 0 ? run.passageAt >= titleStart && run.passageAt < titleEnd
        : run.passageAt > titleStart && run.passageAt <= titleEnd;
      const duration = Math.max(0.3, game.num('tunnel_time', 5) * (Portfolio.reduceMotion.matches ? 0.4 : 1));
      const speed = onTitleLeg ? (titleEnd - titleStart) / duration : passageSpeed;
      run.passageAt = clamp(run.passageAt + direction * speed * dt, 0, passageLength);
      const end = passageRoute.findIndex((point, i) => i > 0 && point.at >= run.passageAt);
      const a = passageRoute[end - 1], b = passageRoute[end];
      const t = (run.passageAt - a.at) / (b.at - a.at);
      fish.x = lerp(a.x, b.x, t);
      fish.y = lerp(a.y, b.y, t);
      fish.facing = direction;
      turn(fish, Math.atan2(direction * (b.y - a.y), direction * (b.x - a.x)), dt, 14);
      if (run.passageAt === 0 && direction < 0) {
        finishSeaPassage(room, run);
      } else if (run.passageAt === passageLength) {
        run.phase = 'play';
        run.elapsed = 0;
        run.arrivalHold = true;
      }
      fish.vx = fish.vy = 0;
    }

    function swimEntrance(run, dt, direction) {
      const fish = run.fish;
      const { sea, ox, oy } = seaOffsets();
      const surfaceY = sea.surface - oy;
      if (fish.breach) {
        sea.advanceBreach(fish, run.time, dt, 46 - ox, sea.width - 46 - ox);
        return;
      }
      const [dx, dy] = direction;
      const dash = fish.dash?.until > run.time ? fish.dash : null;
      const bouncing = run.bounceUntil > run.time;
      const speed = dash ? 900 : 260;
      const ease = dash ? 1 : 1 - Math.exp(-12 * dt);
      if (bouncing) {
        fish.vx *= Math.exp(-3.8 * dt);
        fish.vy *= Math.exp(-3.8 * dt);
      } else {
        fish.vx = lerp(fish.vx, (dash?.dx ?? dx) * speed, ease);
        fish.vy = lerp(fish.vy, (dash?.dy ?? dy) * speed, ease);
      }
      if (Math.abs(fish.vx) > 10) fish.facing = Math.sign(fish.vx);
      if (Math.hypot(fish.vx, fish.vy) > 16) turn(fish, Math.atan2(fish.vy, fish.vx), dt, 13);
      if (dash && fish.vy < 0 && fish.y + fish.vy * dt <= surfaceY + 19) {
        sea.startBreach(fish, surfaceY, run.time);
        return;
      }
      const steps = Math.max(1, Math.ceil(Math.hypot(fish.vx, fish.vy) * dt / 8));
      for (let i = 0; i < steps; i++) {
        const rawY = fish.y + fish.vy * dt / steps;
        const y = clamp(rawY, surfaceY + 19, hatchContact);
        const backMouth = Math.abs(y + oy - sea.backY) < tunnelHalfHeight();
        const rawX = fish.x + fish.vx * dt / steps;
        const x = clamp(rawX, (backMouth ? 20 : 46) - ox, sea.width - 46 - ox);
        fish.x = x;
        fish.y = y;
        if (run.hatchHits === 3 && rawY >= hatchContact && Math.abs(x - entranceX) < 26 && fish.vy > 0) {
          startPassage(run);
          break;
        }
        const hitSide = x !== rawX && !(backMouth && rawX < x);
        const hitFloor = rawY > hatchContact;
        const hitRoof = rawY < surfaceY + 19;
        if (dash && (hitSide || hitFloor || hitRoof)) {
          const hatchHit = hitFloor && run.hatchHits < 3 && x > hatchX && x < hatchX + hatchWidth;
          fish.dash = null;
          fish.vx = hitSide ? -fish.vx * 0.70 : fish.vx * 0.32;
          fish.vy = hitFloor || hitRoof ? -fish.vy * (hatchHit ? 0.80 : 0.70) : fish.vy * 0.32;
          run.bounceUntil = run.time + 0.39;
          if (hatchHit) {
            run.hatchHits++;
            burst(run, x, hatchY - 7, '#bd9069');
          }
          if (hatchHit && run.hatchHits === 3) game.sound()?.woodBreak();
          game.sound()?.thump?.();
          break;
        }
        if (hitSide) fish.vx = 0;
        if (hitFloor || hitRoof) fish.vy = 0;
      }
    }

    function recordDashTrail(trail, fish, fromX, fromY) {
      const { angle, facing, hidden } = fish;
      if (!trail.length) trail.push({ x: fromX, y: fromY, angle, facing, hidden });
      let last = trail.at(-1);
      let gap = distance(last, fish);
      while (gap >= 17) {
        const x = lerp(last.x, fish.x, 17 / gap);
        const y = lerp(last.y, fish.y, 17 / gap);
        last = { x, y, angle, facing, hidden };
        trail.push(last);
        if (trail.length > 4) trail.shift();
        gap = distance(last, fish);
      }
    }

    function panChamber(run, dt, dashing = run.fish.dash?.until > run.time, aim = game.aim) {
      if (dashing) {
        run.cameraVX = run.cameraVY = 0;
        return;
      }
      const chamber = roomAt(run.fish);
      run.chamber = chamber;

      const { x, y } = run.fish;
      const originX = roomX(chamber), originY = roomY(chamber);
      let targetX = originX, targetY = originY, influence = 0;
      let lookX = 0, lookY = 0;
      let minLookX = 0, maxLookX = 0, minLookY = 0, maxLookY = 0;
      const canLook = run.phase === 'play' || run.phase === 'exit-open';
      const look = aim.inside && canLook;
      const mouseX = look ? clamp(aim.x / game.view.w * 2 - 1, -1, 1) : 0;
      const mouseY = look ? clamp(aim.y / game.view.h * 2 - 1, -1, 1) : 0;

      for (const gap of doorsByRoom[chamber]) {
        const size = gap.horizontal ? width : height;
        const side = gap.edge === (gap.horizontal ? originX : originY) ? -1 : 1;
        const depth = gap.horizontal ? Math.abs(x - gap.edge) : Math.hypot(y - gap.edge, x - (gap.low + gap.high) / 2);
        const reach = size * (gap.horizontal ? 0.46 : 0.52);
        // The whole doorway has matching framing on either side of its seam.
        const inner = gap.horizontal ? 0 : (gap.high - gap.low) / 2;
        const weight = smooth(clamp((reach - depth) / (reach - inner), 0, 1));
        const pointer = gap.horizontal ? mouseX : mouseY;
        const pull = smooth(clamp((pointer * side - 0.16) / 0.84, 0, 1));
        if (gap.horizontal) {
          const span = side * 145;
          minLookX = Math.min(minLookX, span);
          maxLookX = Math.max(maxLookX, span);
          lookX += span * pull;
        } else {
          const span = side * 105 * weight;
          minLookY = Math.min(minLookY, span);
          maxLookY = Math.max(maxLookY, span);
          lookY += span * pull;
        }
        if (weight <= influence) continue;
        targetX = originX + (gap.horizontal ? side * size / 2 * weight : 0);
        targetY = originY + (gap.horizontal ? 0 : side * size / 2 * weight);
        influence = weight;
      }

      // Ease mouse input separately so swimming keeps its existing response.
      const lookEase = 1 - Math.exp(-2.2 * dt);
      const easeLook = (current, target, low, high) => {
        if (!canLook) return 0;
        const next = clamp(lerp(current ?? 0, target, lookEase), low, high);
        return Math.abs(next - target) < 0.1 ? target : next;
      };
      run.cameraLookX = easeLook(run.cameraLookX, lookX, minLookX, maxLookX);
      run.cameraLookY = easeLook(run.cameraLookY, lookY, minLookY, maxLookY);
      const lookScale = 1 - 0.65 * influence;
      targetX = clamp(targetX + run.cameraLookX * lookScale, 0, exitX);
      targetY = clamp(targetY + run.cameraLookY * lookScale, 0, exitY);

      // Carry camera velocity through doorway changes and quick reversals.
      const response = 7;
      const decay = Math.exp(-response * dt);
      const follow = (position, velocity, target) => {
        const error = position - target;
        const tangent = velocity + response * error;
        const offset = (error + tangent * dt) * decay;
        const speed = (velocity - response * tangent * dt) * decay;
        return Math.abs(offset) < 0.35 && Math.abs(speed) < 1 ? [target, 0] : [target + offset, speed];
      };
      [run.camera, run.cameraVX] = follow(run.camera, run.cameraVX ?? 0, targetX);
      [run.cameraY, run.cameraVY] = follow(run.cameraY, run.cameraVY ?? 0, targetY);
    }

    function steer(room, dt, direction) {
      const run = room.cave;
      const fish = run.fish;
      const fromX = fish.x, fromY = fish.y;
      run.elapsed += dt;
      const t = run.elapsed;
      const pickup = run.keyPickup;
      if (pickup) {
        pickup.age += dt;
        if (pickup.age >= keyPickupTime) {
          run.keyPickup = null;
          run.key = true;
          game.sound()?.ding(0.6);
        }
      }
      const step = run.phase === 'warp' ? dt * lerp(1, 0.06, smooth(clamp(t / 1.5, 0, 1)))
        : run.keyPickup ? dt * lerp(0.23, 1, smooth(pickup.age / keyPickupTime)) : dt;
      run.time += step;
      const dashing = fish.dash?.until > run.time;
      run.bursts = run.bursts.filter(effect => run.time - effect.at < 0.95);
      if (run.finalLamp) {
        if (!run.entered) {
          const entry = game.fish;
          fish.x = entry.x * width / game.view.w;
          fish.y = entry.y * height / game.view.h;
          fish.vx = entry.vx * width / game.view.w;
          fish.facing = fish.vx < 0 ? -1 : 1;
          fish.angle = fish.facing < 0 ? Math.PI : 0;
          run.entered = true;
        }
        swim(run, step, direction);
        fireHeld(room);
        shots(run, step);
        if (!run.finalLamp.hp) {
          if (run.time >= run.finalLamp.brokenAt + 0.65) game.beatRoom();
        } else if (run.fish.vx < 0 && run.fish.x - fishLength * 0.48 < game.border() * width / game.view.w &&
            Math.abs(run.fish.y - height / 2) < tunnelHalfHeight() - 17) game.goBack();
        return { x: fish.x * game.view.w / width, y: fish.y * game.view.h / height,
          facing: fish.facing, positioned: true, len: fishLength * game.view.w / width };
      }
      if (run.phase === 'passage') {
        swimPassage(room, run, dt);
      } else if (run.phase === 'dive-lead') {
        return diveLead(run, dt);
      } else if (run.phase === 'intro') {
        const braking = clamp((t - chaseSeconds) / brakingTime, 0, 1);
        fish.x = entranceX + Math.sin(t * 4) * 8 * (1 - braking);
        fish.y = t < chaseSeconds ? fishStart + fishChaseSpeed * t
          : lerp(fishAtDive, fishStop, 1 - (1 - braking) ** 2);
        leaveChaseBubbles(run);
        run.hatch = clamp((t - 2.88) / 0.16, 0, 1) ** 3;
        if (run.hatch === 1 && !run.slammed) {
          run.slammed = true;
          for (const x of [hatchX + 22, entranceX, hatchX + hatchWidth - 8]) {
            burst(run, x, hatchY - 6, '#baa48e');
          }
          game.sound()?.doorSlam?.();
        }
        if (braking === 1) { run.phase = 'hatch'; run.elapsed = 0; }
      } else if (run.phase === 'hatch') {
        swimEntrance(run, dt, direction);
        if (run.phase === 'hatch') {
          const { sea, ox, oy } = seaOffsets();
          if (fish.x + ox <= 36 && fish.vx < 0 && Math.abs(fish.y + oy - sea.backY) < tunnelHalfHeight()) {
            game.goBackWorld();
          }
        }
      } else if (run.phase === 'play') {
        play(room, run, step, direction);
      } else if (run.phase === 'warp') {
        const drift = Math.exp(-t * 7);
        move(fish, fish.vx * drift * step, fish.vy * drift * step, 17);
        if (t >= stretchTime) {
          run.shark.corpseFacing = -1;
          run.phase = 'vision';
          run.elapsed = 0;
        }
      } else if (run.phase === 'vision') {
        const index = visionLineAt(t);
        if (!run.visionSlashPlayed && lerp(slashFromX, slashToX, slashProgress(t)) >= slashContactX) {
          run.visionSlashPlayed = true;
          const effect = { time: t, bursts: [] };
          bloodSplatter(effect, slashContactX, 323, { x: slashFromX, y: 323 });
          run.visionBlood = effect.bursts;
          game.sound()?.swordSlash?.(0.95);
        }
        if (t < speechEnd()) {
          game.sound()?.visionAmbience?.(true);
          if (index >= 0 && run.spokenLine !== index) {
            run.spokenLine = index;
            game.sound()?.bubble(0.45);
          }
        } else {
          const fade = smooth(clamp((t - speechEnd()) / visionFade, 0, 1));
          game.sound()?.visionAmbience?.(true, 1 - fade);
          if (fade === 1) {
            game.sound()?.visionAmbience?.(false);
            run.phase = 'vision-return';
            run.elapsed = 0;
            run.awaitingKey = true;
            run.shark.floatAt = run.time;
            run.visionShot ??= { x: (fish.x + run.shark.x) / 2, y: (fish.y + run.shark.y) / 2 };
            makeRoomForCorpse(run);
            fish.vx = fish.vy = 0;
            fish.dash = fish.dodge = null;
          }
        }
      } else if (run.phase === 'vision-return' && t >= visionReturnTime) {
        run.phase = 'play';
        run.elapsed = 0;
        run.dashAt = run.time;
      } else if (run.phase === 'unlock' || run.phase === 'exit-open') {
        if (run.phase === 'unlock') {
          if (!run.exitSnapshot && t >= 0.2) {
            run.exitSnapshot = ++exitSnapshotId;
            game.paintNext(() => exitFrame(run), () => game.warmPassage(game.gapH()));
          }
          if (t >= door.unlockTime) run.phase = 'exit-open';
        }
        swim(run, dt, direction);
        if (run.phase === 'exit-open' && roomAt(fish) === 8 && fish.x >= exitTrigger) {
          run.phase = 'exit-tunnel';
          run.stats.caveCleared = true;
          run.stats.caveStealth = !run.alarmedEnemies;
          run.stats.caveBossOnly = run.enemies.every(foe => foe === run.shark || foe.hp > 0);
          run.stats.caveSwept = run.enemies.every(foe => !foe.hp);
          game.beatRoom();
          game.nextRoom(room, { transition: true });
        }
      }
      if (fish.dash?.until > run.time && !(fish.dodge?.until > run.time)) {
        recordDashTrail(fish.dash.trail, fish, fromX, fromY);
      }
      const passage = run.phase === 'passage';
      const inChambers = !passage && !openingPhases.includes(run.phase);
      const chase = run.phase === 'intro' ? clamp(run.elapsed / chaseSeconds, 0, 1) : 1;
      run.zoom = lerp(0.51, 1, smooth(chase));
      const framing = run.phase === 'intro' ? lerp(100, 226, smooth(clamp((run.elapsed - 2.35) / 0.85, 0, 1))) : 226;
      const horizontal = passage ? smooth(clamp(Math.min(fish.x - shaftX, entranceX - fish.x) / 240, 0, 1)) : 0;
      const landing = 226 * clamp((fish.y - hatchY) / (entranceExit - hatchY), 0, 1);
      const cameraY = run.phase === 'hatch'
        ? clamp(fish.y - framing, game.airshipSea().surface - seaOffsets().oy - (fish.breach ? 245 : 80),
          hatchY - height * 0.45)
        : passage || run.phase === 'intro'
          ? Math.min(0, fish.y - lerp(framing, height / 2, horizontal) + landing) : 0;

      const traverse = clamp((fish.x - shaftX) / (entranceX - shaftX), 0, 1);
      const drift = passage ? run.passageDirection * 140 * Math.sin(Math.PI * traverse) : 0;
      const cameraX = passage ? clamp(fish.x - width / 2 - drift, shaftX - entranceX, 0)
        : run.phase === 'hatch'
          ? clamp(fish.x - width / 2, -seaOffsets().ox, game.airshipSea().width - width - seaOffsets().ox)
          : 0;
      if (inChambers) {
        panChamber(run, dt, dashing);
        updateKelp(run, dt);
      } else {
        run.cameraY = lerp(run.cameraY, cameraY, 1 - Math.exp(-10 * dt));
        run.camera = lerp(run.camera, cameraX, 1 - Math.exp(-7 * dt));
      }
      return { x: (fish.x - run.camera) * game.view.w / width, y: (fish.y - run.cameraY) * game.view.h / height,
        facing: fish.facing, positioned: true, len: fishLength * game.view.w / width };
    }

    function oval(ctx, x, y, rx, ry, color) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    function label(ctx, value, x, y, size, color = '#f3e5cf', weight = 700) {
      ctx.fillStyle = color;
      ctx.font = `${weight} ${size}px Archivo, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(value, x, y);
    }

    function path(ctx, points) {
      points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.closePath();
    }

    const exitOverlap = () => Math.ceil(game.rockOverlap * width / game.view.w) + 2;

    const stonePad = 2, floorBleed = 192;

    // Remove covered edges before shading so a joined wall has a single lit face.
    function exposedFaces(polygons) {
      const edges = polygons.flatMap(poly => poly.map(([x, y], i) => {
        const [qx, qy] = poly[(i + 1) % poly.length];
        return { x, y, dx: qx - x, dy: qy - y, left: Math.min(x, qx), right: Math.max(x, qx),
          top: Math.min(y, qy), bottom: Math.max(y, qy) };
      }));
      const faces = new Map();
      const solid = (px, py) => polygons.some(poly => inside(px, py, poly));
      for (const edge of edges) {
        const { x, y, dx, dy } = edge;
        const length = Math.hypot(dx, dy);
        if (!length) continue;
        const divisions = [0, 1];
        for (const other of edges) {
          if (edge === other || other.left > edge.right || other.right < edge.left ||
              other.top > edge.bottom || other.bottom < edge.top) continue;
          const px = other.x - x, py = other.y - y;
          const cross = dx * other.dy - dy * other.dx;
          if (Math.abs(cross) < 0.000001) {
            if (Math.abs(px * dy - py * dx) < 0.000001) {
              const start = (px * dx + py * dy) / length ** 2;
              const end = start + (other.dx * dx + other.dy * dy) / length ** 2;
              if (start > 0 && start < 1) divisions.push(start);
              if (end > 0 && end < 1) divisions.push(end);
            }
          } else {
            const t = (px * other.dy - py * other.dx) / cross;
            const u = (px * dy - py * dx) / cross;
            if (t > 0 && t < 1 && u >= 0 && u <= 1) divisions.push(t);
          }
        }
        divisions.sort((a, b) => a - b);
        const nx = -dy / length * 0.05, ny = dx / length * 0.05;
        for (let i = 1; i < divisions.length; i++) {
          const start = divisions[i - 1], end = divisions[i];
          if (end - start < 0.000001) continue;
          const t = (start + end) / 2;
          const px = x + dx * t, py = y + dy * t;
          const left = solid(px + nx, py + ny);
          if (left === solid(px - nx, py - ny)) continue;
          const face = [[x + dx * start, y + dy * start], [x + dx * end, y + dy * end]];
          if (!left) face.reverse();
          const key = face.map(point => point.map(n => Math.round(n * 10000)).join(',')).sort().join(':');
          faces.set(key, face);
        }
      }
      return [...faces.values()];
    }

    // Each exposed edge gains a narrow strip of rugged stone on its water side.
    // Movement and enemy vision still use the original smooth chamber geometry.
    function rockFace(points) {
      const rough = [points[0]];
      for (let i = 1; i < points.length; i++) {
        const [x, y] = points[i - 1], [qx, qy] = points[i];
        const dx = qx - x, dy = qy - y;
        const length = Math.hypot(dx, dy);
        const count = Math.ceil(length / 6);
        for (let n = 1; n < count; n++) {
          const t = n / count;
          const px = lerp(x, qx, t), py = lerp(y, qy, t);
          const taper = smooth(clamp(Math.min(t, 1 - t) * length / 18, 0, 1));
          const shaft = py < 40 && Math.abs(px - entranceX) < 110;
          const noise = 0.55 * Math.sin(px * 0.043 + py * 0.057) +
            0.31 * Math.sin(px * 0.101 - py * 0.086) +
            0.14 * Math.sin(px * 0.183 + py * 0.135);
          const bump = (shaft ? 3 : 9) * taper * (noise * 0.5 + 0.5);
          rough.push([px + dy * bump / length, py - dx * bump / length]);
        }
        rough.push(points[i]);
      }
      return rough;
    }

    function stitchFaces(edges) {
      const pointKey = point => point.map(value => Math.round(value * 10000)).join(':');
      const outgoing = new Map();
      const incoming = new Set();
      for (const edge of edges) {
        const start = pointKey(edge[0]), end = pointKey(edge[1]);
        if (!outgoing.has(start)) outgoing.set(start, []);
        outgoing.get(start).push(edge);
        incoming.add(end);
      }
      const ordered = [...edges.filter(([start]) => !incoming.has(pointKey(start))), ...edges];
      const used = new Set();
      const faces = [];
      for (const edge of ordered) {
        if (used.has(edge)) continue;
        const points = [edge[0]];
        let next = edge;
        while (next && !used.has(next)) {
          used.add(next);
          const end = next[1];
          points.push(end);
          next = outgoing.get(pointKey(end))?.find(candidate => !used.has(candidate));
        }
        const xs = points.map(([x]) => x), ys = points.map(([, y]) => y);
        faces.push({ points, left: Math.min(...xs), right: Math.max(...xs),
          top: Math.min(...ys), bottom: Math.max(...ys) });
      }
      return faces;
    }

    function stonePolygons(bleed, half) {
      const far = mapWidth + bleed + 4;
      const polygons = [...chamberWalls.flat(),
        [[-width, wallEnd - 1], [hatchX, wallEnd - 1], [hatchX, -48], [hatchX - 2, -31],
          [hatchX - 9, -16], [hatchX - 22, 0], [hatchX - 40, 13], [hatchX - 63, 21], [-width, 23]],
        [[hatchX + hatchWidth, wallEnd - 1], [width, wallEnd - 1], [width, 23],
          [hatchX + hatchWidth + 63, 21], [hatchX + hatchWidth + 40, 13], [hatchX + hatchWidth + 22, 0],
          [hatchX + hatchWidth + 9, -16], [hatchX + hatchWidth + 2, -31], [hatchX + hatchWidth, -48]],
        [[-width, wallEnd - 1], [7, wallEnd - 1], [7, mapHeight], [-width, mapHeight]],
        [[mapWidth - 44, door.top], [mapWidth, door.y - half], [far, door.y - half], [far, exitY], [mapWidth - 44, exitY]],
        [[mapWidth - 44, door.bottom], [mapWidth, door.y + half], [far, door.y + half],
          [far, mapHeight], [mapWidth - 44, mapHeight]]
      ];
      const stoneBase = mapHeight + floorBleed + stonePad;
      polygons.push([[0, mapHeight - 4], [far, mapHeight - 4], [far, stoneBase], [0, stoneBase]]);
      return polygons;
    }

    function solidOutline(polygons) {
      const outline = new Path2D();
      for (const poly of polygons) {
        const area = poly.reduce((sum, [x, y], i) => {
          const [qx, qy] = poly[(i + 1) % poly.length];
          return sum + x * qy - y * qx;
        }, 0);
        path(outline, area >= 0 ? poly : [...poly].reverse());
      }
      return outline;
    }

    function polygonBounds(poly) {
      const xs = poly.map(([x]) => x), ys = poly.map(([, y]) => y);
      return { poly, left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
    }

    function containsSolid(solids, x, y) {
      return solids.some(box => x >= box.left && x <= box.right && y >= box.top && y <= box.bottom &&
        inside(x, y, box.poly));
    }

    function buildStone(polygons, bleed) {
      const far = mapWidth + bleed + 4;
      const edges = exposedFaces(polygons);
      const visibleEdge = ([[x, y], [qx, qy]]) =>
        !(y === qy && (y <= wallEnd || y >= mapHeight) ||
          x === qx && (x === far || x === -width || (x === 0 && Math.max(y, qy) > mapHeight)));
      const waterEdges = edges.filter(visibleEdge);
      // Fill the actual polygons and add outward strips. Open chains used for
      // shading can never become filled diagonals across a room.
      const strips = waterEdges.map(edge => [edge[0], ...rockFace(edge).slice(1).reverse()]);
      const solids = [...polygons, ...strips];
      const faces = stitchFaces(waterEdges).map(face => ({ ...face, points: rockFace(face.points) }));
      return {
        solids: solids.map(polygonBounds), outline: solidOutline(solids), faces,
        occluders: faces.map(face => ({ ...face, points: face.points.filter((_, i) =>
          i % 2 === 0 || i === face.points.length - 1) }))
      };
    }

    function tileBounds(index, bleed) {
      return {
        x: index === -1 ? -width : roomX(index),
        y: index <= 0 ? wallEnd : roomY(index),
        w: width + (index === 8 ? bleed : 0),
        h: height + (index <= 0 ? -wallEnd : 0) + (index >= 6 ? floorBleed : 0)
      };
    }

    function paintTile(ctx, stone, tile, painter) {
      const { x, y, w, h } = tile;
      const area = { x: x - stonePad, y: y - stonePad, w: w + stonePad * 2, h: h + stonePad * 2 };
      ctx.translate(-area.x, -area.y);
      const faces = stone.faces.filter(face => face.left < x + w + 90 && face.right > x - 90 &&
        face.top < y + h + 90 && face.bottom > y - 90).map(face => face.points);
      painter({ outline: stone.outline, faces }, area);
    }

    function stampVisible(ctx, image, x, y, w, h, bounds, pad = 0, scale = 1) {
      const left = Math.max(x, bounds.left), top = Math.max(y, bounds.top);
      const spanX = Math.min(x + w, bounds.right) - left, spanY = Math.min(y + h, bounds.bottom) - top;
      if (spanX <= 0 || spanY <= 0) return;
      ctx.drawImage(image, (left - x + pad) * scale, (top - y + pad) * scale, spanX * scale, spanY * scale,
        left, top, spanX, spanY);
    }

    function paintChambers(ctx, run, bounds) {
      const { left, top, right, bottom } = bounds ?? {
        left: run.camera, top: run.cameraY, right: run.camera + width, bottom: run.cameraY + height
      };
      for (let i = left < 0 ? -1 : 0; i < roomPlans.length; i++) {
        const x = i === -1 ? -width : roomX(i), y = i <= 0 ? wallEnd : roomY(i);
        const tileRight = x + width + (i === 8 ? exitOverlap() : 0);
        const tileBottom = (i === -1 ? height : roomY(i) + height) + (i >= 6 ? floorBleed : 0);
        if (x >= right || tileRight <= left || y >= bottom || tileBottom <= top) continue;
        const tile = tileBounds(i, exitOverlap());
        const job = tileRequest(i);
        const image = caveArt.get(job.key);
        const opacity = artOpacity(job.key);
        if (opacity < 1) {
          if (!image) requestArt([job]);
          ctx.save();
          ctx.beginPath();
          ctx.rect(tile.x, tile.y, tile.w + 1, tile.h + 1);
          ctx.clip();
          ctx.fillStyle = '#160c13';
          ctx.fill(fallbackStone(job).outline);
          ctx.restore();
        }
        if (image) {
          // Adjacent tiles share the same world coordinates at subpixel camera positions.
          ctx.save();
          ctx.globalAlpha *= opacity;
          stampVisible(ctx, image, tile.x, tile.y, tile.w + 1, tile.h + 1, { left, top, right, bottom }, stonePad);
          ctx.restore();
        }
      }
    }

    function sightShape(origin, reach, start = -Math.PI, span = 2 * Math.PI) {
      const { x, y } = origin;
      return visibilityShape(origin, reach, start, span, rocksIn(x - reach, y - reach, x + reach, y + reach));
    }

    function visibilityShape(origin, reach, start, span, faces, light = false) {
      const { x, y } = origin;
      const count = Math.ceil(span * 12);
      const angles = new Set(Array.from({ length: count + 1 }, (_, i) => span * i / count));
      for (const face of faces) for (const [px, py] of face) {
        if (Math.hypot(px - x, py - y) > reach) continue;
        const angle = (Math.atan2(py - y, px - x) - start + 4 * Math.PI) % (2 * Math.PI);
        if (angle <= span) {
          angles.add(clamp(angle - 0.0002, 0, span));
          angles.add(clamp(angle + 0.0002, 0, span));
        }
      }
      const boundary = span < 2 * Math.PI ? [[x, y]] : [];
      for (const angle of [...angles].sort((a, b) => a - b)) {
        const dx = Math.cos(start + angle), dy = Math.sin(start + angle);
        const stop = light ? Math.min(reach, rayThrough(x, y, dx, dy, reach, faces, false) + 3)
          : ray(x, y, dx, dy, reach);
        boundary.push([x + dx * stop, y + dy * stop]);
      }
      const shape = new Path2D();
      path(shape, boundary);
      return shape;
    }

    const lightSamples = [[0, 0], [10, 0], [-10, 0], [0, 10], [0, -10], [7, 7], [-7, -7]];
    function paintLamp(ctx, stone, lamp) {
      const { x, y, radius } = lamp;
      const left = x - radius, top = y - radius;
      const edges = stone.occluders.flatMap(face => {
        if (face.right < left - 10 || face.left > x + radius + 10 ||
            face.bottom < top - 10 || face.top > y + radius + 10) return [];
        const points = face.points;
        const nearby = [];
        for (let i = 1; i < points.length; i++) {
          const a = points[i - 1], b = points[i];
          if (Math.max(a[0], b[0]) >= left - 10 && Math.min(a[0], b[0]) <= x + radius + 10 &&
              Math.max(a[1], b[1]) >= top - 10 && Math.min(a[1], b[1]) <= y + radius + 10) nearby.push([a, b]);
        }
        return nearby;
      });
      ctx.translate(-left, -top);
      const glow = ctx.createRadialGradient(x, y, 9, x, y, radius);
      glow.addColorStop(0, '#f9d59aa0');
      glow.addColorStop(0.21, '#d5a67e4d');
      glow.addColorStop(1, '#d5a67e00');
      // Blend a small area emitter into one image. Rock paints over the
      // slight ray overshoot, so the glow meets the visible wall face.
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 1 / lightSamples.length;
      ctx.fillStyle = glow;
      for (const [dx, dy] of lightSamples) {
        const origin = { x: x + dx, y: y + dy };
        if (containsSolid(stone.solids, origin.x, origin.y)) continue;
        ctx.fill(visibilityShape(origin, radius + 10, -Math.PI, 2 * Math.PI, edges, true));
      }
    }

    const fixedBleed = 100, fixedHalf = (door.bottom - door.top) / 2;
    const caveArt = new Map(), pendingArt = new Map(), artReadyAt = new Map();
    let artWorker, workingArt, idleHandle, fixedStone, exitStone, exitArtKey, fallbackFixed, fallbackExit, passageArtKey, idlePassage;

    function artOpacity(key) {
      const ready = artReadyAt.get(key);
      return ready === undefined ? 0 : clamp((performance.now() - ready) / 130, 0, 1);
    }

    function releaseCaveArt() {
      artWorker?.terminate();
      if (idleHandle !== undefined) {
        if (window.cancelIdleCallback) cancelIdleCallback(idleHandle);
        else clearTimeout(idleHandle);
      }
      for (const image of caveArt.values()) image.close?.();
      caveArt.clear();
      pendingArt.clear();
      artReadyAt.clear();
      kelpRuns.clear();
      artWorker = workingArt = idleHandle = exitArtKey = exitStone = passageArtKey = idlePassage = undefined;
    }

    function tileRequest(index) {
      if (index !== 8) return { key: `tile:${index}`, index };
      const bleed = exitOverlap(), half = tunnelHalfHeight();
      return { key: `exit:${bleed}:${half}`, index, bleed, half };
    }

    function lampRequest(lamp) {
      const { x, y, radius } = lamp;
      return { key: `lamp:${x}:${y}:${radius}`, lamp: { x, y, radius } };
    }

    function fallbackStone(job) {
      if (job.index !== 8) {
        if (!fallbackFixed) {
          const polygons = stonePolygons(fixedBleed, fixedHalf);
          fallbackFixed = { outline: solidOutline(polygons), solids: polygons.map(polygonBounds) };
        }
        return fallbackFixed;
      }
      if (fallbackExit?.key !== job.key) {
        fallbackExit = { key: job.key, outline: solidOutline(stonePolygons(job.bleed, job.half)) };
      }
      return fallbackExit;
    }

    function caveArtWorker() {
      let fixed, exit, passage;
      self.onmessage = ({ data }) => {
        if (data.type === 'init') {
          fixed = buildStone(stonePolygons(fixedBleed, fixedHalf), fixedBleed);
          self.postMessage({ solids: fixed.solids.filter(box =>
            kelpBeds.some(([left, right, floor]) => box.right >= left - 6 && box.left <= right + 6 &&
              box.top <= floor + 36 && box.bottom >= floor - 125)) });
          return;
        }
        if (data.type === 'nav') {
          self.postMessage({ nav: [14, 17, 28].map(radius => [radius, staticNav(radius)]) });
          return;
        }
        const job = data.job;
        if (job.passage) {
          if (passage?.key !== job.passage.key) {
            passage = { key: job.passage.key, rocks: makePassageRocks(job.passage, rockShape) };
          }
          const { w, h } = job.tile;
          const pad = passageTileGutter * 2;
          const canvas = new OffscreenCanvas(w + pad, h + pad);
          paintPassageTile(canvas.getContext('2d'), passage.rocks, job.tile, job.passage.wallEnd,
            (shape, seed, area, ctx) => paintRockSurface(ctx, shape, seed, rockColors, area));
          const image = canvas.transferToImageBitmap();
          self.postMessage({ key: job.key, image }, [image]);
          return;
        }
        let stone = fixed;
        if (job.index === 8) {
          if (exit?.key !== job.key) {
            exit = { key: job.key, stone: buildStone(stonePolygons(job.bleed, job.half), job.bleed) };
          }
          stone = exit.stone;
        }
        const tile = job.lamp ? null : tileBounds(job.index, job.bleed);
        const radius = job.lamp?.radius;
        const canvas = tile ? new OffscreenCanvas(tile.w + stonePad * 2, tile.h + stonePad * 2)
          : new OffscreenCanvas(radius, radius);
        const ctx = canvas.getContext('2d');
        if (tile) paintTile(ctx, stone, tile, (shape, area) => paintRockSurface(ctx, shape, 41, rockColors, area));
        else {
          ctx.scale(0.5, 0.5);
          paintLamp(ctx, stone, job.lamp);
        }
        const image = canvas.transferToImageBitmap();
        self.postMessage({ key: job.key, image }, [image]);
      };
    }

    let rootSolids;
    const kelpRuns = new Set();

    function installKelpSolids(solids) {
      rootSolids = solids;
      for (const run of kelpRuns) {
        for (const plant of run.kelp) {
          const base = kelpRoot(plant.x, plant.floor, solids);
          if (base === null) continue;
          plant.top += base - plant.base;
          plant.base = base;
        }
      }
      kelpRuns.clear();
    }

    function startArtWorker() {
      if (!window.Worker || !window.OffscreenCanvas || !window.Blob) return null;
      // Shared geometry and rock painter also run on the idle fallback.
      const constants = { width, height, mapWidth, mapHeight, entranceX, hatchX, hatchWidth, hatchY,
        wallEnd, exitY, door, floorBleed, stonePad, fixedBleed, fixedHalf, chamberWalls, wallEdges,
        navPoints, navRooms, doorways, wallSolids, lightSamples, kelpBeds, passageTileGutter };
      const source = Object.entries(constants).map(([name, value]) => `const ${name} = ${JSON.stringify(value)};`)
        .concat(`const roomX = ${roomX}; const roomY = ${roomY}; const roomAt = ${roomAt};
          const smooth = ${smooth}; const clamp = ${clamp}; const lerp = ${lerp}; const distance = ${distance};`,
          game.rockWorkerSource(0.4),
          [inside, path, exposedFaces, rockFace, stitchFaces, stonePolygons, solidOutline, polygonBounds,
            containsSolid, buildStone, tileBounds, paintTile, rayThrough, visibilityShape, paintLamp,
            makePassageRocks, paintPassageTile,
            rocksIn, nearestWall, blocked, pointSegmentDistance2, clearPath, staticNav].map(fn => fn.toString()).join('\n'),
          `(${caveArtWorker})();`).join('\n');
      const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
      try {
        const worker = new Worker(url);
        worker.onmessage = ({ data }) => {
          if (artWorker !== worker) {
            data.image?.close();
            return;
          }
          if (data.solids) {
            installKelpSolids(data.solids);
            return;
          }
          if (data.nav) {
            for (const [radius, graph] of data.nav) navEdges.set(radius, graph.map(edges => new Map(edges)));
            workingArt = null;
            runArtQueue();
            return;
          }
          finishArt(data.key, data.image);
        };
        worker.onerror = () => {
          if (artWorker !== worker) return;
          const job = workingArt;
          worker.terminate();
          artWorker = null;
          workingArt = null;
          if (job && !job.nav) pendingArt.set(job.key, job);
          runArtQueue();
        };
        worker.postMessage({ type: 'init' });
        return worker;
      } catch {
        return null;
      } finally {
        URL.revokeObjectURL(url);
      }
    }

    function finishArt(key, image) {
      if ((key.startsWith('exit:') && key !== exitArtKey) ||
          (key.startsWith('passage:') && !key.startsWith(`passage:${passageArtKey}:`))) image.close?.();
      else {
        caveArt.set(key, image);
        artReadyAt.set(key, performance.now());
      }
      workingArt = null;
      runArtQueue();
    }

    function runArtQueue() {
      if (workingArt) return;
      if (!artWorker) pendingArt.delete('nav');
      const job = pendingArt.values().next().value;
      if (!job) return;
      pendingArt.delete(job.key);
      workingArt = job;
      if (artWorker) {
        artWorker.postMessage(job.nav ? { type: 'nav' } : { type: 'paint', job });
        return;
      }
      // Retain compatibility with browsers where worker canvases are unavailable.
      // Keep synchronous painting out of the frame callback even there.
      const paint = () => {
        idleHandle = undefined;
        if (job.passage) {
          if (idlePassage?.key !== job.passage.key) {
            idlePassage = { key: job.passage.key, rocks: makePassageRocks(job.passage,
              (points, rough, _amp, seed, span) => game.makeRock(points, rough, seed, span)) };
          }
          const { w, h } = job.tile;
          const pad = passageTileGutter * 2;
          const image = game.bake(job.key, w + pad, h + pad, () =>
            paintPassageTile(game.ctx, idlePassage.rocks, job.tile, job.passage.wallEnd,
              (shape, seed, area) => game.paintRock(shape, seed, 0.4, area)), 1);
          finishArt(job.key, image);
          return;
        }
        if (!fixedStone) {
          fixedStone = buildStone(stonePolygons(fixedBleed, fixedHalf), fixedBleed);
          installKelpSolids(fixedStone.solids);
          workingArt = null;
          requestArt([job], true);
          return;
        }
        let stone = fixedStone;
        if (job.index === 8) {
          if (exitStone?.key !== job.key) {
            exitStone = { key: job.key, stone: buildStone(stonePolygons(job.bleed, job.half), job.bleed) };
          }
          stone = exitStone.stone;
        }
        const tile = job.lamp ? null : tileBounds(job.index, job.bleed);
        const image = tile ? game.bake(`shark-cave-stone:${job.key}`, tile.w + stonePad * 2,
          tile.h + stonePad * 2, () => paintTile(game.ctx, stone, tile,
            (shape, area) => game.paintRock(shape, 41, 0.4, area)), 1)
          : game.bake(`shark-cave-light:${job.key}`, job.lamp.radius * 2, job.lamp.radius * 2,
            () => paintLamp(game.ctx, stone, job.lamp), 0.5);
        finishArt(job.key, image);
      };
      idleHandle = window.requestIdleCallback ? requestIdleCallback(paint, { timeout: 180 }) : setTimeout(paint, 24);
    }

    function requestArt(jobs, priority = false) {
      if (artWorker === undefined) artWorker = startArtWorker();
      const next = [];
      for (const job of jobs) {
        if (job.passage && job.passage.key !== passageArtKey) {
          passageArtKey = job.passage.key;
          for (const [key, image] of caveArt) {
            if (!key.startsWith('passage:')) continue;
            image.close?.();
            caveArt.delete(key);
            artReadyAt.delete(key);
          }
          for (const key of pendingArt.keys()) if (key.startsWith('passage:')) pendingArt.delete(key);
        }
        if (job.index === 8 && job.key !== exitArtKey) {
          caveArt.get(exitArtKey)?.close?.();
          caveArt.delete(exitArtKey);
          artReadyAt.delete(exitArtKey);
          pendingArt.delete(exitArtKey);
          exitArtKey = job.key;
        }
        if (job.key === workingArt?.key || caveArt.has(job.key) || (!priority && pendingArt.has(job.key))) continue;
        pendingArt.delete(job.key);
        next.push(job);
      }
      if (priority && next.length) {
        const current = [...pendingArt.values()];
        pendingArt.clear();
        for (const job of next.concat(current)) pendingArt.set(job.key, job);
      } else {
        for (const job of next) pendingArt.set(job.key, job);
      }
      runArtQueue();
    }

    function warmCaveArt() {
      const fixtures = lampFixtures();
      const jobs = [-1, ...roomPlans.keys()].flatMap(index => [
        tileRequest(index),
        ...fixtures.filter(lamp => roomAt(lamp) === index).map(lampRequest)
      ]);
      if (artWorker !== null && !navEdges.has(28)) {
        const firstInnerRoom = jobs.findIndex(job => job.index === 2);
        jobs.splice(firstInnerRoom, 0, { key: 'nav', nav: true });
      }
      requestArt(jobs);
    }

    function lamps(ctx, run) {
      const bounds = { left: run.camera - 2, top: run.cameraY - 2,
        right: run.camera + width + 2, bottom: run.cameraY + height + 2 };
      for (const lamp of run.lamps) {
        if (!lamp.hp || !inView(run, lamp.x, lamp.y, lamp.radius)) continue;
        const job = lampRequest(lamp);
        const image = caveArt.get(job.key);
        const { x, y, radius } = lamp;
        const opacity = artOpacity(job.key);
        if (opacity < 1) {
          if (!image) requestArt([job]);
          ctx.save();
          ctx.globalAlpha *= 1 - opacity;
          const glow = ctx.createRadialGradient(x, y, 5, x, y, 85);
          glow.addColorStop(0, '#e8bb7c64');
          glow.addColorStop(1, '#e8bb7c00');
          oval(ctx, x, y, 85, 85, glow);
          ctx.restore();
        }
        if (image) {
          ctx.save();
          ctx.globalAlpha *= opacity;
          stampVisible(ctx, image, x - radius, y - radius, radius * 2, radius * 2, bounds, 0, 0.5);
          ctx.restore();
        }
      }
    }

    function kelpRoot(x, floor, solids) {
      if (!containsSolid(solids, x, floor)) return null;
      let root = floor;
      while (root > floor - 125 && containsSolid(solids, x, root - 3)) root -= 3;
      return root + 3;
    }

    function plantedKelp() {
      const solids = rootSolids ?? fallbackStone({}).solids;
      return kelpBeds.flatMap(([start, end, base]) => {
        const floor = base + 27.5;
        return [false, true].flatMap(foreground => {
          const offset = foreground ? 9 : 0;
          const plants = [];
          for (let i = 0; start + i * 17 + offset <= end; i++) {
            const x = start + i * 17 + offset + rand(-5, 5);
            const root = kelpRoot(x, floor, solids);
            if (root === null) continue;
            const top = root - rand(89, 186);
            const leaves = Array.from({ length: Math.floor(rand(3, 7)) }, () => ({
              at: rand(0.15, 0.9), side: rand(0, 1) < 0.5 ? -1 : 1, length: rand(12, 31), width: rand(4, 10)
            }));
            plants.push({ x, top, base: root, floor, foreground, leaves, bend: 0, lean: rand(-15, 15),
              phase: rand(0, Math.PI * 2), sway: rand(5, 12), rate: rand(0.65, 1.3), thickness: rand(2, 5) });
          }
          return plants;
        });
      });
    }

    function updateKelp(run, dt) {
      const live = [run.fish, ...run.enemies.filter(foe => foe.hp)];
      const swimmers = live.filter(swimmer => inView(run, swimmer.x, swimmer.y, 215));
      for (const plant of run.kelp) {
        if (!inView(run, plant.x, plant.base, 210)) continue;
        let push = 0;
        for (const swimmer of swimmers) {
          const reach = swimmer.kind === 'shark' ? 105 : 58;
          const dx = plant.x - swimmer.x;
          if (Math.abs(dx) < reach && swimmer.y > plant.top - 15 && swimmer.y < plant.base + 23) {
            const vx = (swimmer.x - (swimmer.kelpX ?? swimmer.x)) / dt;
            const vy = (swimmer.y - (swimmer.kelpY ?? swimmer.y)) / dt;
            const speed = vx + Math.sign(dx) * Math.abs(vy) * 0.55;
            push += clamp(speed / 8, -36, 36) * (1 - Math.abs(dx) / reach);
          }
        }
        plant.bend = lerp(plant.bend, clamp(push, -39, 39), 1 - Math.exp(-(push ? 8 : 3.5) * dt));
      }
      for (const swimmer of live) {
        swimmer.kelpX = swimmer.x;
        swimmer.kelpY = swimmer.y;
      }
    }

    function kelp(ctx, run, foreground) {
      ctx.lineCap = 'round';
      for (const plant of run.kelp) {
        const { x, top, base, foreground: front } = plant;
        if (front !== foreground || !inView(run, x, base, 205)) continue;
        const sway = plant.lean + Math.sin(run.time * plant.rate + plant.phase) * plant.sway + plant.bend;
        const stemX = at => x + sway * at ** 2;
        const stemY = at => lerp(base, top, at);
        ctx.strokeStyle = foreground ? '#214d48' : '#173939';
        ctx.lineWidth = plant.thickness;
        ctx.beginPath();
        ctx.moveTo(x, base);
        ctx.quadraticCurveTo(x, stemY(0.5), stemX(1), top);
        ctx.stroke();
        for (const { at, side, length, width: leafWidth } of plant.leaves) {
          const leafX = stemX(at);
          const leafY = stemY(at);
          const tipX = leafX + side * length + sway * 0.16;
          const tipY = leafY - length * 0.67;
          ctx.fillStyle = foreground ? (side > 0 ? '#276056' : '#214d43') : '#215049';
          ctx.beginPath();
          ctx.moveTo(leafX, leafY);
          ctx.quadraticCurveTo(tipX + side * leafWidth, leafY - 2, tipX, tipY);
          ctx.quadraticCurveTo(leafX + side * leafWidth * 0.55, tipY - 2, leafX, leafY);
          ctx.fill();
        }
      }
    }

    function shell(ctx) {
      const facets = ctx.createLinearGradient(-19, -19, 20, 23);
      facets.addColorStop(0, '#fff0ae');
      facets.addColorStop(0.45, '#deac75');
      facets.addColorStop(1, '#86516a');
      ctx.fillStyle = facets;
      ctx.fill(new Path2D('M 0 -22 Q 10 -18 11 -10 Q 22 -5 20 9 Q 18 23 3 24 Q -15 23 -20 15 Q -25 4 -13 -4 Q -9 -15 0 -22 Z'));
      ctx.strokeStyle = '#935f68';
      ctx.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        ctx.lineWidth = i === 0 ? 2.5 : 1.4;
        ctx.beginPath();
        ctx.moveTo(0, -17);
        ctx.quadraticCurveTo(-15 + i * 7, -4, -17 + i * 8.5, 15 + Math.sin(i * 0.78) * 5);
        ctx.stroke();
      }
      oval(ctx, 2, 10, 7.5, 5.2, '#fff3bd');
      oval(ctx, 0, 7, 3.5, 2.8, '#fff9df');
    }

    let shards;
    function lampPieces() {
      return shards ??= Array.from({ length: 6 }, (_, i) => game.capture(54, 54, () => {
        const ctx = game.ctx;
        ctx.translate(27, 27);
        const angle = i * Math.PI / 3;
        ctx.beginPath();
        path(ctx, [[0, 0], [Math.cos(angle) * 45, Math.sin(angle) * 45],
          [Math.cos(angle + Math.PI / 3) * 45, Math.sin(angle + Math.PI / 3) * 45]]);
        ctx.clip();
        shell(ctx);
      }));
    }

    function ropeFittings(ctx, lamp, tieX, tieY) {
      ctx.save();
      const ropeX = lamp.ropeX ?? lamp.mountX;
      ctx.translate(lamp.mountX, lamp.mountY);
      ctx.rotate(ropeX === lamp.mountX ? 0 : Math.sign(ropeX - lamp.mountX) * Math.PI / 2);
      const plate = new Path2D('M -8 -9 L 8 -9 L 10 -4 L 7 6 L 0 11 L -7 6 L -10 -4 Z');
      ctx.fillStyle = '#332630';
      ctx.fill(plate);
      ctx.strokeStyle = '#a67a53';
      ctx.lineWidth = 1.8;
      ctx.stroke(plate);
      for (const x of [-5, 5]) oval(ctx, x, -5, 1.5, 1.5, '#ccaa70');
      ctx.strokeStyle = '#dfba7f';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 3, 3.6, 4.6, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      if (ropeX !== lamp.mountX) {
        ctx.strokeStyle = '#9f7658';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(lamp.mountX, lamp.mountY + 7);
        ctx.quadraticCurveTo(ropeX, lamp.mountY + 9, ropeX, lamp.mountY);
        ctx.stroke();
        oval(ctx, ropeX, lamp.mountY + 1, 3.7, 4.5, '#b89061');
      }
      ctx.save();
      ctx.translate(tieX, tieY);
      ctx.fillStyle = '#4a332e';
      ctx.beginPath(); ctx.roundRect(-4.5, -4, 9, 7, 2.5); ctx.fill();
      ctx.strokeStyle = '#d5ae72';
      ctx.lineWidth = 1.25;
      for (const offset of [-2.5, 0, 2.5]) {
        ctx.beginPath(); ctx.moveTo(-4, offset); ctx.lineTo(4, offset + 1); ctx.stroke();
      }
      ctx.restore();
    }

    function lampTilt(lamp, time) {
      return Math.sin(time * 1.35 + lamp.x * 0.13) * 0.11 + Math.sin(time * 0.72 + lamp.y) * 0.045;
    }

    function props(ctx, run) {
      for (const lamp of run.lamps) {
        if (!inView(run, lamp.x, lamp.y, 275)) continue;
        const tilt = lamp.hp ? lampTilt(lamp, run.time) : lamp.breakTilt ?? 0;
        const x = lamp.x + 35 * Math.sin(tilt);
        const y = lamp.y - 10 * (1 - Math.cos(tilt));
        const tieX = x + 21 * Math.sin(tilt);
        const tieY = y - 21 * Math.cos(tilt);
        const ropeX = lamp.ropeX ?? lamp.mountX;
        const drop = Math.max(0, tieY - lamp.mountY);
        const sway = 8 * Math.sin(run.time * 1.15 + lamp.y * 0.03);
        ctx.save();
        ctx.strokeStyle = '#29232c';
        ctx.lineWidth = 4;
        const hook = new Path2D();
        hook.moveTo(ropeX, lamp.mountY);
        hook.bezierCurveTo(ropeX + sway, lamp.mountY + drop * 0.38,
          tieX - 9 * Math.sin(tilt), tieY - drop * 0.28, tieX, tieY);
        ctx.stroke(hook);
        ctx.strokeStyle = '#a78054';
        ctx.lineWidth = 2.2;
        ctx.stroke(hook);
        ctx.strokeStyle = '#d3ae79';
        ctx.lineWidth = 0.9;
        ctx.setLineDash([1.5, 3]);
        ctx.stroke(hook);
        ctx.setLineDash([]);
        ropeFittings(ctx, lamp, tieX, tieY);
        if (lamp.hp) {
          ctx.translate(x, y);
          ctx.rotate(tilt);
          shell(ctx);
        } else {
          const age = run.time - lamp.brokenAt;
          if (age < 0.85) {
            ctx.globalAlpha = 1 - age / 0.85;
            for (const { image, vx, vy, spin } of lamp.shards) {
              ctx.save();
              ctx.translate(x + vx * age, y + vy * age + 32 * age ** 2);
              ctx.rotate(lamp.breakTilt + spin * age);
              ctx.drawImage(image, -27, -27, 54, 54);
              ctx.restore();
            }
          }
        }
        ctx.restore();
      }
    }

    function gate(ctx, run) {
      if (!inView(run, door.x, door.y, 90)) return;
      const open = run.revisit || ['exit-open', 'exit-tunnel'].includes(run.phase) ? 1 : run.phase === 'unlock'
        ? smooth(clamp(run.elapsed / door.unlockTime, 0, 1)) : 0;
      if (open === 1) return;
      ctx.save();
      ctx.beginPath();
      ctx.rect(door.x - 30, door.top - 7, 60, door.bottom - door.top + 14);
      ctx.clip();
      ctx.translate(door.x, door.bottom - open * 150);
      // A chain lifts the counterweighted grille into a recess in the rock.
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ad9675';
      for (let y = -174; y < -126; y += 9) {
        ctx.beginPath(); ctx.ellipse(0, y, 3, 5, 0, 0, Math.PI * 2); ctx.stroke();
      }
      for (const x of [-15, 0, 15]) {
        const bar = new Path2D(`M ${x - 4} -128 h 8 v 111 l -4 12 -4 -12 Z`);
        ctx.fillStyle = '#535059';
        ctx.fill(bar);
        ctx.strokeStyle = '#22202b';
        ctx.lineWidth = 2;
        ctx.stroke(bar);
        ctx.fillStyle = '#83717a';
        ctx.fillRect(x - 3, -126, 2, 106);
      }
      for (const y of [-122, -75, -31]) {
        ctx.fillStyle = '#795f4a';
        ctx.beginPath(); ctx.roundRect(-24, y, 48, 11, 3); ctx.fill();
        for (const x of [-16, 16]) oval(ctx, x, y + 5, 2.2, 2.2, '#c0a480');
      }
      oval(ctx, 0, -68, 12, 13, '#ad8b59');
      oval(ctx, 0, -70, 3, 4, '#25232b');
      ctx.fillStyle = '#25232b';
      ctx.fillRect(-2, -71, 4, 9);
      ctx.restore();
    }

    function paintFish(ctx, fish, len = fishLength) {
      ctx.save();
      const facing = fish.facing;
      const angle = facing > 0 ? fish.angle : fish.angle - Math.PI;
      ctx.translate(fish.x, fish.y);
      const aspect = (game.view.w / width) / (game.view.h / height);
      ctx.scale(1, aspect);
      const screenAngle = Math.atan2(Math.sin(angle) / aspect, Math.cos(angle));
      game.paintFish(0, 0, screenAngle, facing, len, 'tricorn', 0, fish.dash ? 1.5 : fish.effort ?? 0.9,
        fish.hidden);
      ctx.restore();
    }

    function creature(ctx, foe, time, scale, stretch = 1) {
      const attack = foe.attack;
      const sword = foe.kind === 'swordfish';
      const elapsed = time - attack?.at;
      const sad = sword && attack?.kind === 'recoil';
      const coil = attack?.kind === 'windup' ? attack.coil ?? 0
        : attack?.kind === 'lunge-approach' ? 1
        : attack?.kind === 'charge' ? 1 - smooth(clamp(elapsed / 0.2, 0, 1)) : 0;
      const stroke = attack?.kind === 'charge' ? Math.sin(Math.PI * clamp(elapsed / 0.25, 0, 1)) : 0;
      const bank = foe.bank ?? Math.sign(Math.cos(foe.angle));
      ctx.save();
      ctx.rotate(foe.angle + (sad ? Math.sin(elapsed * 29) * 0.21 * (1 - elapsed / 0.75) : 0));
      // The shared shark drawing faces right and the swordfish drawing faces left.
      ctx.scale(sword ? -1 : 1, bank);
      ctx.rotate((sword ? -1 : 1) * coil * 0.10);
      const biting = !sword && ['charge', 'grab'].includes(attack?.kind);
      const tailBend = -coil * (sword ? 1.75 : 1.5) + stroke * 1.1;
      game.paintApocCreature(foe.kind, 0, 0, scale, time * (biting ? 2.4 : 1),
        foe.dead ? 0.11 : biting ? 0.57 + Math.sin(time * 32) * 0.4 : undefined, tailBend, stretch, sad, foe.dead);
      ctx.restore();
    }

    function health(ctx, x, y, w, h, value) {
      ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2);
      ctx.fillStyle = '#201920'; ctx.fill();
      if (value <= 0) return;
      ctx.beginPath(); ctx.roundRect(x + 2, y + 2, (w - 4) * value, h - 4, (h - 4) / 2);
      ctx.fillStyle = `hsl(${120 * value} 66% 52%)`; ctx.fill();
    }

    function captureCut(foe, time) {
      const spin = foe.attack?.kind === 'tail' ? time - foe.attack.at : null;
      const jelly = foe.kind === 'jelly';
      const angle = jelly ? 0 : foe.angle + (spin === null ? 0 : spinAngle(spin));
      const seam = jelly ? 0 : Math.round(rand(-12, 12));
      const w = 176, h = 104;
      const bank = foe.bank ?? Math.sign(Math.cos(foe.angle));
      const pose = { ...foe, angle: 0, bank, dead: true };
      const scale = foe.kind === 'shark' ? sharkScale : swordScale;
      const halves = [-1, 1].map(side => game.capture(w * 2, h * 2, () => {
        const ctx = game.ctx;
        ctx.translate(w, h);
        ctx.beginPath();
        ctx.rect(side < 0 ? -w : seam, -h, side < 0 ? w + seam : w - seam, 2 * h);
        ctx.clip();
        if (jelly) game.paintApocCreature('jelly', 0, 0, 1.38, time + foe.homeX * 0.03, undefined, 0, 1, false, true);
        else creature(ctx, pose, time, scale, spin === null ? 1 : 1 + 0.3 * tailExtension(spin));
      }));
      return { at: time, angle, halves, w, h };
    }

    function spinAngle(age) {
      if (age < spinStart) return -0.72 * smooth(clamp(age / spinStart, 0, 1));
      return lerp(-0.72, Math.PI * 2, smooth(clamp((age - spinStart) / (spinEnd - spinStart), 0, 1)));
    }

    const tailExtension = age => smooth(clamp((age - spinStart + 0.08) / 0.18, 0, 1))
      * (1 - smooth(clamp((age - spinEnd) / (spinRecovery - spinEnd), 0, 1)));

    function tailTrace(ctx, foe, age) {
      const end = Math.min(age, spinEnd);
      if (end <= spinStart) return;
      ctx.save();
      ctx.lineCap = 'round';
      const fade = clamp((spinRecovery - age) / (spinRecovery - spinEnd), 0, 1);
      for (let i = 0; i < 18; i++) {
        const t = end - i * 0.014;
        if (t <= spinStart) break;
        const start = spinAngle(Math.max(spinStart, t - 0.014));
        const finish = spinAngle(t);
        ctx.strokeStyle = `rgba(160,220,224,${0.48 * (1 - i / 18) ** 1.5 * fade})`;
        ctx.lineWidth = lerp(13, 2, i / 18);
        ctx.beginPath();
        const reach = bodyLength(foe) * 0.5 + 15 * tailExtension(t);
        ctx.arc(0, 0, reach, foe.angle + start + Math.PI, foe.angle + finish + Math.PI);
        ctx.stroke();
      }
      ctx.restore();
    }

    function makeRoomForCorpse(run) {
      const fish = run.fish;
      const shark = run.shark;
      if (distance(fish, shark) >= 112) return;
      // Give the player a clear view of the body and room to line up the dash.
      const away = heading(shark, fish);
      for (const offset of [0, Math.PI, Math.PI / 2, -Math.PI / 2]) {
        const angle = away + offset;
        const spot = { x: shark.x + Math.cos(angle) * 124, y: shark.y + Math.sin(angle) * 124 };
        if (spot.x + fishLength * 0.46 > door.x || !clearPath(shark, spot, 17)) continue;
        fish.x = spot.x;
        fish.y = spot.y;
        fish.angle = heading(fish, shark);
        if (Math.abs(Math.cos(fish.angle)) > 0.1) fish.facing = Math.sign(Math.cos(fish.angle));
        return;
      }
    }

    function floatingShark(run) {
      const foe = run.shark;
      const bob = Math.sin((run.time - foe.floatAt) * 1.8);
      return { ...foe, dead: true, y: foe.y + bob * 3.8, bank: -foe.corpseFacing,
        angle: (foe.corpseFacing < 0 ? Math.PI : 0) + bob * 0.024 };
    }

    const pennant = new Path2D('M -16 -12 Q 0 -17 16 -12 L 13 5 L 0 13 L -13 5 Z');

    function alarmMark(ctx, foe, y) {
      if (!foe.awareness) return;
      const alarmed = foe.awareness === 'alarmed';
      ctx.save();
      ctx.translate(foe.x, y);
      ctx.fillStyle = alarmed ? '#792d31' : '#51402d';
      ctx.fill(pennant);
      ctx.strokeStyle = alarmed ? '#f59677' : '#c89254';
      ctx.lineWidth = 1.6;
      ctx.stroke(pennant);
      oval(ctx, -12, -9, 1.3, 1.3, '#ecc485');
      oval(ctx, 12, -9, 1.3, 1.3, '#ecc485');
      const ink = alarmed ? '#ffccaf' : '#ffe1a4';
      label(ctx, alarmed ? '!' : '?', 0, -2, 17, ink);
      ctx.restore();
    }

    function enemyDraw(ctx, run, foe) {
      if (!inView(run, foe.x, foe.y, 200)) return;
      if (foe.kind === 'jelly' && !foe.cut) {
        if (foe.fall) {
          const age = run.time - foe.fall.at;
          if (age >= 2.8) return;
          const turn = smooth(clamp(age / 0.62, 0, 1));
          ctx.save();
          ctx.globalAlpha *= 1 - smooth(clamp((age - 0.35) / 2.45, 0, 1));
          ctx.translate(foe.x + Math.sin(age * 2) * 5, foe.y - 18 * age);
          ctx.rotate(Math.PI * turn);
          game.paintApocCreature('jelly', 0, 0, lerp(1.38, 1.24, turn),
            foe.fall.at + foe.homeX * 0.03, undefined, 0, 1, false, true);
          ctx.restore();
          return;
        }
        if (!foe.hp) return;
        ctx.save();
        if (foe.hurt > run.time) ctx.filter = 'brightness(1.45)';
        game.paintApocCreature('jelly', foe.x, foe.y, 1.38, run.time + foe.homeX * 0.03);
        ctx.restore();
        alarmMark(ctx, foe, foe.y - 48);
        if (foe.hp < foe.maxHp || foe.awareness) health(ctx, foe.x - 23, foe.y - 34, 46, 7, foe.hp / foe.maxHp);
        return;
      }
      const shark = foe.kind === 'shark';
      const scale = shark ? sharkScale : swordScale;
      const cut = foe.cut;
      if (cut) {
        const age = run.time - cut.at;
        if (age > 1.55) return;
        for (let i = 0; i < 2; i++) {
          const side = i * 2 - 1;
          const spread = side * age * 66;
          ctx.save();
          ctx.globalAlpha = 1 - age / 1.55;
          ctx.translate(foe.x + Math.cos(cut.angle) * spread, (cut.y ?? foe.y) + age * 39 + Math.sin(cut.angle) * spread);
          ctx.rotate(cut.angle + side * age * 0.63);
          ctx.drawImage(cut.halves[i], -cut.w, -cut.h, cut.w * 2, cut.h * 2);
          ctx.restore();
        }
        return;
      }
      if (foe.fall) {
        const age = run.time - foe.fall.at;
        if (age >= 2.8) return;
        const turn = smooth(clamp(age / 0.48, 0, 1));
        ctx.save();
        ctx.globalAlpha = 1 - smooth(clamp((age - 0.35) / 2.45, 0, 1));
        ctx.translate(foe.x, foe.y - 19 * age);
        creature(ctx, { ...foe, dead: true, angle: foe.fall.angle + Math.sin(turn * Math.PI) * .28,
          bank: foe.fall.bank * Math.cos(turn * Math.PI) }, run.time, scale);
        ctx.restore();
        return;
      }
      if (!foe.hp && run.phase !== 'warp') {
        if (foe === run.shark && run.awaitingKey) {
          const corpse = floatingShark(run);
          ctx.save();
          ctx.translate(corpse.x, corpse.y);
          creature(ctx, corpse, run.time, sharkScale);
          ctx.restore();
        }
        return;
      }
      ctx.save();
      ctx.translate(foe.x, foe.y);
      if (!shark && foe.attack?.kind === 'charge') {
        const age = run.time - foe.attack.at;
        ctx.save();
        ctx.rotate(foe.angle);
        for (let i = 0; i < 3; i++) {
          const y = (i - 1) * 15;
          const from = -58 - i * 12;
          ctx.strokeStyle = `rgba(172,225,223,${0.32 * smooth(clamp(age / 0.1, 0, 1))})`;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(from, y);
          ctx.quadraticCurveTo(from - 22, y * 1.15, from - 54, y * 1.85);
          ctx.stroke();
        }
        ctx.restore();
      }
      if (foe.hurt > run.time) ctx.filter = 'brightness(1.55)';
      const spin = foe.attack?.kind === 'tail' ? run.time - foe.attack.at : null;
      if (spin !== null) {
        tailTrace(ctx, foe, spin);
        ctx.rotate(spinAngle(spin));
      }
      const stretch = spin !== null ? 1 + 0.3 * tailExtension(spin) : 1;
      creature(ctx, foe, run.time, scale, stretch);
      ctx.restore();
      alarmMark(ctx, foe, shark ? foe.y - 80 : foe.y - 47);
      if (foe.hp && (foe.hp < foe.maxHp || foe.awareness)) {
        health(ctx, foe.x - (shark ? 38 : 24), foe.y - (shark ? 66 : 30), shark ? 76 : 48, 7, foe.hp / foe.maxHp);
      }
    }

    function cones(ctx, run) {
      if (!game.testBuild || run.phase !== 'play') return;
      for (const foe of run.enemies) {
        if (!foe.hp || !inView(run, foe.x, foe.y, 180)) continue;
        const revision = run.lightRevision ?? 0;
        const invalid = !foe.cone || foe.coneAwareness !== foe.awareness || foe.coneLights !== revision;
        if (invalid || run.time >= foe.coneAt) {
          const reach = visionRange(run, foe);
          const half = foe.kind === 'jelly' ? Math.PI : visionHalfAngle(foe);
          foe.cone = sightShape(foe, reach, half === Math.PI ? -half : foe.angle - half, half * 2);
          const offset = foe.coneOffset ?? 0;
          foe.coneAt = (Math.floor((run.time - offset) / 0.12) + 1) * 0.12 + offset;
          foe.coneAwareness = foe.awareness;
          foe.coneLights = revision;
        }
        ctx.fillStyle = foe.awareness === 'alarmed' ? '#ed795638' :
          foe.awareness === 'suspicious' ? '#dbb76832' : '#7ac9b025';
        ctx.fill(foe.cone);
      }
    }

    function keyIcon(ctx, x, y) {
      ctx.strokeStyle = '#ffdf79';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(x - 10, y, 6, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x + 12, y);
      ctx.lineTo(x + 12, y + 5); ctx.moveTo(x + 6, y); ctx.lineTo(x + 6, y + 4); ctx.stroke();
    }

    const upperMouth = upperHatchY - 24;
    const mouthHalf = hatchWidth / 2;
    const joinDepth = 92;
    const tileTop = upperMouth - 24;
    const passageLeft = shaftX - width;
    const passageRight = entranceX + width;
    const passageTileSize = 640;
    const passageTileGutter = 2;
    let passageLayout;
    function entranceLayout() {
      const shaftWidth = shaftHalfWidth();
      const half = tunnelHalfHeight(), amp = game.rockAmplitude();
      const key = `${shaftWidth}:${half}:${amp}`;
      if (passageLayout?.key === key) return passageLayout;
      const passageCeiling = bendY - half;
      const passageFloor = bendY + half;
      const passageRock = [
        [[passageLeft, wallEnd + joinDepth], [passageLeft, upperMouth], [shaftX - mouthHalf - 48, upperMouth],
          [shaftX - mouthHalf, upperHatchY + 8], [shaftX - mouthHalf, upperHatchY + 80],
          [shaftX - shaftWidth, upperHatchY + 150], [shaftX - shaftWidth, passageFloor],
          [entranceX - shaftWidth, passageFloor], [entranceX - shaftWidth, wallEnd - 150],
          [entranceX - mouthHalf, wallEnd - 80], [entranceX - mouthHalf, wallEnd + joinDepth]],
        [[passageRight, wallEnd + joinDepth], [entranceX + mouthHalf, wallEnd + joinDepth], [entranceX + mouthHalf, wallEnd - 80],
          [entranceX + shaftWidth, wallEnd - 150], [entranceX + shaftWidth, passageCeiling],
          [shaftX + shaftWidth, passageCeiling], [shaftX + shaftWidth, upperHatchY + 150],
          [shaftX + mouthHalf, upperHatchY + 80], [shaftX + mouthHalf, upperHatchY + 8],
          [shaftX + mouthHalf + 48, upperMouth], [passageRight, upperMouth]]
      ];
      const passage = { key, polygons: passageRock, amp, span: [passageLeft, passageRight], wallEnd };
      passageLayout = { passage, key, outline: solidOutline(passageRock), tiles: [] };
      for (let x = passageLeft; x < passageRight; x += passageTileSize) {
        for (let y = tileTop; y < wallEnd + joinDepth; y += passageTileSize) {
          passageLayout.tiles.push({ x, y, w: Math.min(passageTileSize, passageRight - x),
            h: Math.min(passageTileSize, wallEnd + joinDepth - y) });
        }
      }
      const distanceToHatch = ({ x, y, w, h }) => Math.hypot(x + w / 2 - entranceX, y + h / 2 - wallEnd);
      passageLayout.tiles.sort((a, b) => distanceToHatch(a) - distanceToHatch(b));
      return passageLayout;
    }

    function makePassageRocks(passage, shape) {
      return passage.polygons.map((points, i) => {
        const seed = i ? 12 : 9;
        const join = i ? 1 : points.length - 1;
        const rough = points.map((_, n) => n > 0 && n < points.length - 1 && n !== join);
        return { rock: shape(points, rough, passage.amp, seed, passage.span), seed };
      });
    }

    function paintPassageTile(ctx, rocks, tile, end, painter) {
      const { x, y, w, h } = tile;
      const pad = passageTileGutter;
      const area = { x: x - pad, y: y - pad, w: w + pad * 2, h: h + pad * 2 };
      ctx.translate(-area.x, -area.y);
      for (const { rock, seed } of rocks) painter(rock, seed, area, ctx);
      if (area.y + area.h <= end) return;
      const bottom = rocks[0].rock.pts[0][1];
      const fade = ctx.createLinearGradient(0, end, 0, bottom);
      fade.addColorStop(0, 'transparent');
      fade.addColorStop(1, '#000');
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = fade;
      ctx.fillRect(area.x, end, area.w, bottom - end);
    }

    const passageJob = (layout, tile) =>
      ({ key: `passage:${layout.key}:${tile.x}:${tile.y}`, passage: layout.passage, tile });

    function paintEntrance(ctx, dx, dy, left, w, top, h) {
      const layout = entranceLayout();
      const bounds = { left, top, right: left + w, bottom: top + h };
      for (const tile of layout.tiles) {
        const x = tile.x + dx, y = tile.y + dy;
        if (x >= bounds.right || x + tile.w <= left || y >= bounds.bottom || y + tile.h <= top) continue;
        const job = passageJob(layout, tile);
        const image = caveArt.get(job.key);
        if (image) {
          stampVisible(ctx, image, x, y, tile.w, tile.h, bounds, passageTileGutter);
        } else {
          requestArt([job], true);
          ctx.save();
          ctx.beginPath();
          ctx.rect(x, y, tile.w, tile.h);
          ctx.clip();
          ctx.translate(dx, dy);
          const fade = ctx.createLinearGradient(0, wallEnd, 0, wallEnd + joinDepth);
          fade.addColorStop(0, '#160c13');
          fade.addColorStop(1, '#160c1300');
          ctx.fillStyle = fade;
          ctx.fill(layout.outline);
          ctx.restore();
        }
      }
    }

    function warmEntrance(priority = false) {
      const layout = entranceLayout();
      requestArt(layout.tiles.map(tile => passageJob(layout, tile)), priority);
    }

    const seaStops = [[0, '#071522'], [0.57, '#142e43'], [0.74, '#1d4054'], [1, '#0a1c2a']];
    const seaTop = fishStart - 250;

    function seaColor(y, alpha, bottom = height) {
      const t = clamp((y - seaTop) / (bottom - seaTop), 0, 1);
      const end = seaStops.findIndex(([at], i) => i > 0 && at >= t);
      const [a, left] = seaStops[end - 1], [b, right] = seaStops[end];
      return Aquarium.css(Aquarium.mix(left, right, (t - a) / (b - a)), alpha);
    }

    function passageWater(ctx, offset = 0) {
      const water = ctx.createLinearGradient(0, upperMouth + offset, 0, wallEnd + offset);
      water.addColorStop(0, '#122a40');
      water.addColorStop(0.45, seaColor(bendY));
      water.addColorStop(1, seaColor(wallEnd));
      return water;
    }

    function paintUpperSea(ctx, run, xOffset = 0, yOffset = 0) {
      const { sea, ox, oy } = seaOffsets();
      const zoomX = entranceX * (1 - run.zoom);
      ctx.save();
      ctx.scale(run.zoom, run.zoom);
      const scripted = run.phase === 'dive-lead' || run.phase === 'intro';
      sea.paint(ctx, { camera: { x: run.camera + xOffset + ox - zoomX / run.zoom,
        y: run.cameraY + yOffset + oy }, time: run.time, waveOffset: run.waveOffset, splash: run.seaSplash },
      { floor: false, walls: !scripted, lights: run.phase === 'hatch', particles: run.phase === 'dive-lead' ? clamp(run.elapsed / 0.8, 0, 1) : 1,
        w: width / run.zoom, h: height / run.zoom });
      ctx.restore();
    }

    function world(ctx, run, paintPlayer = true, bounds) {
      const entrance = openingPhases.includes(run.phase);
      if (entrance) paintUpperSea(ctx, run);
      ctx.save();
      const zoomX = entranceX * (1 - run.zoom);
      ctx.translate(zoomX, 0);
      ctx.scale(run.zoom, run.zoom);
      ctx.translate(-run.camera, -run.cameraY);
      if (!entrance) {
        const sea = ctx.createLinearGradient(0, seaTop, 0, mapHeight);
        for (const [position, color] of seaStops) sea.addColorStop(position, color);
        ctx.fillStyle = sea;
        if (bounds) {
          const left = Math.max(0, bounds.left), top = Math.max(wallEnd, bounds.top);
          ctx.fillRect(left, top, Math.min(mapWidth, bounds.right) - left, Math.min(mapHeight, bounds.bottom) - top);
        } else {
          ctx.fillRect(run.camera - zoomX / run.zoom,
            run.cameraY - 1, width / run.zoom, height / run.zoom + 2);
        }
        for (let i = 0; i < 410; i++) {
          const x = (i * 173 + run.time * (2 + i % 4)) % mapWidth;
          const y = (i * 97 % (mapHeight + 190)) - 190 + Math.sin(i + run.time) * 7;
          if (!inView(run, x, y, 3)) continue;
          oval(ctx, x, y, 1.2, 1.2, '#aad7de39');
        }
      }
      if (entrance) {
        const offsetX = entranceX - shaftX, offsetY = hatchY - upperHatchY;
        ctx.fillStyle = passageWater(ctx, offsetY);
        ctx.fillRect(passageLeft + offsetX, hatchY - 24, passageRight - passageLeft, wallEnd - upperMouth);
        if (run.phase === 'hatch' && run.hatchHits === 3) game.mouthLight(entranceX, hatchY + 8, 175);
        paintEntrance(ctx, offsetX, offsetY, run.camera - zoomX / run.zoom, width / run.zoom, run.cameraY, height / run.zoom);
        if (run.phase === 'dive-lead' || (run.phase === 'intro' && run.elapsed < 3.04)) {
          const chaseTime = run.phase === 'dive-lead' ? 0 : run.elapsed;
          const dive = Math.max(0, chaseTime - chaseSeconds);
          ctx.save();
          ctx.translate(entranceX, sharkStart + sharkSwimSpeed * chaseTime + 85 * dive ** 2);
          creature(ctx, { kind: 'shark', angle: Math.PI / 2, bank: 0.55 }, run.time, sharkScale);
          ctx.restore();
        }
        if (run.hatchHits < 3) drawHatch(ctx, run.hatch, run.hatchHits);
        for (const bubble of run.chaseBubbles ?? []) {
          const age = run.time - bubble.at;
          if (age >= 1.4) continue;
          ctx.beginPath();
          ctx.arc(bubble.x, bubble.y - age * 61, bubble.radius + age, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(226,250,255,${0.48 * (1 - age / 1.4)})`;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
        if (paintPlayer) {
          const speed = Math.hypot(run.fish.vx, run.fish.vy);
          paintFish(ctx, { ...run.fish, effort: 0.85 + Math.min(0.65, speed / 650) });
        }
        drawBursts(ctx, run);
        ctx.restore();
        return;
      }
      if (run.phase === 'play' && inView(run, entranceX, 52, 166)) {
        const light = smooth(clamp(run.elapsed / .6, 0, 1));
        game.mouthLight(entranceX, 52, 166, light);
      }
      if (inView(run, mapWidth, door.y, exitGlowReach) &&
          ((run.revisit && run.phase === 'play') || run.phase === 'exit-open')) {
        game.mouthLight(mapWidth, door.y, exitGlowReach);
      }
      ctx.save();
      if (run.chamber === 8) ctx.globalAlpha *= 1 - smooth(clamp((run.fish.x - (door.x - 185)) / 185, 0, 1));
      lamps(ctx, run);
      cones(ctx, run);
      ctx.restore();
      kelp(ctx, run, false);
      paintChambers(ctx, run, bounds);
      gate(ctx, run);
      props(ctx, run);
      paintShots(ctx, run);
      for (const foe of run.enemies) enemyDraw(ctx, run, foe);
      const dashTrail = run.fish.dash?.until > run.time && !(run.fish.dodge?.until > run.time)
        ? run.fish.dash.trail : null;
      if (dashTrail?.length) {
        ctx.save();
        for (let i = 0; i < dashTrail.length; i++) {
          const pose = dashTrail[i];
          if (distance(pose, run.fish) < 7) continue;
          ctx.globalAlpha = lerp(0.06, 0.19, (i + 1) / dashTrail.length);
          paintFish(ctx, pose);
        }
        ctx.restore();
      }
      if (paintPlayer) paintFish(ctx, run.fish);
      kelp(ctx, run, true);
      drawBursts(ctx, run);
      if (run.keyPickup) {
        const { x, y, age } = run.keyPickup;
        const t = clamp(age / keyPickupTime, 0, 1);
        const arrive = smooth(t);
        const px = lerp(x, run.fish.x, arrive);
        const py = lerp(y, run.fish.y - 37, arrive) - 58 * Math.sin(t * Math.PI);
        const glow = ctx.createRadialGradient(px, py, 0, px, py, 44);
        glow.addColorStop(0, `rgba(255,211,106,${0.7 * Math.sin(t * Math.PI)})`);
        glow.addColorStop(1, 'rgba(255,211,106,0)');
        oval(ctx, px, py, 44, 44, glow);
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(1 + 0.55 * Math.sin(t * Math.PI), 1 + 0.55 * Math.sin(t * Math.PI));
        ctx.rotate(Math.PI * 2 * arrive);
        ctx.globalAlpha = clamp(t * 10, 0, 1);
        keyIcon(ctx, 0, 0);
        ctx.restore();
      } else if (run.key && run.phase === 'play') keyIcon(ctx, run.fish.x, run.fish.y - 37);
      if (run.phase === 'play') guardSpeech(ctx, run);
      ctx.restore();
    }

    function guardSpeech(ctx, run) {
      for (const talk of run.talks) {
        if (!talk.visible) continue;
        const [speaker, line] = talk.lines[talk.line];
        const actor = talk.actors[speaker];
        if (!inView(run, actor.x, actor.y, 18) || !canSee(run.fish, actor)) continue;
        ctx.save();
        ctx.font = '600 18px Archivo, sans-serif';
        const rows = [];
        let text = '';
        for (const word of line.split(' ')) {
          const candidate = text ? text + ' ' + word : word;
          if (text && ctx.measureText(candidate).width > 290) {
            rows.push(text);
            text = word;
          } else text = candidate;
        }
        rows.push(text);
        const w = Math.max(54, ...rows.map(row => ctx.measureText(row).width + 30));
        const h = 18 + rows.length * 22;
        const x = clamp(actor.x - w / 2, run.camera + 12, run.camera + width - w - 12);
        const y = clamp(actor.y - h - 52, run.cameraY + 12, run.cameraY + height - h - 24);
        const tail = clamp(actor.x, x + 18, x + w - 18);
        ctx.globalAlpha = smooth(clamp(talk.age / 0.14, 0, 1));
        ctx.fillStyle = '#fff9e9';
        ctx.strokeStyle = '#546d77';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 13);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(tail - 7, y + h - 1);
        ctx.lineTo(clamp(actor.x, tail - 17, tail + 17), y + h + 12);
        ctx.lineTo(tail + 7, y + h - 1);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#26353e';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        rows.forEach((row, i) => ctx.fillText(row, x + w / 2, y + 20 + i * 22));
        ctx.restore();
      }
    }

    function paintShots(ctx, run) {
      for (const shot of run.shots) {
        oval(ctx, shot.x - shot.dx * 11, shot.y - shot.dy * 11, 5, 5, '#69bbc45c');
        oval(ctx, shot.x, shot.y, 9, 9, '#9ad8dba3');
        oval(ctx, shot.x - 2, shot.y - 3, 2.5, 2.5, '#e5fcf4');
      }
    }

    function drawLampRoom(ctx, run, inTransit) {
      const lamp = run.finalLamp;
      lamp.mountY = game.borderTop() * height / game.view.h;
      if (lamp.hp) {
        const glow = ctx.createRadialGradient(lamp.x, lamp.y, 12, lamp.x, lamp.y, lamp.radius);
        glow.addColorStop(0, '#f9d59a80');
        glow.addColorStop(1, '#d5a67e00');
        oval(ctx, lamp.x, lamp.y, lamp.radius, lamp.radius, glow);
      }
      props(ctx, run);
      paintShots(ctx, run);
      drawBursts(ctx, run);
      if (!inTransit) paintFish(ctx, run.fish);
    }

    function drawBursts(ctx, run) {
      for (const effect of run.bursts) {
        const t = run.time - effect.at;
        if (t < 0 || t >= 0.95) continue;
        ctx.save();
        if (effect.blood) {
          const drift = (1 - Math.exp(-2.8 * t)) / 2.8;
          ctx.globalAlpha = 0.28 * (1 - t / 0.95) ** 2;
          oval(ctx, effect.x, effect.y - t * 12, 13 + 57 * t, 8 + 32 * t, '#8c2544');
          ctx.globalAlpha = 0.86 * (1 - t / 0.95);
          for (const drop of effect.particles) {
            const x = effect.x + drop.vx * drift, y = effect.y + drop.vy * drift - 13 * t;
            const stretch = 1 + Math.hypot(drop.vx, drop.vy) / 82 * Math.exp(-7 * t);
            ctx.beginPath();
            ctx.ellipse(x, y, drop.r * stretch, drop.r * 0.75, Math.atan2(drop.vy, drop.vx), 0, Math.PI * 2);
            ctx.fillStyle = drop.shade;
            ctx.fill();
          }
        } else {
          ctx.globalAlpha = (1 - t / 0.95) * 0.8;
          for (const drop of effect.particles) oval(ctx, effect.x + drop.vx * t, effect.y + drop.vy * t,
            drop.r * (1 + t * 0.7), drop.r * (0.6 + t), effect.color);
        }
        ctx.restore();
      }
    }

    function drawHatch(ctx, closed, hits) {
      ctx.save();
      ctx.translate(hatchX, hatchY);
      ctx.rotate(lerp(-Math.PI / 2, 0, closed));
      ctx.fillStyle = '#261d20';
      ctx.beginPath(); ctx.roundRect(-5, -12, hatchWidth + 8, 24, 4); ctx.fill();
      ctx.fillStyle = '#442d24'; ctx.fillRect(-4, -10, hatchWidth + 5, 20);
      for (let y = -9; y < 9; y += 6) {
        ctx.fillStyle = y === -3 ? '#795037' : '#926344';
        ctx.fillRect(0, y, hatchWidth - 2, 5);
        ctx.strokeStyle = '#b1825a'; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(8, y + 2); ctx.bezierCurveTo(35, y, 62, y + 5, 94, y + 1); ctx.stroke();
      }
      for (const x of [6, hatchWidth - 15]) {
        ctx.fillStyle = '#55464a'; ctx.fillRect(x, -11, 8, 22);
        for (const y of [-6, 6]) oval(ctx, x + 4, y, 1.5, 1.5, '#b69b72');
      }
      ctx.strokeStyle = '#2c1c21';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < hits; i++) {
        const x = 41 + i * 18;
        ctx.beginPath();
        ctx.moveTo(x, -10);
        ctx.lineTo(x + 8, -3);
        ctx.lineTo(x - 2, 2);
        ctx.lineTo(x + 9, 10);
        ctx.stroke();
      }
      ctx.restore();
    }

    function visionSpeech(ctx, [speaker, line], openness, w = width, h = height) {
      if (openness <= 0) return;
      const isFish = speaker === 'Fish';
      const x = isFish ? 36 : w - 464;
      ctx.save();
      ctx.font = '600 18px Archivo, sans-serif';
      const rows = [];
      let row = '';
      for (const word of line.split(' ')) {
        const candidate = row ? row + ' ' + word : word;
        if (row && ctx.measureText(candidate).width > 384) {
          rows.push(row);
          row = word;
        } else row = candidate;
      }
      if (row) rows.push(row);
      const boxHeight = Math.max(112, 68 + 26 * rows.length);
      const y = h - 34 - boxHeight;
      ctx.globalAlpha = openness;
      ctx.translate(x + (isFish ? 0 : 428), y + boxHeight);
      ctx.scale(0.92 + 0.08 * openness, 0.78 + 0.22 * openness);
      ctx.translate(isFish ? 0 : -428, -boxHeight);
      ctx.fillStyle = '#fffefa';
      ctx.strokeStyle = isFish ? '#c76542' : '#537f8d';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(0, 0, 428, boxHeight, 18); ctx.fill(); ctx.stroke(); ctx.clip();
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = isFish ? '#9c462b' : '#315967';
      ctx.font = '800 17px Archivo, sans-serif';
      ctx.fillText(speaker.toUpperCase(), 22, 18);
      ctx.fillStyle = '#392d2d';
      ctx.font = '600 18px Archivo, sans-serif';
      rows.forEach((text, index) => ctx.fillText(text, 22, 49 + index * 26, 384));
      ctx.restore();
    }

    function visionGround(ctx, w = width, h = height) {
      const ground = ctx.createLinearGradient(0, 0, 0, h);
      ground.addColorStop(0, '#fff'); ground.addColorStop(1, '#e2e4de');
      ctx.fillStyle = ground; ctx.fillRect(0, 0, w, h);
    }

    function vision(ctx, run) {
      const t = run.elapsed;
      const index = visionLineAt(t);
      const dash = slashProgress(t);
      const x = lerp(slashFromX, slashToX, dash);
      const slashAge = t - slashStart();
      const contact = slashStart() + visionSlashHold + visionSlashTime * 0.626;
      const flipped = t >= contact;
      const turn = smooth(clamp((t - contact) / 0.66, 0, 1));
      visionGround(ctx);
      oval(ctx, x, 417, 100, 12, '#c3c2b74f');
      oval(ctx, 716, 432, 158, 14, '#c3c2b75c');
      ctx.save();
      const bob = Math.sin(t * 1.6) * 3 * (1 - turn);
      ctx.translate(705, 323 + bob + Math.sin(Math.PI * turn) * 9);
      creature(ctx, { kind: 'shark', dead: flipped, angle: Math.PI, bank: lerp(-1, 1, turn) },
        run.time * 0.2, sharkScale);
      ctx.restore();
      if (slashAge >= visionSlashHold && slashAge < 1.25) {
        ctx.save();
        ctx.globalAlpha = 1 - smooth(clamp((slashAge - 0.68) / 0.57, 0, 1));
        const start = lerp(500, 555, dash);
        ctx.beginPath();
        ctx.moveTo(start, 351);
        ctx.quadraticCurveTo((start + x) / 2, 287, x, 319);
        ctx.quadraticCurveTo((start + x) / 2, 309, start, 351);
        ctx.fillStyle = '#fff';
        if (x > start) ctx.fill();
        ctx.restore();
      }
      if (run.visionBlood) drawBursts(ctx, { time: t, bursts: run.visionBlood });
      const facesLeft = slashAge >= 0.85;
      paintFish(ctx, { x, y: 320, facing: facesLeft ? -1 : 1, angle: facesLeft ? Math.PI : 0,
        effort: dash > 0 && dash < 1 ? 1.65 : 0.9 }, fishLength);
      if (run.closingLine && t < slashStart()) {
        const age = run.time - run.closingLine.at;
        visionSpeech(ctx, dialogue[run.closingLine.index], 1 - smooth(clamp(age / 0.18, 0, 1)));
      }
      if (index >= 0 && t < speechEnd()) {
        const age = index === dialogue.length - 1 ? t - finalLineStart() : (t - visionPause) % lineDuration;
        const openness = smooth(clamp(Math.min(age / 0.26, (lineDuration - age) / 0.25), 0, 1));
        visionSpeech(ctx, dialogue[index], openness);
      }
      if (index >= 0 && t < speechEnd()) label(ctx, 'Press space to skip', width / 2, height - 15, 15, '#59493c');
      const fade = Math.max(1 - t / 0.45, smooth(clamp((t - speechEnd()) / visionFade, 0, 1)));
      if (fade > 0) {
        ctx.fillStyle = `rgba(255,255,255,${clamp(fade, 0, 1)})`;
        ctx.fillRect(0, 0, width, height);
      }
    }

    const skeleton = new Path2D('M -12 0 Q -24 -5 -36 0 L -48 0 M -48 0 L -55 -8 Q -56 -4 -53 0 Q -56 4 -55 8 Z M -21 -2 Q -25 -8 -29 -9 M -27 -2 Q -31 -6 -35 -7 M -34 -1 Q -38 -5 -41 -5 M -20 0 Q -24 8 -29 10 M -27 0 Q -30 7 -35 8 M -34 0 Q -37 5 -41 6');

    function healthPanel(ctx, hp, x, y, maxHp) {
      ctx.save();
      ctx.translate(x, y);
      const panel = new Path2D('M -188 0 Q -181 -14 -162 -22 H 162 Q 181 -14 188 0 Q 181 14 162 22 H -162 Q -181 14 -188 0 Z');
      const wood = ctx.createLinearGradient(0, -22, 0, 22);
      wood.addColorStop(0, '#9b6944');
      wood.addColorStop(0.47, '#694232');
      wood.addColorStop(1, '#432930');
      ctx.fillStyle = wood;
      ctx.fill(panel);
      ctx.strokeStyle = '#2b1d24';
      ctx.lineWidth = 5;
      ctx.stroke(panel);
      ctx.strokeStyle = '#d6aa72';
      ctx.lineWidth = 1.5;
      ctx.stroke(panel);
      ctx.strokeStyle = '#a37a52';
      ctx.lineWidth = 1;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(-133, 15 * side);
        ctx.quadraticCurveTo(0, 20 * side, 133, 15 * side);
        ctx.stroke();
      }

      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * 153, 0);
        ctx.scale(side, 1);
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#3f2828';
        ctx.lineWidth = 5;
        ctx.stroke(skeleton);
        ctx.strokeStyle = '#dbb986';
        ctx.lineWidth = 2.5;
        ctx.stroke(skeleton);
        const skull = new Path2D('M -13 7 Q -19 0 -13 -8 C -7 -17 5 -13 13 -7 L 21 -1 L 18 4 L 12 2 L 8 6 L 5 3 L 0 7 L -3 4 Q 2 12 15 9 L 12 13 Q -4 17 -13 7 Z');
        ctx.fillStyle = '#dbb986';
        ctx.fill(skull);
        ctx.strokeStyle = '#573832';
        ctx.lineWidth = 1.4;
        ctx.stroke(skull);
        ctx.fillStyle = '#4b3030';
        ctx.fill(new Path2D('M -7 -7 Q 0 -11 6 -5 Q 5 1 -2 1 Q -8 0 -7 -7 Z'));
        oval(ctx, 13, -2, 1.65, 1.25, '#5c3831');
        ctx.strokeStyle = '#986343';
        ctx.lineWidth = 1.3;
        ctx.lineCap = 'round';
        ctx.stroke(new Path2D('M -12 -4 Q -15 0 -12 5 M -9 3 L -8 6'));
        ctx.restore();
      }

      health(ctx, -95, -11, 190, 22, hp / maxHp);
      label(ctx, `${Math.ceil(hp)} / ${maxHp} HP`, 0, 0, 14, '#fff6e5');
      ctx.restore();
    }

    function hud(ctx, run) {
      const x = width / 2, y = height - 28;
      healthPanel(ctx, run.fish.hp, x, y, run.tuning.player_health);
      if (run.fish.hidden) label(ctx, 'Hidden in kelp', x, y - 34, 15, '#b1d6bd');
      if (run.awaitingKey) label(ctx, 'Slice him open to get the key.', x, y - 57, 17, '#ffe09a');
      else if (run.phase === 'exit-open') label(ctx, 'Swim through the open passage', x, y - 57, 17, '#ffe09a');
      else if (run.key) label(ctx, 'Gold key · Swim to the locked passage', x, y - 57, 17, '#ffe09a');
      const qte = run.shark.attack;
      if (qte?.kind === 'tail' && qte.caught && (!qte.swung || run.time - qte.flashAt < 0.21)) {
        const t = qte.answerTime ?? clamp((run.time - qte.at) / tailImpact, 0, 1);
        const tint = qte.dodged ? '#80ebae' : '#ff676d';
        const answered = qte.answerTime !== undefined;
        const flash = answered ? 1 - clamp((run.time - qte.flashAt) / 0.21, 0, 1) : 0;
        const qx = clamp(run.fish.x - run.camera, 65, width - 65);
        const qy = clamp(run.fish.y - run.cameraY - 83, 64, height - 95);
        if (flash > 0) {
          ctx.globalAlpha = flash * 0.42;
          oval(ctx, qx, qy, 46, 46, tint);
          ctx.globalAlpha = 1;
        }
        oval(ctx, qx, qy, 29, 29, '#161f2bd9');
        ctx.shadowColor = answered ? tint : '#fff'; ctx.shadowBlur = 8;
        ctx.strokeStyle = answered ? tint : '#fff9e4'; ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.arc(qx, qy, 29, 0, Math.PI * 2); ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.globalAlpha = answered ? 1 : clamp(t * 7, 0, 1);
        ctx.strokeStyle = answered ? tint : '#fff';
        ctx.beginPath(); ctx.arc(qx, qy, lerp(82, 22, t), 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1;
        label(ctx, qte.key.toUpperCase(), qx, qy, 25, answered ? tint : '#f3e5cf');
      }
    }

    const openingPhases = ['intro', 'hatch', 'dive-lead'];

    function drawPassage(ctx, run, inTransit) {
      const upperEdge = upperMouth - run.cameraY;
      const blendStart = wallEnd - 64;
      const lowerEdge = blendStart - run.cameraY;
      if (upperEdge > 0) {
        ctx.save();
        ctx.beginPath(); ctx.rect(0, 0, width, upperEdge + 1); ctx.clip();
        paintUpperSea(ctx, run, entranceX - shaftX, hatchY - upperHatchY);
        ctx.restore();
      }
      if (lowerEdge < height) {
        ctx.save();
        ctx.beginPath(); ctx.rect(0, lowerEdge, width, height - lowerEdge); ctx.clip();
        world(ctx, run, false);
        ctx.restore();
      }
      ctx.save();
      ctx.translate(-run.camera, -run.cameraY);
      ctx.fillStyle = passageWater(ctx);
      ctx.fillRect(run.camera, upperMouth, width, blendStart - upperMouth + 1);
      if (lowerEdge < height) {
        const blend = ctx.createLinearGradient(0, blendStart, 0, wallEnd);
        for (const t of [0, .25, .5, .75, 1]) {
          blend.addColorStop(t, seaColor(wallEnd, 1 - smooth(t)));
        }
        ctx.fillStyle = blend;
        ctx.fillRect(run.camera, blendStart, width, wallEnd - blendStart);
      }
      for (let i = 0; i < 180; i++) {
        const x = shaftX - 160 + (i * 173 % (entranceX - shaftX + 320));
        const y = upperMouth + (i * 97 % 1380) + Math.sin(i + run.time) * 7;
        if (y >= upperMouth && y < wallEnd) oval(ctx, x, y, 1.2, 1.2, '#aad7de39');
      }
      paintEntrance(ctx, 0, 0, run.camera, width, run.cameraY, height);
      if (!inTransit) paintFish(ctx, { ...run.fish, effort: 1.75 });
      ctx.restore();
    }

    const keepsExitFrame = room => room.cave?.phase === 'exit-tunnel';

    function exitFrame(run) {
      const bleed = Math.max(exitOverlap(), exitGlowReach);
      run.exitSnapshot ??= ++exitSnapshotId;
      return game.bake(`shark-exit-frame:${run.exitSnapshot}`, width + bleed, height, () => {
        world(game.ctx, { ...run, phase: 'exit-tunnel', camera: exitX, cameraY: exitY,
          elapsed: door.unlockTime, shots: [], bursts: [],
          fish: { ...run.fish, x: exitTrigger, dash: null } }, false,
        { left: exitX, top: exitY, right: mapWidth + bleed, bottom: mapHeight });
      }, 1);
    }

    function stretch(ctx, run, amount) {
      const { x, y } = run.visionShot;
      const pivotX = lerp(x - run.camera, width / 2, amount);
      const pivotY = lerp(y - run.cameraY, height / 2, amount);
      const a = 1 + 0.9 * amount, b = 0.13 * amount, c = -0.22 * amount, d = 1 + 0.55 * amount;
      const determinant = a * d - b * c;
      // The skew can reveal parts of the cave below or beside the normal view.
      const corners = [[0, 0], [width, 0], [0, height], [width, height]].map(([sx, sy]) => [
        x + (d * (sx - pivotX) - c * (sy - pivotY)) / determinant,
        y + (a * (sy - pivotY) - b * (sx - pivotX)) / determinant
      ]);
      const xs = corners.map(([px]) => px), ys = corners.map(([, py]) => py);
      const bounds = { left: Math.min(...xs) - 2, right: Math.max(...xs) + 2,
        top: Math.min(...ys) - 2, bottom: Math.max(...ys) + 2 };
      ctx.fillStyle = '#160c13';
      ctx.fillRect(0, 0, width, height);
      ctx.save();
      ctx.translate(pivotX, pivotY);
      ctx.transform(a, b, c, d, 0, 0);
      ctx.translate(run.camera - x, run.cameraY - y);
      world(ctx, run, true, bounds);
      ctx.restore();
      ctx.fillStyle = `rgba(255,255,255,${amount ** 2})`;
      ctx.fillRect(0, 0, width, height);
    }

    function draw(room, _dt, inTransit = false) {
      const run = room.cave;
      if (!run || (room.won && !run.revisit && !keepsExitFrame(room))) return;
      const ctx = game.ctx;
      ctx.save();
      ctx.scale(game.view.w / width, game.view.h / height);
      const joiningExit = keepsExitFrame(room) || (inTransit && run.revisit && run.chamber === 8 && run.camera >= exitX - 1 && run.cameraY >= exitY - 1);
      const bleed = joiningExit ? Math.max(exitOverlap(), exitGlowReach) : 0;
      ctx.beginPath(); ctx.rect(0, 0, width + bleed, height); ctx.clip();
      if (run.finalLamp) {
        drawLampRoom(ctx, run, inTransit);
      } else if (joiningExit) {
        ctx.drawImage(exitFrame(run), 0, 0);
      } else if (run.phase === 'passage') {
        drawPassage(ctx, run, inTransit);
      } else if (openingPhases.includes(run.phase)) {
        world(ctx, run, !inTransit);
      } else if (run.phase === 'vision') {
        vision(ctx, run);
      } else {
        if (run.phase === 'warp' || run.phase === 'vision-return') {
          const t = clamp(run.elapsed / (run.phase === 'warp' ? stretchTime : visionReturnTime), 0, 1);
          stretch(ctx, run, smooth(run.phase === 'warp' ? t : 1 - t));
        } else {
          world(ctx, run, !inTransit);
          if (!run.revisit) hud(ctx, run);
        }
      }
      ctx.restore();
    }

    return {
      visionSpeech, visionGround, paintHealth: healthPanel, setup, revisit, seaEntry, draw, steer, tap, action, continuous: true, drawsOwnFrame: room => !room.cave?.finalLamp,
      release: releaseCaveArt,
      adaptiveResolution: room => openingPhases.includes(room.cave?.phase),
      solids: () => [], holds: room => !room.won || !!room.cave?.revisit,
      canEnterLeft: room => !!room.cave?.finalLamp?.hp && room.cave.phase !== 'failed',
      ahead: (_i, _n, sub) => sub?.lamp_room ? [] :
        [warmEntrance, warmCaveArt, game.warmKelpFish],
      deferPaintNear: room => !room.won,
      crosshair: room => room.cave?.phase === 'play' && !tailPrompt(room.cave),
      drawCursor: game.drawAimCursor,
      showBubbles: room => !isChasing(room.cave),
      fishEffect: room => ({ alpha: room.won && !room.cave?.revisit ? 1 : 0 }),
      keepFrame: room => room.cave?.revisit || keepsExitFrame(room),
      transitionFishLength: room => room.cave ? fishLength * game.view.w / width : undefined,
      entrySpeed: room => room.cave?.finalLamp ? 170 : 0,
      transitionWater: (room, f) => keepsExitFrame(room) || room.cave?.revisit ? seaColor(exitY + f * height, undefined, mapHeight) : undefined,
      strokeRate: room => room.cave?.phase === 'passage' ? Aquarium.strokeRate(passageSpeed)
        : room.cave?.phase === 'dive-lead' || room.cave?.phase === 'intro' ? Aquarium.strokeRate(fishChaseSpeed)
        : room.cave?.phase === 'hatch' ? Aquarium.strokeRate(Math.hypot(room.cave.fish.vx, room.cave.fish.vy)) : undefined,
      announcement(room) {
        const run = room.cave;
        if (run?.phase !== 'passage' || run.fish.x < shaftX + turnRadius ||
            run.fish.x > entranceX - turnRadius) return;
        const dir = run.passageDirection;
        const t = (run.fish.x - shaftX - turnRadius) / (entranceX - shaftX - 2 * turnRadius);
        return {
          x: game.tunnelTitleX(dir > 0 ? t : 1 - t, dir),
          y: 0,
          n: dir < 0 ? (room.review ? 0 : room.n - 1) : room.n
        };
      },
      goal: room => room.cave?.phase === 'hatch' && room.cave.hatchHits < 3
        ? 'Dash into the hatch three times to break it. Press Space to dash.'
        : room.cave?.phase === 'hatch' ? 'Swim down through the open hatch.' : undefined,
      hintStage: room => room.cave?.phase === 'hatch' ? 'hatch-' + (room.cave.hatchHits === 3 ? 'open' : 'closed') : '',
      hideGoal: room => room.cave?.revisit || room.cave?.keyPickup || room.cave?.awaitingKey || ['passage', 'intro', 'warp', 'vision', 'vision-return', 'dive-lead', 'failed', 'exit-tunnel']
        .includes(room.cave?.phase),
      showDeath: room => room.cave?.phase === 'failed'
    };
  });
})();
