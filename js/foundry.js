// The dungeon as a Foundry VTT scene description (js/ofm-scene.js): walls where a cell meets
// rock or another piece without a door, doors in rooms' doorways, light where the rooms have
// torches, candles, fires and crystals, furniture as props and room names as notes.
// Pure: no DOM, no three.js. One grid space is one cell: a 5-foot square (1.5 m).

import { PIECES, ROOMS, MOBS } from './pieces.js';
import { shapeOf, pieceDoors, pieceAt, key, unkey, DX, DY } from './rules.js';
import { walkCells } from './walk.js';
import { roomDressing, POOL, CELL } from './rooms.js';
import { ruinDressing } from './ruins.js';
import { DOOR } from './opd.js';
import { SCENE_FORMAT, mergeWalls, r3 } from './ofm-scene.js';

// The menu's "Export to Foundry" (false hides it; so does ?foundry=off).
export const FOUNDRY_EXPORT = true;

export const MARGIN = 1; // rock around the dungeon, in cells

// Light sources, in metres (D&D: a torch is bright to 20 ft, dim to 40 ft).
export const LIGHTS = {
  torch: { bright_m: 6, dim_m: 12, color: '#ff9b40' },
  candle: { bright_m: 1.5, dim_m: 3, color: '#ffc870' },
  fire: { bright_m: 6, dim_m: 12, color: '#ff8a30' },
  brazier: { bright_m: 4.5, dim_m: 9, color: '#ff9b40' },
  crystal: { bright_m: 3, dim_m: 6, color: '#8fd0ff' },
  lantern: { bright_m: 4.5, dim_m: 9, color: '#ffc070' },
};

// What a model is, for the scene: a light, a prop or nothing worth drawing.
export function itemKind(model) {
  const m = String(model).toLowerCase();
  if (m.includes('torch')) return { light: 'torch' };
  if (m.includes('candle')) return { light: 'candle' };
  if (m.includes('campfire')) return { light: 'fire', prop: 'hearth' };
  if (m.includes('crystal')) return { light: 'crystal', prop: 'ore' };
  if (m.includes('lantern')) return { light: 'lantern' };
  const props = [
    ['chest', 'chest'], ['trunk', 'chest'], ['table', 'table'], ['bench', 'table'], ['bed', 'bed'],
    ['barrel', 'barrel'], ['keg', 'barrel'], ['crate', 'crate'], ['altar', 'altar'], ['column', 'pillar'],
    ['pillar', 'pillar'], ['statue', 'statue'], ['shelves', 'crate'], ['workbench', 'machine'], ['anvil', 'machine'],
    ['coffin', 'chest'], ['skull', 'bones'], ['bone', 'bones'], ['bricks', 'rubble'], ['stone', 'rubble'],
    ['rock', 'rubble'], ['pot', 'barrel'], ['log', 'timber'], ['carriage', 'machine'], ['track', 'timber'],
  ];
  for (const [k, v] of props) if (m.includes(k)) return { prop: v };
  return null;
}

const isRoom = (p) => !!PIECES[p.kind]?.room || p.kind === 'ruin';
const DOORISH = new Set([DOOR.NORMAL, DOOR.PORTCULLIS, DOOR.SPECIAL, DOOR.SECRET, DOOR.BARRED]);

function bounds(state) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of Object.values(state.pieces)) {
    for (const [cx, cy] of shapeOf(p).cells) {
      x0 = Math.min(x0, p.x + cx); y0 = Math.min(y0, p.y + cy);
      x1 = Math.max(x1, p.x + cx); y1 = Math.max(y1, p.y + cy);
    }
  }
  return { x0, y0, x1, y1 };
}

// A cell side as a segment: side d of cell (x, y).
function side(x, y, d) {
  if (d === 0) return [x + 1, y, x + 1, y + 1];
  if (d === 1) return [x, y + 1, x + 1, y + 1];
  if (d === 2) return [x, y, x, y + 1];
  return [x, y, x + 1, y];
}

function sideKey(x, y, d) {
  // the same side seen from both cells
  if (d === 2) return `${x - 1},${y},0`;
  if (d === 3) return `${x},${y - 1},1`;
  return `${x},${y},${d}`;
}

