import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { roomDressing, isDressed, ROOM_KINDS, ROOM_MODELS, ROOM_HOARD, ROOM_RESIDENTS, POOL, PARTS, CELL } from '../js/rooms.js';
import { PIECES, ROOMS, BAG, HOMES } from '../js/pieces.js';
import {
  newGame, place, discard, legalSpots, freePorts, choose, layout, pieceAt, pieceCells, pieceDoors, isFinished,
  SANDBOX_KINDS, DX, DY, key,
} from '../js/rules.js';

const NEW = ['kitchen', 'feast', 'barracks', 'forge', 'prison', 'vault', 'chapel', 'lake', 'grotto', 'mine', 'chasm'];
const styles = (kind) => (PIECES[kind].style ? [PIECES[kind].style] : ['dungeon', 'cave']);

test('the new rooms are in the bag, the sandbox and the room list', () => {
  assert.deepEqual(ROOM_KINDS.sort(), NEW.map((k) => PIECES[k].room).sort());
  for (const k of NEW) {
    assert.ok(BAG.some((b) => b.kind === k), k);
    assert.ok(SANDBOX_KINDS.includes(k), k);
    assert.ok(ROOMS[PIECES[k].room], k);
    assert.ok(isDressed(k), k);
  }
});

// ---------- shapes ----------

test('every piece is connected, and its doors open from its own cells onto the outside', () => {
  for (const [kind, p] of Object.entries(PIECES)) {
    if (kind === 'ruin') continue;
    const L = layout(kind, 0);
    const own = new Set(L.cells.map(([x, y]) => key(x, y)));
    assert.equal(own.size, L.cells.length, `${kind} repeats a cell`);
    for (const [x, y] of L.cells) assert.ok(x >= 0 && y >= 0 && x < p.w && y < p.h, `${kind} cell ${x},${y} outside ${p.w}x${p.h}`);
    // connected
    const seen = new Set([key(...L.cells[0])]);
    const stack = [L.cells[0]];
    while (stack.length) {
      const [x, y] = stack.pop();
      for (let d = 0; d < 4; d++) {
        const k = key(x + DX[d], y + DY[d]);
        if (own.has(k) && !seen.has(k)) { seen.add(k); stack.push([x + DX[d], y + DY[d]]); }
      }
    }
    assert.equal(seen.size, own.size, `${kind} is in one piece`);
    for (const [x, y, d] of p.doors) {
      assert.ok(own.has(key(x, y)), `${kind} door ${x},${y} is on its own cell`);
      assert.ok(!own.has(key(x + DX[d], y + DY[d])), `${kind} door ${x},${y},${d} opens onto the outside`);
    }
    for (const [x, y] of p.gaps || []) assert.ok(own.has(key(x, y)), `${kind} gap ${x},${y}`);
  }
});

test('built rooms keep their doors off the rounded corners, and turn like any piece', () => {
  for (const [kind, p] of Object.entries(PIECES)) {
    if (!p.built) continue;
    const own = new Set(layout(kind, 0).cells.map(([x, y]) => key(x, y)));
    const doors = new Set(p.doors.map(([x, y, d]) => `${x},${y},${d}`));
    for (const [x, y, d] of p.doors) {
      // The cells either side of a door along the wall are the room's, walled on that side: a
      // door is in the middle of a run of wall (never in a rounded corner), as in the kits' rooms.
      for (const s of [-1, 1]) {
        const ax = DY[d] !== 0 ? s : 0;
        const ay = DX[d] !== 0 ? s : 0;
        assert.ok(own.has(key(x + ax, y + ay)), `${kind} door ${x},${y} has wall beside it`);
        assert.ok(!doors.has(`${x + ax},${y + ay},${d}`), `${kind} doors side by side`);
      }
    }
    for (let rot = 0; rot < 4; rot++) {
      const L = layout(kind, rot);
      assert.equal(L.cells.length, own.size);
      assert.equal(L.doors.length, p.doors.length);
      const mine = new Set(L.cells.map(([x, y]) => key(x, y)));
      for (const [x, y, d] of L.doors) assert.ok(mine.has(key(x, y)) && !mine.has(key(x + DX[d], y + DY[d])), `${kind} turned ${rot}`);
    }
  }
});

