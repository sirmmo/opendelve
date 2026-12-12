// Plays greedy games (the best-scoring of the first spots, as the tests do) and prints how long
// they last and what gets laid, finished and lived in.
//
//   node tools/balance.mjs 1 2 3        # these seeds, a line each
//   node tools/balance.mjs --n 40       # seeds 1..40, the summary only
import { newGame, place, discard, preview, legalSpots } from '../js/rules.js';
import { PIECES, BAG } from '../js/pieces.js';

const args = process.argv.slice(2);
const n = args[0] === '--n' ? Number(args[1]) : 0;
const seeds = n ? Array.from({ length: n }, (_, i) => String(i + 1)) : args.length ? args : ['1', '2', '3', '4', '5', '6'];
const quiet = !!n;

const sum = { turns: 0, placed: 0, score: 0, discards: 0, depth: 0, rooms: 0, treasure: 0, charters: 0, academies: 0, societies: 0, mobs: 0 };
const laid = {}; // kind -> games it was laid in
const finished = {}; // room -> rooms finished, all games
const homes = {}; // home -> homes filled, all games
const built = {}; // home room -> homes finished (could have filled)
let unfinished = 0;
for (const seed of seeds) {
  const s = newGame(seed);
  const rooms = {};
  for (let k = 0; k < 1000 && !s.over; k++) {
    const spots = legalSpots(s, s.queue[0]);
    if (!spots.length) { discard(s); continue; }
    let best = null;
    for (const c of spots.slice(0, 8)) for (const o of c.options) {
      const p = preview(s, o.rot, o.x, o.y);
      if (!best || p.pts > best.pts) best = { ...o, pts: p.pts };
    }
    for (const e of place(s, best.rot, best.x, best.y)) if (e.type === 'room') rooms[e.room] = (rooms[e.room] || 0) + 1;
  }
  if (!s.over) unfinished++;
  const kinds = new Set();
  for (const p of Object.values(s.pieces)) {
    kinds.add(p.kind);
    if (p.home) homes[p.home.kind] = (homes[p.home.kind] || 0) + 1;
    if (p.done && p.kind !== 'stairs') built[PIECES[p.kind].room] = (built[PIECES[p.kind].room] || 0) + 1;
  }
  for (const k of kinds) laid[k] = (laid[k] || 0) + 1;
  for (const [k, v] of Object.entries(rooms)) finished[k] = (finished[k] || 0) + v;
  const { academies = 0, societies = 0, mobs = 0 } = s.stats;
  const line = { turns: s.turn, placed: s.stats.placed, score: s.score, discards: s.stats.discarded, depth: s.maxDepth, rooms: s.stats.rooms, treasure: s.stats.treasure, charters: s.stats.charters, academies, societies, mobs };
  for (const [k, v] of Object.entries(line)) sum[k] += v;
  if (!quiet) console.log(`seed ${seed}: ${Object.entries(line).map(([k, v]) => `${k} ${v}`).join(' ')}`, JSON.stringify(rooms));
}
const G = seeds.length;
console.log(`${G} games${unfinished ? `, ${unfinished} NOT OVER after 1000 moves` : ', every one over'}`);
console.log('mean', Object.entries(sum).map(([k, v]) => `${k} ${(v / G).toFixed(1)}`).join(' '));
const pct = (v) => `${Math.round((100 * (v || 0)) / G)}%`;
console.log('laid in (share of games):', BAG.map((b) => `${b.kind} ${pct(laid[b.kind])}`).join(', '));
console.log('finished per game:', Object.entries(finished).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / G).toFixed(2)}`).join(', '));
console.log('homes filled per game:', Object.entries(homes).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / G).toFixed(2)}${built[k] ? ` (of ${(built[k] / G).toFixed(2)} finished)` : ''}`).join(', '));
