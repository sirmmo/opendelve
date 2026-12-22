// Export to Foundry: the dungeon as a scene description (js/foundry.js, js/ofm-scene.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toFoundryScene, itemKind, MARGIN } from '../js/foundry.js';
import { sceneCode, readSceneCode, mergeWalls, base64url, fromBase64url, sceneFileName, sceneSummary } from '../js/ofm-scene.js';
import { walkCells } from '../js/walk.js';
import { dig } from '../js/adventure.js';
import { shapeOf, unkey } from '../js/rules.js';

const saved = JSON.parse(readFileSync(new URL('./fixtures/save-before-rooms.json', import.meta.url), 'utf8'));

// Is the point p on the segment [a, b] (axis-aligned)?
const covers = (w, x1, y1, x2, y2) => {
  const [a, b, c, d] = w.c;
  if (a === c && x1 === x2 && x1 === a) return Math.min(b, d) <= Math.min(y1, y2) && Math.max(b, d) >= Math.max(y1, y2);
  if (b === d && y1 === y2 && y1 === b) return Math.min(a, c) <= Math.min(x1, x2) && Math.max(a, c) >= Math.max(x1, x2);
  return false;
};

test('the scene is a valid ofm-scene/1 description of 5-foot squares', () => {
  const d = toFoundryScene(saved, { title: 'Old save' });
  assert.equal(d.format, 'ofm-scene/1');
  assert.equal(d.source, 'opendelve');
  assert.deepEqual(d.grid, { type: 'square', distance: 5, units: 'ft' });
  assert.equal(d.title, 'Old save');
  for (const w of d.walls) {
    assert.equal(w.c.length, 4);
    assert.ok(w.c.every((v) => v >= 0 && v <= Math.max(...d.size)), 'walls inside the scene');
    assert.ok(['wall', 'door'].includes(w.kind));
  }
  for (const l of d.lights) assert.ok(l.x > 0 && l.y > 0 && l.x < d.size[0] && l.y < d.size[1] && l.bright_m > 0 && l.dim_m >= l.bright_m);
});

test('every shut cell side is walled and every open one is not', () => {
  const d = toFoundryScene(saved);
  const [ox, oy] = d.origin;
  for (const [k, c] of walkCells(saved)) {
    const [x, y] = unkey(k).map((v, i) => v - (i ? oy : ox));
    const sides = [[x + 1, y, x + 1, y + 1], [x, y + 1, x + 1, y + 1], [x, y, x, y + 1], [x, y, x + 1, y]];
    c.sides.forEach((s, dir) => {
      const hit = d.walls.filter((w) => covers(w, ...sides[dir]));
      if (s === 'shut') assert.ok(hit.some((w) => w.kind === 'wall'), `shut side ${k} ${dir}`);
      if (s === 'own') assert.equal(hit.length, 0, `wall inside a piece at ${k} ${dir}`);
    });
  }
});

test('rooms get doors, corridors stay open between themselves', () => {
  const d = toFoundryScene(saved);
  const doors = d.walls.filter((w) => w.kind === 'door');
  assert.ok(doors.length > 5);
  for (const w of doors) assert.equal(Math.hypot(w.c[2] - w.c[0], w.c[3] - w.c[1]), 1, 'a door is one cell wide');
});

test('a margin of rock around the dungeon, and room names as notes', () => {
  const d = toFoundryScene(saved);
  let minX = Infinity;
  for (const p of Object.values(saved.pieces)) for (const [cx] of shapeOf(p).cells) minX = Math.min(minX, p.x + cx);
  assert.equal(d.origin[0], minX - MARGIN);
  assert.ok(d.notes.some((n) => /Lost library/.test(n.text)));
  assert.ok(d.floors.some((f) => f.role === 'cave') && d.floors.some((f) => f.role === 'stone'));
});

test('dressed rooms light their torches, candles and fires', () => {
  assert.deepEqual(itemKind('kaykit/torch_lit'), { light: 'torch' });
  assert.deepEqual(itemKind('graveyard/candle-multiple'), { light: 'candle' });
  assert.equal(itemKind('survival/campfire-pit').light, 'fire');
  assert.equal(itemKind('kaykit/chest').prop, 'chest');
  const d = toFoundryScene(dig('foundry-test'));
  assert.ok(d.lights.length > 3);
  assert.ok(d.props.length > 3);
});

test('collinear walls merge, doors stay one by one', () => {
  const m = mergeWalls([
    { c: [0, 0, 1, 0], kind: 'wall' }, { c: [1, 0, 2, 0], kind: 'wall' }, { c: [3, 0, 2, 0], kind: 'wall' },
    { c: [5, 0, 6, 0], kind: 'wall' }, { c: [0, 1, 1, 1], kind: 'door' }, { c: [1, 1, 2, 1], kind: 'door' },
  ]);
  assert.deepEqual(m.filter((w) => w.kind === 'wall').map((w) => w.c).sort(), [[0, 0, 3, 0], [5, 0, 6, 0]]);
  assert.equal(m.filter((w) => w.kind === 'door').length, 2);
});

test('the share code goes there and back, and stays short', async () => {
  const d = toFoundryScene(dig('foundry-code'));
  const code = await sceneCode({ ...d, background: 'data:image/jpeg;base64,AAAA' });
  assert.match(code, /^ofm1\.[A-Za-z0-9_-]+$/);
  assert.ok(code.length < 12000, `code is ${code.length} characters`);
  const back = await readSceneCode(code);
  assert.deepEqual(back, JSON.parse(JSON.stringify(d)));
  assert.equal(back.background, undefined);
  const bytes = new Uint8Array([0, 1, 2, 250, 251, 252, 253]);
  assert.deepEqual(fromBase64url(base64url(bytes)), bytes);
  assert.match(sceneFileName(d), /^opendelve-.*\.foundry\.json$/);
  assert.ok(sceneSummary(d).doors > 0);
});

test('the 3d block: the furniture as the game\'s own CC0 models, on the site, where the props are', async () => {
  const { existsSync } = await import('node:fs');
  const d = toFoundryScene(saved);
  const t = d['3d'];
  assert.equal(t.base, 'https://ingmmo.com/opendelve/');
  assert.deepEqual(t.walls.door, [0, 1.6]);
  assert.ok(t.models.length > 0, 'models');
  for (const m of t.models) {
    assert.ok(existsSync(new URL(`../${m.src}`, import.meta.url)), `the file is in the game: ${m.src}`);
    assert.ok(t.credits[m.credit], m.src);
    assert.equal(t.credits[m.credit].licence, 'CC0-1.0');
    assert.ok(m.x >= 0 && m.y >= 0 && m.x <= d.size[0] && m.y <= d.size[1], `inside the scene: ${m.src} ${m.x},${m.y}`);
    assert.ok(m.scale > 0 && Number.isFinite(m.rot));
  }
  // a model stands near the prop the generator draws for it
  for (const p of d.props.filter((q) => q.kind !== 'treasure')) {
    assert.ok(t.models.some((m) => Math.hypot(m.x - p.x, m.y - p.y) < 1.2), `a model at ${p.kind} ${p.x},${p.y}`);
  }
  // the share code keeps it
  assert.deepEqual((await readSceneCode(await sceneCode(d)))['3d'], t);
});