test('rooms on a kit model have the doors measured for that model', () => {
  const byModel = {};
  for (const [kind, p] of Object.entries(PIECES)) {
    if (p.built || !p.model || !p.room) continue;
    const sig = JSON.stringify(p.doors) + p.w + 'x' + p.h;
    (byModel[p.model] ||= new Set()).add(sig);
  }
  for (const [model, sigs] of Object.entries(byModel)) assert.equal(sigs.size, 1, `${model}: ${[...sigs].join(' / ')}`);
});

// Lays `kind` from a fresh sandbox, then corridors against each of its open doors until it is
// finished. The way down ends in a plaza with free doors facing every way (a crossing, a
// corridor east and a junction open east and south), so a room with a single door fits in any
// turn without sealing the last way on.
function layAndFinish(kind, style, rot, depth = 2) {
  const s = newGame(`finish-${kind}-${rot}`, { mode: 'sandbox' });
  const lay = (k, r, x, y) => {
    choose(s, k, style);
    const o = legalSpots(s, s.queue[0]).flatMap((sp) => sp.options).find((q) => q.rot === r && q.x === x && q.y === y);
    assert.ok(o, `${k} at ${x},${y}`);
    place(s, o.rot, o.x, o.y);
  };
  for (let i = 1; i < depth; i++) lay('corridor', 1, 0, -i);
  lay('crossing', 0, 0, -depth);
  lay('corridor', 0, 1, -depth);
  lay('junction', 2, 2, -depth);
  choose(s, kind, style);
  const o = legalSpots(s, s.queue[0]).flatMap((sp) => sp.options).find((q) => q.rot === rot);
  assert.ok(o, `${kind} turned ${rot} fits`);
  const events = place(s, o.rot, o.x, o.y);
  assert.ok(events);
  const room = Object.values(s.pieces).find((p) => p.kind === kind);
  for (let guard = 0; guard < 12 && !room.done; guard++) {
    const port = freePorts(s).find((f) => f.from === room.id);
    assert.ok(port, `${kind}: a way on from the room`);
    let laid = false;
    for (const k of ['corridor', 'corner', 'junction', 'crossing']) {
      choose(s, k, style);
      const sp = legalSpots(s, s.queue[0]).find((q) => q.x === port.x && q.y === port.y);
      if (sp) { place(s, sp.options[0].rot, sp.options[0].x, sp.options[0].y); laid = true; break; }
    }
    assert.ok(laid, `${kind}: something fits at its door`);
  }
  return { s, room };
}

test('every new room snaps against a door in every turn, and can be finished', () => {
  for (const kind of NEW) {
    for (const style of styles(kind)) {
      const shapes = new Set();
      for (let rot = 0; rot < 4; rot++) {
        // A symmetric room turned twice is the same room: the game offers it once.
        const L = layout(kind, rot);
        const sig = `${L.w}x${L.h}|${L.cells.map(String).sort()}|${L.doors.map(String).sort()}`;
        if (shapes.has(sig)) continue;
        shapes.add(sig);
        const { s, room } = layAndFinish(kind, style, rot);
        assert.equal(room.done, true, `${kind} ${style} turned ${rot} is finished`);
        assert.ok(isFinished(s, room));
        assert.equal(room.style, PIECES[kind].style || style);
        // the doors it joined all meet doors
        for (const [x, y, d] of layout(kind, room.rot).doors) {
          const o = pieceAt(s, room.x + x + DX[d], room.y + y + DY[d]);
          assert.ok(o, `${kind} door ${x},${y} joined`);
        }
      }
    }
  }
});

test('a vault (one door) is finished as it is laid, and never seals the last way on', () => {
  const s = newGame('vault-seal', { mode: 'sandbox' });
  choose(s, 'vault');
  assert.equal(legalSpots(s, s.queue[0]).length, 0, 'the stairs\' only door is the last way on');
  const { room } = layAndFinish('vault', 'dungeon', 0);
  assert.equal(room.done, true);
});

test('rooms finished deep hold treasure, the new ones too', () => {
  const { room } = layAndFinish('chapel', 'dungeon', 1, 10);
  assert.equal(room.treasure, true);
});

// ---------- the dressing ----------