// A piece's items (furniture, lights) in scene cells: from world units around the piece's
// centre in its own unturned frame, turned as the view turns it.
function placeItems(p, items, ox, oy) {
  const L = shapeOf(p);
  const cx = p.x + L.w / 2 - ox;
  const cy = p.y + L.h / 2 - oy;
  const rot = p.rot || 0;
  return items.map((it) => {
    let x = it.x / CELL;
    let z = it.z / CELL;
    for (let i = 0; i < rot; i++) [x, z] = [-z, x];
    const w = it.hx ? (2 * it.hx) / CELL : it.r ? (2 * it.r) / CELL : 0.4;
    const h = it.hz ? (2 * it.hz) / CELL : w;
    return { m: it.m, x: cx + x, y: cy + z, w, h, rot: rot * 90 - ((it.ry || 0) * 180) / Math.PI };
  });
}

export function roomTitle(p) {
  const room = PIECES[p.kind]?.room;
  if (p.kind === 'stairs') return 'Stairs up';
  if (!room) return null;
  let s = ROOMS[room].name + (p.done ? '' : ' (unfinished)');
  if (p.treasure) s += ' · treasure';
  if (p.home?.mob) s += ` · ${p.home.n || 1} ${(p.home.n || 1) > 1 ? MOBS[p.home.mob]?.plural ?? p.home.mob : MOBS[p.home.mob]?.name ?? p.home.mob}`;
  if (p.academy) s += ' · Academy';
  if (p.society) s += ' · Society';
  return s;
}

/**
 * The scene description of a dungeon.
 * @param state  a game state (the saved JSON, or the live game's)
 * @param opts   { title, link }
 */
