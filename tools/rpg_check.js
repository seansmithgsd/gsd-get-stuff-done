// node tools/rpg_check.js — validates the RPG world: every quest step reachable only with the right vehicle/flag
const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = { console, Math, module: {} }; vm.createContext(ctx);
const dir = path.join(__dirname, '..', 'rpg');
vm.runInContext(fs.readFileSync(path.join(dir, 'data.js'), 'utf8') + '\n' + fs.readFileSync(path.join(dir, 'world.js'), 'utf8') + '\nthis.W={WW,WH,LOCS,buildWorld,canEnter,buildFloor,DUNGEONS,bfs,buildTown,buildCastle};', ctx);
const { WW, WH, LOCS, buildWorld, canEnter, buildFloor, DUNGEONS, bfs } = ctx.W;
const { G, docks } = buildWorld();
if (process.argv[2] === 'map') { console.log(G.map(r => r.join('')).join('\n')); }
const key = (x, y) => y * WW + x;
function flood(starts, mode, flags, links = []) {
  const seen = new Set(), q = [];
  for (const [x, y] of starts) { seen.add(key(x, y)); q.push([x, y]); }
  while (q.length) {
    const [x, y] = q.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= WW || ny >= WH) continue;
      const k = key(nx, ny); if (seen.has(k)) continue;
      if (!canEnter(G[ny][nx], mode, flags)) continue;
      seen.add(k); q.push([nx, ny]);
    }
    for (const [a, b] of links) if (x === a[0] && y === a[1] && !seen.has(key(b[0], b[1]))) { seen.add(key(b[0], b[1])); q.push(b); }
  }
  return seen;
}
function reach(flags) {
  const footMode = flags.canoe ? 'canoe' : 'foot';
  const links = flags.giant ? [[[LOCS.titanS.x, LOCS.titanS.y], [LOCS.titanN.x, LOCS.titanN.y]], [[LOCS.titanN.x, LOCS.titanN.y], [LOCS.titanS.x, LOCS.titanS.y]]] : [];
  let starts = [[LOCS.aldenmoor.x, LOCS.aldenmoor.y]];
  if (flags.air) for (let y = 0; y < WH; y++) for (let x = 0; x < WW; x++) if ('gd'.includes(G[y][x])) starts.push([x, y]);
  let foot = flood(starts, footMode, flags, links);
  if (flags.ship) {
    for (let it = 0; it < 4; it++) {
      const sea = flood([docks.halyard], 'ship', flags);
      const ds = Object.values(docks).filter(([x, y]) => sea.has(key(x, y)) && (it > 0 || true));
      foot = flood(starts.concat(ds), footMode, flags, links);
    }
  }
  return foot;
}
const has = (set, id) => set.has(key(LOCS[id].x, LOCS[id].y));
const stages = [
  ['start', {}, ['castle', 'shrine'], ['halyard', 'witch']],
  ['bridge', { bridge: 1 }, ['halyard', 'witch'], ['sylvan', 'grevmoor']],
  ['ship', { bridge: 1, ship: 1 }, ['sylvan', 'marsh', 'keep', 'hammerdeep', 'lunaris'], ['grevmoor', 'earth', 'titanS', 'volcano', 'icecave', 'summon']],
  ['canal', { bridge: 1, ship: 1, canal: 1 }, ['grevmoor', 'earth', 'titanS'], ['sage', 'titanN', 'volcano']],
  ['giant', { bridge: 1, ship: 1, canal: 1, giant: 1 }, ['sage', 'titanN'], ['volcano', 'icecave', 'summon']],
  ['canoe', { bridge: 1, ship: 1, canal: 1, giant: 1, canoe: 1 }, ['volcano', 'icecave', 'summon'], ['spire', 'tidewick', 'frostvale', 'skyhold', 'dragonking', 'caravan', 'mirage', 'falls', 'spring']],
  ['air', { bridge: 1, ship: 1, canal: 1, giant: 1, canoe: 1, air: 1 }, ['spire', 'tidewick', 'frostvale', 'skyhold', 'dragonking', 'caravan', 'mirage', 'falls', 'spring'], []],
];
let bad = 0;
for (const [n, f, must, mustNot] of stages) {
  const R = reach(f);
  for (const id of must) if (!has(R, id)) { console.log(`FAIL ${n}: cannot reach ${id}`); bad++; }
  for (const id of mustNot) if (has(R, id)) { console.log(`FAIL ${n}: reaches ${id} too early`); bad++; }
}
// dungeons: every floor has up stairs reachable to down/boss/npc
for (const d in DUNGEONS) DUNGEONS[d].floors.forEach((F, i) => {
  const fl = buildFloor(d, i), dist = bfs(fl.M.map(r => r.map(c => c === '=' ? '.' : c)), fl.up[0], fl.up[1]);
  const at = (x, y) => dist[y * fl.W + x] < 1e9;
  if (fl.down && !at(...fl.down)) { console.log(`FAIL ${d}/${i}: down unreachable`); bad++; }
  for (const m of fl.markers) if (!at(m.x, m.y)) { console.log(`FAIL ${d}/${i}: marker ${m.id} unreachable`); bad++; }
  if (fl.markers.some(m => m.x === fl.up[0] && m.y === fl.up[1])) { console.log(`FAIL ${d}/${i}: marker on up stairs`); bad++; }
  if (fl.down && fl.down[0] === fl.up[0] && fl.down[1] === fl.up[1]) { console.log(`FAIL ${d}/${i}: down on up`); bad++; }
  if (F.down && !fl.down) { console.log(`FAIL ${d}/${i}: no down stairs`); bad++; }
  if (fl.markers.some((m, j) => fl.markers.some((o, k) => k !== j && o.x === m.x && o.y === m.y))) { console.log(`FAIL ${d}/${i}: markers overlap`); bad++; }
  if ((F.chests || []).length !== Object.keys(fl.chests).length) { console.log(`FAIL ${d}/${i}: chests ${Object.keys(fl.chests).length}/${F.chests.length}`); bad++; }
  for (const k in fl.chests) { const [x, y] = k.split(',').map(Number); if (!at(x, y)) { console.log(`FAIL ${d}/${i}: chest unreachable`); bad++; } }
});
console.log(bad ? `${bad} problems` : 'ALL CHECKS PASS');
process.exit(bad ? 1 : 0);