const MODEL_DIRS = { kaykit: 'gltf', treasure: 'gltf' };
function modelFile(m) {
  if (PARTS[m]) m = PARTS[m][0]; // a part of another model
  const [dir, name] = m.includes('/') ? m.split('/') : ['props', m];
  return new URL(`../models/${dir}/${name}.${MODEL_DIRS[dir] || 'glb'}`, import.meta.url);
}

// An item's footprint as discs (a long one as a row of them), in the piece's frame.
function discs(d) {
  if (d.r !== undefined) return [{ x: d.x, z: d.z, r: d.r }];
  const r = Math.min(d.hx, d.hz);
  const long = d.hx >= d.hz ? [1, 0] : [0, 1];
  const half = Math.max(d.hx, d.hz) - r;
  const n = Math.max(1, Math.ceil((2 * half) / r) + 1);
  const ax = long[0] * Math.cos(d.ry) + long[1] * Math.sin(d.ry);
  const az = -long[0] * Math.sin(d.ry) + long[1] * Math.cos(d.ry);
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0 : -half + (2 * half * i) / (n - 1);
    out.push({ x: d.x + ax * t, z: d.z + az * t, r });
  }
  return out;
}

const hoardOf = (room) => {
  const h = ROOM_HOARD[room];
  return [
    { m: 'chest', x: h.chest[0], z: h.chest[1], r: 0.36 },
    ...h.coins.map(([x, z]) => ({ m: 'coins', x, z, r: 0.17 })),
    { m: 'key', x: h.key[0], z: h.key[1], r: 0.14 },
    { m: 'ore', x: h.ore[0], z: h.ore[1], r: 0.22 },
  ];
};

// The open floor of a room: its cells (not its gaps), WALL world units in from any side that
// isn't the room's, rounded in the corner cells as the kits' rooms are; the cave kit's walls are
// thicker. The prison's model narrows in the middle of its long walls.
const WALL = { dungeon: 0.55, cave: 0.6 };
function onFloor(kind, style, px, pz, inset) {
  const p = PIECES[kind];
  const own = new Set(layout(kind, 0).cells.map(([x, y]) => key(x, y)));
  const gaps = new Set((p.gaps || []).map(([x, y]) => key(x, y)));
  const cx = Math.floor(px / CELL + p.w / 2);
  const cy = Math.floor(pz / CELL + p.h / 2);
  if (!own.has(key(cx, cy)) || gaps.has(key(cx, cy))) return false;
  const mx = (cx + 0.5 - p.w / 2) * CELL;
  const mz = (cy + 0.5 - p.h / 2) * CELL;
  const walls = [0, 1, 2, 3].map((d) => !own.has(key(cx + DX[d], cy + DY[d])));
  for (let d = 0; d < 4; d++) {
    if (!walls[d]) continue;
    const dist = CELL / 2 - ((px - mx) * DX[d] + (pz - mz) * DY[d]);
    if (dist < inset) return false;
  }
  for (let d = 0; d < 4; d++) {
    const e = (d + 1) % 4;
    if (!walls[d] || !walls[e]) continue;
    // a rounded corner: within 1.05 of a point 1 + inset in from both walls
    const ax = mx + (DX[d] + DX[e]) * (CELL / 2 - inset - 1);
    const az = mz + (DY[d] + DY[e]) * (CELL / 2 - inset - 1);
    const ox = Math.max(0, (px - ax) * (DX[d] + DX[e]));
    const oz = Math.max(0, (pz - az) * (DY[d] + DY[e]));
    if (Math.hypot(ox, oz) > 1.05) return false;
  }
  if (p.model === 'room-wide-variation' && Math.abs(px) < CELL / 2 && Math.abs(pz) > 1.95 - inset) return false;
  return true;
}

function allItems(kind, style, v, treasure) {
  const room = PIECES[kind].room;
  const items = roomDressing({ kind, style, v, done: true, treasure });
  if (treasure) items.push(...hoardOf(room));
  for (const [x, z] of ROOM_RESIDENTS[room] || []) items.push({ m: 'resident', x, z, r: 0.3 });
  return items;
}