export function toFoundryScene(state, { title = null, link = null } = {}) {
  const pieces = Object.values(state.pieces || {}).sort((a, b) => a.id - b.id);
  if (!pieces.length) throw new Error('The dungeon is empty.');
  const b = bounds(state);
  const ox = b.x0 - MARGIN;
  const oy = b.y0 - MARGIN;
  const cells = walkCells(state);
  const walls = [];
  const seen = new Set();

  // Door cells of an imported map: their crossing is a door.
  const doorCells = new Map();
  for (const p of pieces) {
    if (p.kind === 'ruin' && p.door && DOORISH.has(p.door.type)) {
      const d = p.door.dir.x > 0 ? 0 : p.door.dir.y > 0 ? 1 : p.door.dir.x < 0 ? 2 : 3;
      doorCells.set(key(p.x, p.y), d);
    }
  }

  for (const [k, c] of cells) {
    const [x, y] = unkey(k);
    const p = state.pieces[c.id];
    c.sides.forEach((s, d) => {
      if (s === 'own') {
        // inside an imported room: a door cell's crossing
        const dd = doorCells.get(k);
        if (dd !== undefined && dd === d && !seen.has(sideKey(x, y, d))) {
          seen.add(sideKey(x, y, d));
          walls.push({ c: side(x - ox, y - oy, d), kind: 'door' });
        }
        return;
      }
      const sk = sideKey(x, y, d);
      if (seen.has(sk)) return;
      seen.add(sk);
      if (s === 'shut') {
        walls.push({ c: side(x - ox, y - oy, d), kind: 'wall' });
        return;
      }
      // a joined doorway: a door into a room (barred for a treasure room), open between corridors
      const o = pieceAt(state, x + DX[d], y + DY[d]);
      const dd = doorCells.get(k) ?? doorCells.get(key(x + DX[d], y + DY[d]));
      if (dd !== undefined || ((isRoom(p) || (o && isRoom(o))) && p.kind !== 'ruin' && o?.kind !== 'ruin')) {
        walls.push({ c: side(x - ox, y - oy, d), kind: 'door' });
      }
    });
  }

  // Floors: dressed stone, caves, the lake's pool and the chasm's drop.
  const floors = [];
  const square = (x, y) => [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
  const pool = [];
  const drop = [];
  for (const p of pieces) {
    const role = p.style === 'cave' ? 'cave' : 'stone';
    for (const [cx, cy] of shapeOf(p).cells) floors.push({ role, poly: square(p.x + cx - ox, p.y + cy - oy) });
    if (p.kind === 'lake') for (const [x, y] of POOL.lake.cells) pool.push(turned(p, x, y));
    if (p.kind === 'chasm') for (const [x, y] of PIECES.chasm.gaps) drop.push(turned(p, x, y));
  }
  for (const [x, y] of pool) floors.push({ role: 'water', poly: square(x - ox, y - oy) });
  for (const [x, y] of drop) floors.push({ role: 'dark', poly: square(x - ox, y - oy) });

  // Furniture and lights.
  const props = [];
  const lights = [];
  const notes = [];
  for (const p of pieces) {
    const items = [...roomDressing(p)];
    const ruin = ruinDressing(p);
    items.push(...ruin.ruin, ...ruin.finds);
    const placed = placeItems(p, items, ox, oy);
    let lit = false;
    for (const it of placed) {
      const k = itemKind(it.m);
      if (!k) continue;
      if (k.light) {
        lights.push({ x: r3(it.x), y: r3(it.y), kind: k.light, ...LIGHTS[k.light] });
        lit = true;
      }
      if (k.prop) props.push({ x: r3(it.x), y: r3(it.y), w: r3(Math.max(0.2, it.w)), h: r3(Math.max(0.2, it.h)), rot: Math.round(it.rot), kind: k.prop });
    }
    const L = shapeOf(p);
    const mid = { x: p.x + L.w / 2 - ox, y: p.y + L.h / 2 - oy };
    // Rooms the view furnishes itself (the first kinds): a brazier in the middle when finished.
    if (isRoom(p) && p.kind !== 'ruin' && p.done && !lit) lights.push({ x: r3(mid.x), y: r3(mid.y), kind: 'brazier', ...LIGHTS.brazier });
    if (p.treasure && !props.some((q) => q.kind === 'chest' && Math.abs(q.x - mid.x) < L.w / 2 && Math.abs(q.y - mid.y) < L.h / 2)) {
      props.push({ x: r3(mid.x), y: r3(mid.y + 0.6), w: 0.8, h: 0.5, rot: 0, kind: 'treasure' });
    }
    const name = roomTitle(p);
    if (name) notes.push({ x: r3(mid.x), y: r3(mid.y), text: name });
  }

  const cols = b.x1 - b.x0 + 1 + 2 * MARGIN;
  const rows = b.y1 - b.y0 + 1 + 2 * MARGIN;
  return {
    format: SCENE_FORMAT,
    source: 'opendelve',
    title: title || state.opd?.title || `Dungeon ${state.seed ?? ''}`.trim(),
    ref: state.seed != null ? String(state.seed) : null,
    link,
    grid: { type: 'square', distance: 5, units: 'ft' },
    size: [cols, rows],
    origin: [ox, oy], // the game's cell at the scene's (0, 0): the picture is drawn from it
    ground: 'rock',
    floors: mergeFloors(floors),
    lines: [],
    walls: mergeWalls(walls),
    lights,
    props,
    notes,
  };
}

// A cell of a piece's own layout, turned and placed as the piece is.
function turned(p, x, y) {
  const P = PIECES[p.kind];
  let w = P.w, h = P.h;
  for (let i = 0; i < (p.rot || 0); i++) {
    [x, y] = [h - 1 - y, x];
    [w, h] = [h, w];
  }
  return [p.x + x, p.y + y];
}

// One polygon a cell is many: merge each role's squares into rows of cells (simple, and enough
// for the generator's drawing; the walls carry the shape).
function mergeFloors(floors) {
  const byRole = new Map();
  for (const f of floors) {
    if (!byRole.has(f.role)) byRole.set(f.role, new Set());
    const [x, y] = f.poly[0];
    byRole.get(f.role).add(key(x, y));
  }
  const out = [];
  for (const [role, set] of byRole) {
    const rowsOf = new Map();
    for (const k of set) {
      const [x, y] = unkey(k);
      if (!rowsOf.has(y)) rowsOf.set(y, []);
      rowsOf.get(y).push(x);
    }
    for (const [y, xs] of rowsOf) {
      xs.sort((a, b) => a - b);
      let start = xs[0];
      for (let i = 1; i <= xs.length; i++) {
        if (i < xs.length && xs[i] === xs[i - 1] + 1) continue;
        const end = xs[i - 1] + 1;
        out.push({ role, poly: [[start, y], [end, y], [end, y + 1], [start, y + 1]] });
        start = xs[i];
      }
    }
  }
  return out;
}
