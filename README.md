# OpenDelve

A calm dungeon-digging game for the browser. Starting from the stairs down, you lay corridors
and rooms one piece at a time, door against door, and dig as deep as your pieces allow.

**Play:** https://sirmmo.github.io/opendelve/

## Install it

OpenDelve installs as an app, in its own window with its own icon: in Chrome or Edge (Android,
Windows, macOS, Linux) choose *Install the app* in the menu (or on the first help sheet), or the
browser's install icon; on an iPhone or iPad, open it in Safari and tap Share › Add to Home Screen.
Once it has loaded it plays offline, all of it: digging, walking, adventures, the sandbox and map
import and export. A new version is picked up on the next start with a connection.

A sibling of [OpenDorf](https://github.com/sirmmo/opendorf): the same seeded, pure rules
engine and three.js view, on a square grid with pieces that cover several cells.

## How it plays

1. **Dig from the stairs.** Lay each piece against an open doorway (the glowing squares).
   Doors must meet doors and walls must meet walls. Rooms are bigger than corridors
   (3×3, 5×3 and 5×5 cells), so the same spot can often take a piece in several ways: turning
   cycles through every way the piece fits there. You can't seal the last open doorway while
   pieces remain.
2. **Finish rooms.** When every door of a room leads somewhere, it gets furnished:
   storeroom, guardroom, armoury, crypt or great hall, or one of the rooms below (*More
   rooms*). Rooms finished at depth 9 or deeper also hold treasure, behind barred gates.
3. **Ancient rooms.** Some rooms are found already in ruins, dressed from the moment they are
   laid: the *lost library* (5×3, open at both ends, shelves along its long walls), the
   *shrine* (a 3×3 corner room with a statue) and the *fallen gallery* (5×3, open on all
   sides, broken columns under a standing arch). Finished, they give up their finds (candles,
   pots, skulls) and, deep enough, treasure like any room. Two combinations found societies of
   scholars, announced like rooms and quests (a step is one door from piece to piece; a room
   joins at most one of each):
   - **Academy:** a finished lost library and a finished shrine at most 3 steps apart.
     +15 glory and +1 piece.
   - **Archaeological Society:** a finished fallen gallery with a finished lost library and a
     finished crypt (the dig) each at most 3 steps from it. +22 glory and +2 pieces, and from
     then on every treasure found is worth 6 more.
4. **Monster homes.** Some rooms are homes, and their monsters move in once what they need
   is near (at most 3 steps, a step being one door from piece to piece), each worth glory and
   pieces:
   - **Ossuary** (stone, 3×3): 3 skeletons, once a crypt or a storeroom is near.
   - **Burial pit** (cave, 3×3, two doors): 3 zombies, with a storeroom near and a crypt or a
     filled ossuary.
   - **Coffin hall** (stone, 5×3): a vampire, with a treasure room or a vault near and a filled
     ossuary or burial pit.
   - **Orc warren** (cave, 5×5): 4 orcs, with a **mushroom grove** (cave, 3×3: giant mushrooms,
     their food) or a kitchen, and an armoury, guardroom, barracks or forge near.
   - **Prison** (stone, 5×3): its gaoler (the Graveyard Kit's keeper), once a guardroom or a
     barracks is near.
   - **Haunts:** a finished ancient room from depth 6 down, with no filled home within 2 steps,
     is haunted by 2 ghosts, who like the quiet.

   Orcs and the dead won't settle within 2 steps of each other's homes, and the dead and the
   ghosts not within 2 steps of a finished chapel (hallowed ground): a home waits until it can
   fill, and a filled home never empties. Quests may ask you to house monsters, or orcs.
5. **Delve deep.** A piece's depth is how many doors you pass from the stairs to reach it.
   Every new depth is worth glory, and doors joining two pieces of the same style (stone or
   cave) are worth more than mixed ones.
6. **Quests** set three goals at a time (reach depth 12, finish a crypt, open a cavern of six
   pieces, found an Academy, finish a kitchen, a feasting hall or a mine…).
7. **Pieces run out.** You start with 45; finished rooms and quests bring more. When the last
   piece is laid, the delve is over.

Glory per piece: +2 for each door joined (+3 if both pieces are the same style), +3 for each
new level of depth. Rooms, treasure, Academies, Societies and quests add their own.

## More rooms

Eleven more rooms come out of the bag, each furnished when finished. Five have shapes the kits'
rooms don't: they are built (`built` in `js/pieces.js`) from the kits' own templates, floor
tiles, wall panels, rounded corners and pillars, cell by cell as Kenney's rooms are made, so
they look like the rest; the others use the kits' rooms. Their furniture is laid out in
`js/rooms.js`, pure like the ruins, and the tests check that every item stands on the floor,
out of the doorways and clear of everything else.

| Room | Shape | Style | Furnished with | Glory | Its part |
| --- | --- | --- | --- | --- | --- |
| Kitchen | L, 5×5 less a 2×2 corner, 3 doors (built) | both | a hearth, larder shelves, a table of food, stools, a keg, barrels, crates | 10, +1 piece | feeds an orc warren as a grove does; a meal in an adventure (+3 hearts) |
| Feasting hall | 7×5, 4 doors (built) | both | four long tables with benches, columns, pennants, barrels | 18, +2 | the biggest room; quests ask for one |
| Barracks | 7×3, open at both ends (built) | both | bunks, a weapons rack, spears, a table, a chest | 12, +1 | arms an orc warren; a prison's gaoler wants one near |
| Forge | 3×3, 4 doors | both | an anvil, a furnace, a quenching barrel, a workbench | 8, +1 | arms an orc warren |
| Prison | 5×3, open at both ends | stone | cells behind iron bars either side, beds, buckets, the gaoler's table | 8, +1 | a monster home: the gaoler |
| Vault | 3×3, one door (built) | stone | chests, crates, a trunk, spilt coins | 8, +1 | finished as it is laid (it can't take the last way on); counts as treasure for a vampire; gold in an adventure (+10) |
| Chapel | 5×3, doors west and south (built) | stone | an altar under a cross, candles, two rows of pews | 10, +1 | hallowed: the dead and ghosts won't settle within 2 steps; no monster waits there in an adventure |
| Underground lake | 5×5, 4 doors (built) | cave | a pool with lily pads, rocks, a campfire, logs | 14, +1 | its water goes into One Page Dungeon maps; a drink in an adventure (+2 hearts) |
| Crystal grotto | 3×3, a corner room | cave | glowing crystals | 10, +1 | a ghost in an adventure |
| Mine | 7×3, 3 doors (built) | cave | rails down the middle, an ore cart, timber props, picks, gold ore | 8, +2 pieces | timber for the diggers; quests ask for one; tap it, finished, to work it in Argentiera (below) |
| Chasm | 5×3, open at both ends (built) | cave | a drop across the middle with a wooden bridge, rocks, torches | 8, +1 | only the bridge crosses it, walking |

The kits' wide corridors are still left out: they are two cells wide, so their narrow ends sit
half a cell off the grid that everything else shares.

**A deeper shift.** Click (or tap) a finished mine: *Work the deeper seam in Argentiera ↗* opens
[Argentiera](https://ingmmo.com/argentiera/), a mine-manager on ingmmo.com, in a new tab, as a
fantasy-flavoured mine (dwarven halls, glowing crystals) kept in its own save slot there:
`?from=opendelve&seed=<dungeon seed>-<x>-<y>&name=Mine (x, y)&depth=<the room's depth>&back=…`,
where `x`, `y` is the room's grid cell (`piece.x`, `piece.y`), so the same mine always opens the
same seam, and a deeper room a deeper mine. On Wavedash (another site) it opens on ingmmo.com all
the same, without the way back: come back to the tab. `mineOf` and `mineLink` in `js/rules.js`.

**Sandbox.** Menu → *Sandbox (choose every piece)* starts a dungeon with no bag: you pick each
piece from a tray of every kind (corridors, corners, junctions, crossings, dead ends and each
room), in stone or cave, then lay and turn it as usual. Pieces never run out and the delve never
ends; doors, depth, rooms, treasure, glory and quests work as in the normal game, and undo still
works. The sandbox has its own save, so it never overwrites your delve: *Back to the delve* and
*Continue the sandbox* switch between them (`?mode=sandbox` opens it). A One Page Dungeon map
imported while in the sandbox becomes a sandbox too.

**Adventure.** Menu → *New adventure* (or *Today's adventure*, or *Adventure in this dungeon*,
also on the end screen) digs a dungeon of about 60 pieces from a seed, or takes your delve, and
puts you at the foot of its stairs in the dark: each room appears as you walk into it, with the
rooms through its doors. Its monsters live where they would: every home's residents (a prison
its gaoler), skeletons and zombies in crypts and stone halls, orcs in caves, armouries and mines,
ghosts in ancient rooms and crystal grottoes, something prowling a corridor now and then, a
vampire guarding a deep treasure; chapels and the first rooms past the stairs are quiet. They notice you when you come near, follow you round corners and
through doors, and strike when they reach you. You have 10 hearts and a sword (`Space`, a
click, or the sword button on a touch screen; it turns to the nearest monster). Monsters drop
gold; each treasure room's chest gives 25 gold and every heart back, a mushroom grove 4
hearts, a kitchen 3 and a lake 2, once each, and a vault 10 gold. Slay every monster to clear the dungeon. Climb the stairs to leave: the adventure
saves apart from your delve, and *Continue the adventure* takes you back where you were.

**Walk the dungeon.** The walking figure at the top right (or `V`, or *Walk the dungeon* when
the delve is over) puts an adventurer at the foot of the stairs, with a torch and a camera that
follows. Walk anywhere you dug: through joined doors, around the columns, tables and ruins, into
the treasure rooms, whose bars lift as you come up to them. A label names the room you are in
and its depth. Climb back up the stairs (or press `Esc`) to dig again.

Every dungeon has a seed; the same seed always deals the same pieces. Share one from the menu,
or play *Today's dungeon*. The game saves after every move, and the last move can be undone.

## One Page Dungeon maps

OpenDelve reads and writes the JSON of watabou's
[One Page Dungeon](https://watabou.github.io/one-page-dungeon/) generator.

- **Import:** make a map there, press `J` to save its JSON, then use menu → *Import a One Page
  Dungeon map…* (or drop the file on the page). The map becomes the start of a new delve: its
  rooms, corridors, doors (by type: arch, portcullis, stairs, secret…), columns, title, story and
  numbered notes are all shown. You dig on from its entrance, and any piece with a door laid
  against one of its old walls breaks through. Doors leading from the ruins count for depth like
  any other.
- **Export:** menu → *Export as One Page Dungeon JSON* (also on the end screen) writes the delve
  in the same format: `rects` for every piece (an L-shaped kitchen as two), `doors` into rooms
  (arches for caves, a portcullis for treasure rooms, bars for vaults, stairs for the
  entrance), `notes` for finished rooms (naming the Academy or Society a room belongs to and who
  lives there), `columns` for halls, crypts, feasting halls and the columns still standing in
  fallen galleries, `water` for the pools of underground lakes (a cell each), and the deepest
  finished room as the `ending`. Water in an imported map is drawn too. An imported map exports with
  all its original rects, doors and notes, plus whatever was dug.

The format has no walls of its own: floor is the union of the rects, so pieces that touch
wall-to-wall look joined in tools that read it.

## Map export (GeoJSON)

Menu → *Download map (GeoJSON)* saves the dungeon as a GeoJSON FeatureCollection. Each feature
has a `layer` property: `dungeon` (outline), `area` (merged stone, cave and ruin parts), `piece`
(every piece, with `kind`, `room`, `finished`, `treasure`, `depth`, and the number of the
`academy` and `society` it belongs to), `passage` (lines through
every doorway), `door`, `entrance`, `note` and `column` (points). The grid's (0, 0) sits at
longitude/latitude 0, 0 with 1.5 m (5 ft) cells; open the game with `?origin=lon,lat` to place it
elsewhere.

## Controls

| | Mouse and keyboard | Touch |
| --- | --- | --- |
| Lay a piece | click a glowing square | tap a square, then tap it again (or *Place*) |
| Next way it fits | `R` / right click (`Shift+R` back) | ⟲ ⟳ |
| Move the view | drag, or `WASD` / arrows | drag |
| Rotate the view | right drag, `Q` / `E` | twist with two fingers |
| Zoom | wheel, `+` / `-` | pinch |
| Undo, discard, center | `Z`, `X`, `C` | ↶ and crosshair buttons, *Discard* |
| Sandbox: choose a piece | click it in the tray, `[` / `]` | tap it in the tray (swipe to see more) |
| Sandbox: stone or cave | `T`, *Stone* / *Cave* | *Stone* / *Cave* |
| Walk the dungeon | walking figure, `V` | walking figure |
| Walk, run | `WASD` / arrows, hold `Shift` to run | a thumb anywhere: push further to run |
| Turn the view while walking | drag, `Q` / `E`; wheel to zoom | two fingers: twist and pinch |
| Stop walking | up the stairs, `Esc`, `V`, *Back to digging* | up the stairs, *Back to digging* |

## Development

Plain HTML, CSS and JavaScript modules. No build step and no dependencies at runtime.

```sh
python3 -m http.server 8000      # then open http://localhost:8000
npm test                          # rules, rooms, homes, adventures, walking, map import/export tests (Node 20+)
OPD_SAMPLE=map.json npm test      # also check a real One Page Dungeon export
node tools/balance.mjs 1 2 3      # greedy games per seed: length, score, rooms
node tools/balance.mjs --n 40     # 40 seeds: means, how often each piece is laid, rooms and homes per game
```

| Path | What |
| --- | --- |
| `js/pieces.js` | Pieces (size, doors, model), the bag, room types, rewards, Academies and Societies |
| `js/ruins.js` | How the ancient rooms are dressed with ruins: pure and seeded, so tests check every item stays on the floor and out of the doors |
| `js/rooms.js` | How the eleven newer rooms are furnished, where their hoards and residents stand, the lake's water and the feasting hall's columns: pure and seeded, tested like the ruins |
| `js/rules.js` | The game: pure, seeded and JSON-serialisable (`newGame`, `legalSpots`, `place`, `preview`; `choose` in a sandbox) |
| `js/view.js` | three.js dungeon, gates, room furniture, the built rooms (from the kits' templates), repainting foreign models, ghost piece, hand and tray thumbnails |
| `js/opd.js` | One Page Dungeon JSON import and export |
| `js/geojson.js`, `js/geo.js` | GeoJSON export: projection and merging cells into outlines |
| `js/walk.js` | Walking, the pure part: which sides of each cell lead on (joined doors), where a walk starts, the stairs' ramp |
| `js/walker.js` | Walking in 3D: a top-down height map of the laid pieces (drawn once on the GPU) for what is in the way, the animated adventurer, the follow camera, the lifting bars |
| `js/adventure.js` | Adventures, the pure part: digging one from a seed, who lives where, the hearts, reach and speed of everyone |
| `js/fight.js` | Adventures in 3D: the monsters (animated, chasing along a distance map of the floor), the sword, chests and groves, the dark over unseen rooms |
| `js/main.js` | Input, HUD, sandbox tray, walking and adventure controls, saving, undo, file import and downloads |
| `manifest.webmanifest`, `sw.js`, `icons/`, `js/install.js` | Installing as an app and playing offline: the service worker caches the game (code network first, models cache first), registered only in the top window over http(s); the Pages workflow stamps it with the commit, and the Wavedash and itch.io builds leave it out |
| `tools/ports.py` | Measures each Kenney piece's footprint and doors from its mesh (`tools/glb.py` reads GLB) |
| `models/` | The models the game uses: Kenney's `dungeon/` and `cave/` (rooms, corridors, gates (the prison's bars and cell doors are parts of them) and the templates the built rooms are made of), `props/` and `graveyard/` (the monsters, coffins, graves, pews, an altar, a cross), each with its texture, `nature/` (mushrooms, a campfire, logs, rocks, lily pads, a bridge; plain colours), `survival/` (anvil, workbench, hearth, barrels), `train/` (rails and an ore cart) and `crystal/`; KayKit's `treasure/` (treasure, beds, a keg) and `kaykit/` (tables, benches, bunks, kegs, shelves, chests, pennants…; KayKit's `banner_*` files, like Mini Dungeon's `banner.glb`, are renamed `pennant_*`, as ad blockers hide anything called a banner), repainted in the Kenney palette at load; and Quaternius' `ruins/` (GLB, material colours, repainted in the Kenney palette at load) |

The modular kits' wide corridors sit half a cell off the grid that rooms and narrow corridors
share, so they are left out.

## Credits

- 3D models by [Kenney](https://kenney.nl), CC0: Modular Dungeon Kit and Modular Cave Kit (with
  their templates), Mini Dungeon, Graveyard Kit (the skeleton, zombie, ghost, vampire and
  keeper, coffins, graves, pews, altars, a cross), Nature Kit (mushrooms, the
  campfire, logs, rocks, lily pads, a bridge), Survival Kit (anvil, workbench, hearth, barrel,
  bucket), Train Kit (rails, an ore cart) and Tower Defense Kit (crystals). Licences in each
  folder of `models/`.
- Treasure (gold chests, the mimic, coin stacks, gold keys and ore), beds, kegs, tables, benches,
  bunks, shelves, chests, crates, pennants and more from the KayKit Dungeon Pack by
  [Kay Lousberg](https://www.kaylousberg.com), CC0 (`models/kaykit/License.txt`).
- Ruins (columns, the arch, statues, bookcases, pots, candles, bricks, the skull) from the
  Ultimate Modular Ruins Pack by [Quaternius](https://quaternius.com), CC0
  (`models/ruins/License.txt`).
- [three.js](https://threejs.org), MIT (`vendor/three-LICENSE.txt`).
- Fonts: Cinzel and Fredoka from Google Fonts (OFL).

## License

Code: GPL-3.0, see `LICENSE`. Models: CC0.

## Publishing on Wavedash

OpenDelve is published on [Wavedash](https://wavedash.com) ([docs](https://docs.wavedash.com)) from
`wavedash.toml`, at the root.

1. **Create the game** in the Wavedash Developer Portal, or with the CLI (`curl -fsSL
   https://wavedash.com/cli/install.sh | sh`, `wavedash auth login`, then `wavedash project create
   --title "OpenDelve" --team-id <TEAM_ID>`).
2. **Set its id**: `game_id` in `wavedash.toml`, or, to keep it out of the repository,
   `WAVEDASH_GAME_ID_OPENDELVE` (or `WAVEDASH_GAME_ID`) in the environment, and the repository
   variable `WAVEDASH_GAME_ID_OPENDELVE` (Settings › Secrets and variables › Actions › Variables).
3. **Upload a build**: `sh tools/wavedash.sh` assembles the site into `_wavedash/` the way the Pages
   workflow does (no tests or tools) and, with the CLI on `PATH` and `WAVEDASH_TOKEN` set, runs
   `wavedash build push`. Without the CLI (or with `WAVEDASH_DRY_RUN=1`) it only says what it would
   push. On GitHub: Actions › Wavedash › Run workflow, with the secret `WAVEDASH_TOKEN`.
4. **Publish it**: `wavedash publish <BUILD_ID>` (the id `build push` printed), or in the Developer
   Portal.

On Wavedash the game stays behind Wavedash's loading screen until it calls `Wavedash.init()`:
`js/main.js` does it through `js/wavedash.js` when the dungeon has loaded (the loading bar also
feeds Wavedash's), or when loading fails, to show the error. Elsewhere (GitHub Pages, a local
server) there is no `Wavedash` object and the calls do nothing.

## Publishing on itch.io

The same builds go to [itch.io](https://itch.io) with
[butler](https://itch.io/docs/butler/), each to its own page as an HTML5 build: `opendelve` at https://sirmmo.itch.io/opendelve.
`sh tools/itch.sh [game]` builds them as for Wavedash and runs `butler push <build>
sirmmo/<page>:html5`; without butler, or with `ITCH_DRY_RUN=1`, it only says what it would push.
In CI, Actions > Itch > Run workflow does the same, with the repository secret `BUTLER_API_KEY`
(an API key from https://itch.io/user/settings/api-keys). Each page must exist on itch.io before
its first push (Dashboard > Create new project, kind HTML); after the first upload, tick "This
file will be played in the browser" on it once.