test('the dressing is deterministic, and only for finished rooms', () => {
  for (const kind of NEW) {
    for (const v of [1, 77, 123456]) {
      assert.deepEqual(roomDressing({ kind, v, done: true }), roomDressing({ kind, v, done: true }));
      assert.deepEqual(roomDressing({ kind, v }), []);
      assert.ok(roomDressing({ kind, v, done: true }).length >= 4, `${kind} is furnished`);
    }
  }
  assert.deepEqual(roomDressing({ kind: 'small', v: 5, done: true }), []);
  for (const room of NEW.map((k) => PIECES[k].room)) assert.ok(ROOM_HOARD[room], `${room} has a place for its hoard`);
});

test('every model the rooms use is shipped, and every one shipped is used', () => {
  const used = new Set();
  for (const kind of NEW) for (const style of styles(kind)) for (let v = 0; v < 200; v++) for (const t of [false, true]) for (const d of roomDressing({ kind, style, v, done: true, treasure: t })) used.add(d.m);
  for (const m of used) assert.ok(existsSync(modelFile(m)), m);
  for (const [dir, list] of Object.entries(ROOM_MODELS)) for (const m of list) assert.ok(used.has(`${dir}/${m}`), `${dir}/${m} is loaded but never used`);
  for (const dir of Object.keys(ROOM_MODELS)) assert.ok(existsSync(new URL(`../models/${dir}/License.txt`, import.meta.url)), `${dir} licence`);
  // Ad blockers hide anything that looks like an ad, by file name too.
  for (const m of used) assert.doesNotMatch(m, /banner|sponsor|(^|[-_/])ads?([-_/.]|$)/i, m);
});

test('furniture stands on the floor, out of the doorways and clear of everything else', () => {
  // Every problem, once (not once per variation), so a layout can be fixed in one go.
  const bad = new Set();
  const check = (ok, msg) => { if (!ok) bad.add(msg); };
  for (const kind of NEW) {
    const doors = PIECES[kind].doors.map(([x, y]) => ({ x: (x + 0.5 - PIECES[kind].w / 2) * CELL, z: (y + 0.5 - PIECES[kind].h / 2) * CELL }));
    for (const style of styles(kind)) {
      for (let v = 0; v < 150; v++) {
        for (const treasure of [false, true]) {
          const items = allItems(kind, style, v, treasure);
          const all = items.map((d) => ({ d, discs: discs(d) }));
          for (const { d, discs: ds } of all) {
            const where = `${kind} ${style}${treasure ? ' treasure' : ''}: ${d.m} at ${d.x.toFixed(2)},${d.z.toFixed(2)}`;
            const inset = d.wall ? 0.3 : WALL[style];
            for (const c of ds) {
              for (let i = 0; i < 16; i++) {
                const a = (i / 16) * Math.PI * 2;
                check(onFloor(kind, style, c.x + Math.cos(a) * c.r, c.z + Math.sin(a) * c.r, inset), `${where} is off the floor`);
              }
              if (d.flat) continue;
              for (const o of doors) {
                const ex = Math.max(Math.abs(c.x - o.x) - CELL / 2, 0);
                const ez = Math.max(Math.abs(c.z - o.z) - CELL / 2, 0);
                check(Math.hypot(ex, ez) >= c.r - 0.01, `${where} blocks the door at ${o.x},${o.z}`);
              }
            }
          }
          for (let i = 0; i < all.length; i++) {
            for (let j = i + 1; j < all.length; j++) {
              const a = all[i];
              const b = all[j];
              if (a.d.flat || b.d.flat) continue;
              const slack = a.d.fence && b.d.fence ? 0.12 : 0.02;
              for (const p of a.discs) for (const q of b.discs) {
                check(Math.hypot(p.x - q.x, p.z - q.z) + slack >= p.r + q.r, `${kind} ${style}: ${a.d.m} at ${a.d.x.toFixed(2)},${a.d.z.toFixed(2)} hits ${b.d.m} at ${b.d.x.toFixed(2)},${b.d.z.toFixed(2)}`);
              }
            }
          }
        }
      }
    }
  }
  assert.deepEqual([...bad], []);
});

test('the lake\'s water and the feasting hall\'s columns are inside them', () => {
  const own = new Set(layout('lake', 0).cells.map(([x, y]) => key(x, y)));
  for (const [x, y] of POOL.lake.cells) assert.ok(own.has(key(x, y)));
  // the pool leaves a shore all round, wide enough to walk, clear of the doorways
  assert.ok(POOL.lake.half <= PIECES.lake.w - 1 - 1.5);
  for (const d of roomDressing({ kind: 'lake', v: 3, done: true })) {
    if (!d.flat) for (const c of discs(d)) assert.ok(Math.max(Math.abs(c.x), Math.abs(c.z)) - c.r > POOL.lake.half - 0.05, `${d.m} stands in the water`);
  }
});


