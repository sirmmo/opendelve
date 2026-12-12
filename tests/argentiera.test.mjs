// A finished mine links to Argentiera on ingmmo.com: its seam seeded by the dungeon and the room,
// as deep as the room.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  newGame, place, legalSpots, freePorts, choose, pieceAt, pieceCells, depths, mineOf, mineLink, MINE_URL,
} from '../js/rules.js';

// A mine laid `depth` steps down a corridor from the stairs, and finished (as in rooms.test.mjs).
function layMine(seed, depth = 2, finish = true) {
  const s = newGame(seed, { mode: 'sandbox' });
  const lay = (k, r, x, y) => {
    choose(s, k, 'cave');
    const o = legalSpots(s, s.queue[0]).flatMap((sp) => sp.options).find((q) => q.rot === r && q.x === x && q.y === y);
    assert.ok(o, `${k} at ${x},${y}`);
    place(s, o.rot, o.x, o.y);
  };
  for (let i = 1; i < depth; i++) lay('corridor', 1, 0, -i);
  lay('crossing', 0, 0, -depth);
  lay('corridor', 0, 1, -depth);
  lay('junction', 2, 2, -depth);
  choose(s, 'mine', 'cave');
  const o = legalSpots(s, s.queue[0]).flatMap((sp) => sp.options)[0];
  assert.ok(place(s, o.rot, o.x, o.y));
  const room = Object.values(s.pieces).find((p) => p.kind === 'mine');
  for (let guard = 0; finish && guard < 12 && !room.done; guard++) {
    const port = freePorts(s).find((f) => f.from === room.id);
    let laid = false;
    for (const k of ['corridor', 'corner', 'junction', 'crossing']) {
      choose(s, k, 'cave');
      const sp = legalSpots(s, s.queue[0]).find((q) => q.x === port.x && q.y === port.y);
      if (sp) { place(s, sp.options[0].rot, sp.options[0].x, sp.options[0].y); laid = true; break; }
    }
    assert.ok(laid);
  }
  return { s, room };
}

test('only a finished mine opens Argentiera', () => {
  const { s, room } = layMine('seam', 2, false);
  assert.equal(room.done, undefined);
  assert.equal(mineOf(s, room), null, 'not finished yet');
  assert.equal(mineLink(s, room), null);
  assert.equal(mineOf(s, s.pieces[s.entrance]), null, 'the stairs are no mine');
  assert.equal(mineOf(s, null), null, 'bare rock');
});

test('a finished mine: its seed, name and depth', () => {
  const { s, room } = layMine('seam', 2);
  assert.equal(room.done, true);
  const m = mineOf(s, room);
  assert.deepEqual(m, { name: `Mine (${room.x}, ${room.y})`, seed: `seam-${room.x}-${room.y}`, x: room.x, y: room.y, depth: depths(s)[room.id] });
  assert.ok(m.depth >= 3, `past the corridor and the crossing: ${m.depth}`);
  // Deeper down the corridor, a deeper mine.
  const deep = layMine('seam', 6);
  assert.equal(mineOf(deep.s, deep.room).depth, m.depth + 4);
  // Every cell of the room is the same mine.
  for (const [x, y] of pieceCells(room)) assert.deepEqual(mineOf(s, pieceAt(s, x, y)), m);
});

test('the link carries everything Argentiera needs, and the way back when there is one', () => {
  const { s, room } = layMine('seam', 3);
  const back = 'https://ingmmo.com/opendelve/?seed=seam';
  const u = new URL(mineLink(s, room, back));
  assert.equal(MINE_URL, 'https://ingmmo.com/argentiera/');
  assert.equal(u.origin + u.pathname, 'https://ingmmo.com/argentiera/');
  assert.deepEqual([...u.searchParams.keys()].sort(), ['back', 'depth', 'from', 'name', 'seed']);
  assert.equal(u.searchParams.get('from'), 'opendelve');
  assert.equal(u.searchParams.get('seed'), `seam-${room.x}-${room.y}`);
  assert.equal(u.searchParams.get('name'), `Mine (${room.x}, ${room.y})`);
  assert.equal(u.searchParams.get('depth'), String(depths(s)[room.id]));
  assert.equal(u.searchParams.get('back'), back);
  assert.equal(new URL(mineLink(s, room)).searchParams.has('back'), false, 'no way back on Wavedash');
});

test('the same mine always opens the same seam', () => {
  const a = layMine('same', 2);
  const b = layMine('same', 2);
  assert.equal(mineLink(a.s, a.room), mineLink(b.s, b.room));
  const c = layMine('other', 2);
  assert.notEqual(mineOf(a.s, a.room).seed, mineOf(c.s, c.room).seed);
});