// ---------- homes, in a sandbox ----------

function sandbox(seed) {
  const s = newGame(seed, { mode: 'sandbox' });
  layOn(s, 'corridor', 'dungeon', { x: 0, y: -1 });
  layOn(s, 'corridor', 'dungeon', { x: 0, y: -2 });
  return s;
}
const portsOf = (s, p) => freePorts(s).filter((f) => f.from === p.id);
// Lays `kind` against the free door at `port`, in the first way it fits. Returns the piece and
// the events.
function layOn(s, kind, style, port) {
  choose(s, kind, style);
  const sp = legalSpots(s, s.queue[0]).find((q) => q.x === port.x && q.y === port.y);
  assert.ok(sp, `${kind} fits at ${port.x},${port.y}`);
  const o = sp.options[0];
  const ev = place(s, o.rot, o.x, o.y);
  return { p: pieceAt(s, port.x, port.y), ev };
}
// Lays `kind` at the first of `ports` where it fits.
function layOnAny(s, kind, style, ports) {
  choose(s, kind, style);
  const spots = legalSpots(s, s.queue[0]);
  for (const f of ports) {
    const sp = spots.find((q) => q.x === f.x && q.y === f.y);
    if (sp) return layOn(s, kind, style, f).p;
  }
  assert.fail(`${kind} fits at none of ${ports.length} doors`);
}
// A corridor on every open door of `room`, which finishes it. Returns the corridors and the events.
function corridors(s, room, style) {
  const out = [];
  const ev = [];
  for (const f of portsOf(s, room)) {
    const r = layOn(s, 'corridor', style, f);
    out.push(r.p);
    ev.push(...r.ev);
  }
  assert.equal(room.done, true, `${room.kind} finished`);
  return { halls: out, ev };
}

test('a kitchen feeds an orc warren, and a forge or barracks arms it', () => {
  const s = sandbox('warren-kitchen');
  const warren = layOn(s, 'warren', 'cave', { x: 0, y: -3 }).p;
  const { halls } = corridors(s, warren, 'cave');
  assert.equal(warren.home, undefined, 'nothing to eat yet');
  const kitchen = layOn(s, 'kitchen', 'cave', portsOf(s, halls[0])[0]).p;
  corridors(s, kitchen, 'cave');
  assert.equal(warren.home, undefined, 'nothing to fight with yet');
  const forge = layOn(s, 'forge', 'cave', portsOf(s, halls[1])[0]).p;
  const { ev } = corridors(s, forge, 'cave');
  assert.equal(warren.home?.mob, 'orc');
  assert.ok(ev.some((e) => e.type === 'home' && e.id === warren.id && e.n === 4));
});

test('a prison gets its gaoler once a barracks is near', () => {
  const s = sandbox('prison-gaoler');
  const prison = layOn(s, 'prison', 'dungeon', { x: 0, y: -3 }).p;
  const { halls } = corridors(s, prison, 'dungeon');
  assert.equal(prison.home, undefined);
  const barracks = layOn(s, 'barracks', 'dungeon', portsOf(s, halls[0])[0]).p;
  const { ev } = corridors(s, barracks, 'dungeon');
  assert.deepEqual(prison.home, { kind: 'prison', mob: 'gaoler', n: 1 });
  const e = ev.find((x) => x.type === 'home');
  assert.equal(e.pts, HOMES.prison.pts);
  assert.equal(s.stats.mobs, 1);
});

// A coffin hall whose far door leads to a crossing; off the crossing an ossuary (with a
// storeroom beside it, so it fills with skeletons), and maybe a chapel and a vault: each three
// steps from the coffin hall, and two from each other.
function deadQuarter(seed, { chapel = false, vault = false } = {}) {
  const s = sandbox(seed);
  const coffins = layOn(s, 'coffins', 'dungeon', { x: 0, y: -3 }).p;
  const way = layOn(s, 'corridor', 'dungeon', portsOf(s, coffins)[0]).p;
  const hub = layOn(s, 'crossing', 'dungeon', portsOf(s, way)[0]).p;
  assert.equal(coffins.done, true);
  const ossuary = layOnAny(s, 'ossuary', 'dungeon', portsOf(s, hub));
  const near = corridors(s, ossuary, 'dungeon').halls;
  if (chapel) corridors(s, layOnAny(s, 'chapel', 'dungeon', portsOf(s, hub)), 'dungeon');
  const store = layOnAny(s, 'small', 'dungeon', near.flatMap((h) => portsOf(s, h)));
  corridors(s, store, 'dungeon');
  if (vault) assert.equal(layOnAny(s, 'vault', 'dungeon', portsOf(s, hub)).done, true);
  return { s, coffins, ossuary };
}

test('a vault counts as treasure for a coffin hall\'s vampire', () => {
  const plain = deadQuarter('coffins-plain');
  assert.equal(plain.ossuary.home?.mob, 'skeleton');
  assert.equal(plain.coffins.home, undefined, 'no treasure near');
  const rich = deadQuarter('coffins-vault', { vault: true });
  assert.equal(rich.ossuary.home?.mob, 'skeleton');
  assert.equal(rich.coffins.home?.mob, 'vampire');
});

test('a finished chapel keeps the dead and the ghosts away', () => {
  const { s, ossuary, coffins } = deadQuarter('hallowed', { chapel: true });
  const chapel = Object.values(s.pieces).find((p) => p.kind === 'chapel');
  assert.equal(chapel.done, true);
  assert.equal(ossuary.done, true);
  assert.equal(ossuary.home, undefined, 'no skeletons on hallowed ground');
  assert.equal(coffins.home, undefined);
});

// ---------- saves, seeds and the bag ----------

test('a delve saved before the new rooms loads and plays to its end', () => {
  const s = JSON.parse(readFileSync(new URL('./fixtures/save-before-rooms.json', import.meta.url)));
  assert.equal(s.version, 1);
  const before = Object.keys(s.pieces).length;
  for (let i = 0; i < 400 && !s.over; i++) {
    const spots = legalSpots(s, s.queue[0]);
    if (!spots.length) { discard(s); continue; }
    const o = spots[0].options[0];
    assert.ok(place(s, o.rot, o.x, o.y));
  }
  assert.equal(s.over, true);
  assert.ok(Object.keys(s.pieces).length > before);
  // its old pieces are where they were, and everything laid since meets door to door
  for (const p of Object.values(s.pieces)) {
    for (const [x, y, d] of pieceDoors(p)) {
      const o = pieceAt(s, x + DX[d], y + DY[d]);
      if (o) assert.ok(pieceDoors(o).some((e) => e[0] === x + DX[d] && e[1] === y + DY[d] && e[2] === (d + 2) % 4));
    }
  }
});

test('the bag never stalls: every seeded delve deals, lays and ends', () => {
  for (const seed of ['bag-1', 'bag-2', 'bag-3', 'bag-4', 'bag-5', 'bag-6']) {
    const s = newGame(seed);
    let discards = 0;
    for (let i = 0; i < 600 && !s.over; i++) {
      assert.ok(s.queue.length > 0, 'a piece in hand');
      const spots = legalSpots(s, s.queue[0]);
      if (!spots.length) { discards++; discard(s); continue; }
      const o = spots[Math.floor(i * 7 % spots.length)].options[0];
      assert.ok(place(s, o.rot, o.x, o.y));
    }
    assert.equal(s.over, true, `${seed} ends`);
    assert.ok(discards <= 6, `${seed}: ${discards} pieces fit nowhere`);
    assert.ok(freePorts(s).length > 0 || s.supply === 0);
  }
});

test('the same seed deals the same delve, new rooms and all', () => {
  const play = () => {
    const s = newGame('same-rooms');
    for (let i = 0; i < 120 && !s.over; i++) {
      const spots = legalSpots(s, s.queue[0]);
      if (!spots.length) { discard(s); continue; }
      const o = spots[i % spots.length].options[0];
      place(s, o.rot, o.x, o.y);
    }
    return s;
  };
  const a = play();
  assert.deepEqual(a, play());
  assert.deepEqual(JSON.parse(JSON.stringify(a)), a);
});
