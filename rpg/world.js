'use strict';
/* World map, towns, houses and dungeons. Pure data + generators (no DOM) so tools/rpg_check.js can validate progression in node. */
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function h2(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y, sc, s) {
  const fx = x / sc, fy = y / sc, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
  const a = h2(x0, y0, s), b = h2(x0 + 1, y0, s), c = h2(x0, y0 + 1, s), d = h2(x0 + 1, y0 + 1, s);
  const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

/* ---------------- world map ---------------- */
// ~ ocean  g grass  f forest  m mountain  d desert  s swamp  r river/lake  b bridge  B bridge (after rescue)  D dock  c canal (opens after blast)
// T town  C castle  K dark keep  V cave  W tower  S shrine  O volcano  A summon circle  U undersea spring  F waterfall  Y caravan
const WW = 96, WH = 72;
const LOCS = {
  aldenmoor: { n: 'Aldenmoor', tile: 'T', x: 45, y: 47, kind: 'town', shop: 'aldenmoor' },
  castle: { n: 'Aldenmoor Castle', tile: 'C', x: 45, y: 44, kind: 'castle' },
  shrine: { n: 'Shrine of the Fallen', tile: 'S', x: 36, y: 46, kind: 'dungeon' },
  halyard: { n: 'Port Halyard', tile: 'T', x: 56, y: 29, kind: 'town', shop: 'halyard' },
  witch: { n: "Wenna's Cave", tile: 'V', x: 39, y: 27, kind: 'house' },
  sylvan: { n: 'Sylvanreach', tile: 'T', x: 44, y: 61, kind: 'town', shop: 'sylvan' },
  marsh: { n: 'Mirewater Cave', tile: 'V', x: 30, y: 63, kind: 'dungeon' },
  keep: { n: 'Duskhold Keep', tile: 'K', x: 52, y: 63, kind: 'dungeon' },
  hammerdeep: { n: 'Hammerdeep', tile: 'V', x: 25, y: 40, kind: 'house' },
  grevmoor: { n: 'Grevmoor', tile: 'T', x: 19, y: 30, kind: 'town', shop: 'grevmoor' },
  earth: { n: 'Rotroot Cavern', tile: 'V', x: 20, y: 35, kind: 'dungeon' },
  titanS: { n: 'Giant\'s Tunnel', tile: 'V', x: 15, y: 26, kind: 'dungeon', dun: 'titan', at: 'up' },
  titanN: { n: 'Giant\'s Tunnel', tile: 'V', x: 17, y: 18, kind: 'dungeon', dun: 'titan', at: 'down' },
  sage: { n: "Oskar's Grotto", tile: 'V', x: 13, y: 17, kind: 'house' },
  lunaris: { n: 'Lunaris', tile: 'T', x: 67, y: 47, kind: 'town', shop: 'lunaris' },
  volcano: { n: 'Embercrag', tile: 'O', x: 85, y: 54, kind: 'dungeon' },
  icecave: { n: 'Rimehollow', tile: 'V', x: 86, y: 38, kind: 'dungeon' },
  summon: { n: 'Ashen Sands', tile: 'A', x: 71, y: 54, kind: 'special' },
  caravan: { n: 'Desert Caravan', tile: 'Y', x: 88, y: 66, kind: 'house', shop: 'caravan' },
  spire: { n: 'Spire of Proof', tile: 'W', x: 81, y: 11, kind: 'dungeon' },
  dragonking: { n: 'Aurelion\'s Roost', tile: 'V', x: 64, y: 24, kind: 'house' },
  frostvale: { n: 'Frostvale', tile: 'T', x: 88, y: 7, kind: 'town', shop: 'frostvale' },
  tidewick: { n: 'Tidewick', tile: 'T', x: 59, y: 13, kind: 'town', shop: 'tidewick' },
  spring: { n: 'Undersea Spring', tile: 'U', x: 58, y: 15, kind: 'special' },
  falls: { n: 'Veilfall Cave', tile: 'F', x: 61, y: 5, kind: 'dungeon' },
  skyhold: { n: 'Skyhold', tile: 'T', x: 10, y: 6, kind: 'town', shop: 'skyhold' },
  mirage: { n: 'Mirage Spire', tile: 'W', x: 70, y: 15, kind: 'dungeon' },
  // post-game: rises from the sea southeast of Aldenmoor after the credits (hidden until G.flags.done)
  colosseum: { n: 'Colosseum', tile: 'X', x: 56, y: 54, kind: 'house', hidden: 'done' },
};
// the colosseum island: 3x3 grass (airship can land) + a dock on the south side (ship can park)
const COLO_ISLAND = { x: 56, y: 54, dock: [56, 56] };
function coloIsland(x, y) { const I = COLO_ISLAND; return (Math.abs(x - I.x) <= 1 && Math.abs(y - I.y) <= 1) || (x === I.dock[0] && y === I.dock[1]); }
const REGIONS = [  // nearest seed decides the encounter table
  [45, 46, 'c1'], [37, 46, 'c1'], [52, 45, 'c1'], [47, 28, 'c1n'], [40, 62, 'c2'], [22, 44, 'c3'], [8, 22, 'c3'], [24, 18, 'c3'], [15, 31, 'bay'], [15, 17, 'bay'],
  [68, 46, 'c4'], [78, 40, 'c4'], [76, 56, 'c4'], [84, 53, 'fire'], [85, 38, 'ice'], [71, 54, 'desert'], [88, 66, 'desert'], [70, 15, 'desert'],
  [72, 12, 'north'], [60, 12, 'north'], [81, 11, 'spire'], [88, 7, 'north'], [64, 24, 'north'], [10, 6, 'north'],
];
const SEA_REGIONS = [[44, 38, 'sea1'], [30, 55, 'sea1'], [56, 52, 'sea1'], [40, 20, 'sea1'], [12, 32, 'sea2'], [2, 40, 'sea2'], [60, 40, 'sea2'], [80, 64, 'sea2'], [90, 26, 'sea2'], [30, 8, 'sea2']];

function buildWorld() {
  const G = []; for (let y = 0; y < WH; y++) G.push(new Array(WW).fill('~'));
  const inb = (x, y) => x >= 0 && y >= 0 && x < WW && y < WH;
  const set = (x, y, t) => { if (inb(x, y)) G[y][x] = t; };
  const get = (x, y) => inb(x, y) ? G[y][x] : '~';
  const blob = (cx, cy, rx, ry, t, rough = .22, s = 1) => {
    for (let y = Math.floor(cy - ry - 2); y <= cy + ry + 2; y++) for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++) {
      const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + (vnoise(x, y, 4, s) - .5) * rough * 2;
      if (d < 1 && x > 1 && y > 1 && x < WW - 2 && y < WH - 2) set(x, y, t);
    }
  };
  const ring = (cx, cy, rx, ry, th, inside) => {
    const inner = 1 - th / Math.min(rx, ry);
    for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
      const r = Math.sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2);
      if (r <= 1.0 && r >= inner) set(x, y, 'm'); else if (r < inner && inside) set(x, y, inside);
    }
  };
  const line = (x0, y0, x1, y1, t) => {   // 4-connected
    let x = x0, y = y0; set(x, y, t);
    while (x !== x1 || y !== y1) {
      const ex = Math.abs(x1 - x), ey = Math.abs(y1 - y);
      if (ex >= ey) x += Math.sign(x1 - x); else y += Math.sign(y1 - y);
      set(x, y, t);
    }
  };
  const dock = (x, y, dx, dy) => { let px = x, py = y; while (get(px + dx, py + dy) !== '~') { px += dx; py += dy; } set(px, py, 'D'); return [px, py]; };

  // continents
  blob(44, 45, 11, 8, 'g', .2, 2);                       // C1 start
  blob(47, 29, 12, 5, 'g', .2, 3);                       // C1 north (port)
  for (let x = 26; x < 64; x++) for (let y = 35; y <= 36; y++) set(x, y, '~');
  blob(40, 62, 15, 6, 'g', .2, 4);                       // C2 elves
  blob(16, 32, 12, 18, 'g', .2, 5);                      // C3 west
  blob(77, 46, 14, 13, 'g', .2, 6);                      // C4 east
  blob(88, 66, 5, 3, 'd', .1, 7);                        // caravan island
  blob(72, 12, 19, 8, 'g', .2, 8);                       // C5 north
  blob(64, 24, 3, 2, 'g', .05, 9);                       // dragon king isle
  blob(10, 6, 5, 3, 'g', .1, 10);                        // skyhold isle

  // forests and hills on open land (kept away from places)
  const near = (x, y, r) => Object.values(LOCS).some(l => Math.abs(l.x - x) <= r && Math.abs(l.y - y) <= r);
  for (let y = 0; y < WH; y++) for (let x = 0; x < WW; x++) {
    if (G[y][x] !== 'g') continue;
    const n = vnoise(x, y, 5, 11), m = vnoise(x, y, 3, 12);
    if (n > .64 && !near(x, y, 1)) G[y][x] = 'f';
    else if (m > .86 && !near(x, y, 3)) G[y][x] = 'm';
  }
  // keep land around a few places walkable
  for (const k of ['aldenmoor', 'castle', 'shrine', 'halyard', 'witch', 'sylvan', 'grevmoor', 'lunaris', 'tidewick', 'hammerdeep', 'earth', 'marsh', 'keep'])
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const l = LOCS[k], t = get(l.x + dx, l.y + dy); if (t === 'm' || t === 'f') set(l.x + dx, l.y + dy, 'g'); }
  blob(30, 63, 4, 2, 's', .1, 13);
  blob(70, 15, 5, 3, 'd', .1, 14);
  blob(44, 66, 4, 1.5, 'f', .1, 15);

  // C1 bridge
  set(46, 34, 'g'); set(46, 37, 'g'); set(46, 33, 'g'); set(46, 38, 'g'); set(46, 35, 'B'); set(46, 36, 'B');
  // C3: Grevmoor basin (mountain ring) with a bay and the canal out to the west sea; sage pocket to the north
  ring(15, 31, 9, 8, 2, 'g');
  blob(12, 32, 4, 3, '~', .05, 16);
  for (let x = 0; x <= 8; x++) set(x, 32, '~');
  set(7, 32, 'c'); set(7, 31, 'm'); set(7, 33, 'm'); set(8, 31, 'm'); set(8, 33, 'm');
  ring(15, 17, 6, 4, 1.5, 'g');
  // C4: Lunaris, central lake and rivers into three walled basins
  ring(84, 53, 5, 4, 2, 'g');
  ring(85, 38, 5, 4, 2, 'g');
  ring(71, 54, 5, 3.5, 2, 'd');
  blob(77, 45, 3, 2, 'r', .05, 17);
  line(69, 46, 75, 45, 'r');
  line(78, 46, 83, 52, 'r');
  line(79, 44, 84, 39, 'r');
  line(76, 47, 72, 53, 'r');
  // C5: walled spire and frostvale, waterfall river
  ring(81, 11, 5, 4, 2, 'g');
  ring(88, 7, 4, 3.5, 1.5, 'g');
  for (let y = 3; y <= 7; y++) for (let x = 59; x <= 63; x++) set(x, y, 'm');
  line(61, 12, 61, 6, 'r');
  // docks
  const docks = {};
  docks.halyard = dock(56, 29, 1, 0);
  docks.sylvan = dock(44, 60, 0, -1);
  docks.grevmoor = dock(18, 32, -1, 0);
  docks.hammerdeep = dock(25, 41, 1, 0);
  docks.lunaris = dock(66, 47, -1, 0);
  // colosseum island (shown in game only after the credits)
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) set(COLO_ISLAND.x + dx, COLO_ISLAND.y + dy, 'g');
  set(COLO_ISLAND.dock[0], COLO_ISLAND.dock[1], 'D'); docks.colosseum = COLO_ISLAND.dock.slice();
  // place location tiles last
  for (const k in LOCS) { const l = LOCS[k]; set(l.x, l.y, l.tile); }
  // waterfall sits in the mountains at the river head
  set(61, 5, 'F');
  return { G, docks };
}

// encounter table for a world tile
function worldTable(G, x, y) {
  const t = G[y][x];
  if (t === 'r') return 'river';
  const list = (t === '~' || t === 'D' || t === 'c') ? SEA_REGIONS : REGIONS;
  let best = null, bd = 1e9;
  for (const [sx, sy, id] of list) { const d = (sx - x) ** 2 + (sy - y) ** 2; if (d < bd) { bd = d; best = id; } }
  return best;
}

/* ---------------- passability ---------------- */
const FOOT = 'gfdsbDTCKVWSOAUYX';
// mode: foot / canoe (foot + rivers) / ship / air
function canEnter(t, mode, flags) {
  if (t === 'B') t = flags.bridge ? 'b' : '~';
  if (t === 'c') t = flags.canal ? '~' : 'm';
  if (mode === 'air') return true;
  if (mode === 'ship') return t === '~' || t === 'D';
  if (FOOT.includes(t)) return true;
  if (mode === 'canoe' && (t === 'r' || t === 'F')) return true;
  return false;
}

/* ---------------- towns and castles ---------------- */
// building shop types: w weapons, a armor, i items, wm white magic, bm black magic, inn
const SIGN = { w: 'WPN', a: 'ARM', i: 'ITM', wm: 'WHT', bm: 'BLK', inn: 'INN' };
function buildTown(locId) {
  const loc = LOCS[locId], shop = SHOPS[loc.shop];
  const W = 26, H = 20, M = [];
  for (let y = 0; y < H; y++) { const r = []; for (let x = 0; x < W; x++) r.push(','); M.push(r); }
  for (let x = 0; x < W; x++) { M[0][x] = 't'; M[H - 1][x] = 't'; }
  for (let y = 0; y < H; y++) { M[y][0] = 't'; M[y][W - 1] = 't'; }
  for (let x = 1; x < W - 1; x++) M[10][x] = '.';
  for (let y = 1; y < H - 1; y++) M[y][13] = '.';
  for (let x = 11; x <= 15; x++) M[H - 1][x] = '.';   // south gate
  M[10][0] = '.'; M[10][W - 1] = '.';
  M[6][13] = 'o';
  const types = ['w', 'a', 'i', 'wm', 'bm', 'inn'].filter(k => k === 'inn' ? shop.inn : shop[k] && shop[k].length);
  const slots = [[2, 2], [16, 2], [2, 12], [16, 12], [8, 2], [8, 12]];
  const doors = {};
  types.forEach((k, i) => {
    const [bx, by] = slots[i];
    for (let x = bx; x < bx + 5; x++) { M[by][x] = 'R'; M[by + 1][x] = 'R'; M[by + 2][x] = 'H'; M[by + 3][x] = 'H'; }
    const dx = bx + 2, dy = by + 3; M[dy][dx] = 'D'; doors[dx + ',' + dy] = k;
    for (let y = dy + 1; y < 10 && y > 0; y++) if (M[y][dx] === ',') M[y][dx] = '.';
    for (let y = dy + 1; y > 10 && y < H - 1; y--) { }
    if (dy + 1 < H - 1) M[dy + 1][dx] = '.';
    // connect door to main road
    if (by < 10) for (let y = dy + 1; y <= 10; y++) M[y][dx] = '.'; else for (let y = dy + 1; y < H - 1; y++) M[y][dx] = '.';
  });
  // decorations
  const r = rng(locId.length * 7919 + 3);
  for (let i = 0; i < 18; i++) { const x = 1 + Math.floor(r() * (W - 2)), y = 1 + Math.floor(r() * (H - 2)); if (M[y][x] === ',' && Math.abs(x - 13) > 1 && Math.abs(y - 10) > 1) M[y][x] = r() < .7 ? 't' : 'f'; }
  if (shop.inn) for (let x = 20; x <= 23; x++) { if (M[16][x] === ',') M[16][x] = 'w'; if (M[17][x] === ',') M[17][x] = 'w'; }
  return { kind: 'town', id: locId, W, H, M, doors, start: [13, H - 2], npcs: [], signs: SIGN };
}
function buildCastle() {
  const rows = [
    'KKKKKKKKKKKKKKKKKKKKKKKK',
    'Kkkkkkkk.KKKKKKK.kkkkkkK',
    'Kk$k$k$k.KkkkkkK.kkkbkkK',
    'Kkkkkkkk.KkkkkkK.kkkkkkK',
    'KkkkkkkkkKkkkkkKkkkkkkkK',
    'KKKKKKLKKKkkkkkKKKKkKKKK',
    'Kkkkkkkkkkkk|kkkkkkkkkkK',
    'Kkkkkkkkkkkk|kkkkkkkkkkK',
    'Kkkkkkkkkkkk|kkkkkkkkkkK',
    'KKKKKKKKKKKk|kKKKKKKKKKK',
    '..........Kk|kK.........',
    ',,,,,,,,,,Kk|kK,,,,,,,,,',
    ',,t,,,,t,,Kk|kK,,t,,,t,,',
    ',,,,,,,,,,,.|.,,,,,,,,,,',
    ',,,,,,,,,,,,.,,,,,,,,,,,',
  ];
  const M = rows.map((r, y) => r.split('').map(c => c === '.' && y < 10 ? 'k' : c));
  return { kind: 'castle', id: 'castle', W: 24, H: rows.length, M, doors: {}, start: [12, rows.length - 1], npcs: [],
    chests: { '2,2': 'key:powder', '4,2': 'hipotion', '6,2': 'gil:800' } };
}

/* ---------------- dungeons ---------------- */
// floor spec: cols rows table theme chests:[...] boss:{id,mon,...} guard:{...} (marker on the down stairs) npc:{...} lava
const DUNGEONS = {
  shrine: { n: 'Shrine of the Fallen', theme: 'crypt', floors: [{ cols: 3, rows: 2, table: 'shrine', chests: ['gil:150', 'potion', 'cap'], boss: { id: 'corvane', mon: [['corvane', 1]] }, altar: true }] },
  marsh: { n: 'Mirewater Cave', theme: 'marsh', floors: [{ cols: 3, rows: 3, table: 'marsh', chests: ['gil:400', 'antidote', 'chain'], down: 1 }, { cols: 3, rows: 2, table: 'marsh', chests: ['ironshield', 'hipotion'], boss: { id: 'bog', mon: [['bog', 1]] } }] },
  keep: { n: 'Duskhold Keep', theme: 'keep', floors: [{ cols: 3, rows: 3, table: 'keep', chests: ['gil:700', 'silverhelm', 'magestaff', 'cottage'], npc: { id: 'vaelis', kind: 'king' } }] },
  earth: { n: 'Rotroot Cavern', theme: 'earth', floors: [
    { cols: 3, rows: 3, table: 'earth', chests: ['gil:900', 'balm', 'hipotion'], down: 1 },
    { cols: 3, rows: 3, table: 'earth', chests: ['circlet', 'gil:1500'], boss: { id: 'baron', mon: [['baron', 1]] }, down: 1 },
    { cols: 3, rows: 3, table: 'earth', chests: ['hipotion', 'silvershield'], down: 1, seal: 'staff' },
    { cols: 2, rows: 2, table: 'earth', boss: { id: 'morthis', mon: [['morthis', 1]] } }] },
  titan: { n: "Giant's Tunnel", theme: 'cave', floors: [{ cols: 4, rows: 1, table: 'bay', down: 1, guard: { id: 'giant', npc: 'giant' }, exitDown: 'titanN' }] },
  volcano: { n: 'Embercrag', theme: 'fire', floors: [
    { cols: 3, rows: 3, table: 'fire', chests: ['gil:2500', 'flameshield'], down: 1, lava: .18 },
    { cols: 3, rows: 3, table: 'fire', chests: ['iceshield', 'lodge'], down: 1, lava: .22, guard: { id: 'rwyrm', mon: [['rwyrm', 1]] } },
    { cols: 2, rows: 2, table: 'fire', lava: .1, boss: { id: 'pyrrha', mon: [['pyrrha', 1]] } }] },
  icecave: { n: 'Rimehollow', theme: 'ice', floors: [{ cols: 3, rows: 3, table: 'ice', chests: ['frostsword', 'gil:3000'], down: 1 }, { cols: 3, rows: 2, table: 'ice', chests: ['sagerobe'], boss: { id: 'geye', mon: [['geye', 1]] } }] },
  spire: { n: 'Spire of Proof', theme: 'tower', floors: [{ cols: 3, rows: 3, table: 'spire', chests: ['dragonmail', 'xpotion'], down: 1 }, { cols: 3, rows: 2, table: 'spire', chests: ['gil:6000'], boss: { id: 'drake', mon: [['drake', 1], ['rzomb', 2]] } }] },
  sunken: { n: 'Sunken Shrine', theme: 'sunken', floors: [{ cols: 3, rows: 3, table: 'sunken', chests: ['key:cipher', 'ribbon', 'gil:8000', 'aegisshield'], down: 1 }, { cols: 3, rows: 2, table: 'sunken', chests: ['ribbon', 'lodge'], boss: { id: 'krovath', mon: [['krovath', 1]] } }] },
  falls: { n: 'Veilfall Cave', theme: 'cave', floors: [{ cols: 3, rows: 2, table: 'falls', chests: ['kagero', 'ribbon'], npc: { id: 'robot', kind: 'robot' } }] },
  mirage: { n: 'Mirage Spire', theme: 'tower', floors: [
    { cols: 3, rows: 3, table: 'mirage', chests: ['diamondplate', 'xpotion'], down: 1 },
    { cols: 3, rows: 3, table: 'mirage', chests: ['gil:12000', 'feather'], down: 1, guard: { id: 'bwyrm', mon: [['bwyrm', 1]] } },
    { cols: 2, rows: 1, table: 'mirage', npc: { id: 'rift', kind: 'warp' } }] },
  sky: { n: 'Sky Citadel', theme: 'sky', floors: [{ cols: 3, rows: 3, table: 'sky', chests: ['key:starsteel', 'ribbon', 'gil:15000'], down: 1 }, { cols: 3, rows: 2, table: 'sky', chests: ['xpotion'], boss: { id: 'zephyrax', mon: [['zephyrax', 1]] } }] },
  past: { n: 'Temple of the Past', theme: 'void', floors: [
    { cols: 3, rows: 2, table: 'past', chests: ['xpotion'], down: 1, guard: { id: 'p_morthis', mon: [['morthis', 1]], refight: 1 } },
    { cols: 3, rows: 2, table: 'past', chests: ['lodge'], down: 1, guard: { id: 'p_pyrrha', mon: [['pyrrha', 1]], refight: 1 } },
    { cols: 3, rows: 2, table: 'past', chests: ['xpotion'], down: 1, guard: { id: 'p_krovath', mon: [['krovath', 1]], refight: 1 } },
    { cols: 3, rows: 2, table: 'past', chests: ['feather'], down: 1, guard: { id: 'p_zephyrax', mon: [['zephyrax', 1]], refight: 1 } },
    { cols: 1, rows: 1, table: null, boss: { id: 'nullith', mon: [['nullith', 1]] } }] },
};
const DUN_CACHE = {};
function buildFloor(dunId, fi) {
  const key = dunId + ':' + fi; if (DUN_CACHE[key]) return DUN_CACHE[key];
  const D = DUNGEONS[dunId], F = D.floors[fi];
  const r = rng((dunId.charCodeAt(0) * 131 + dunId.length * 977 + fi * 7717) * 2654435761);
  const CW = 9, CH = 8, cols = F.cols, rows = F.rows, W = cols * CW + 1, H = rows * CH + 1;
  const M = []; for (let y = 0; y < H; y++) M.push(new Array(W).fill('#'));
  const rooms = [];
  for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) {
    const big = cols * rows === 1;
    const rw = big ? CW - 2 : 3 + Math.floor(r() * (CW - 5)), rh = big ? CH - 2 : 3 + Math.floor(r() * (CH - 5));
    const rx = cx * CW + 1 + Math.floor(r() * (CW - rw - 1)), ry = cy * CH + 1 + Math.floor(r() * (CH - rh - 1));
    for (let y = ry; y < ry + rh; y++) for (let x = rx; x < rx + rw; x++) M[y][x] = '.';
    rooms.push({ cx, cy, x: rx, y: ry, w: rw, h: rh, mx: rx + Math.floor(rw / 2), my: ry + Math.floor(rh / 2) });
  }
  const idx = (cx, cy) => cy * cols + cx;
  // spanning tree (random DFS) + a few loops
  const seen = new Set([0]), stack = [0], edges = [];
  while (stack.length) {
    const c = stack[stack.length - 1], cx = c % cols, cy = Math.floor(c / cols);
    const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [cx + dx, cy + dy]).filter(([x, y]) => x >= 0 && y >= 0 && x < cols && y < rows && !seen.has(idx(x, y)));
    if (!nb.length) { stack.pop(); continue; }
    const [nx, ny] = nb[Math.floor(r() * nb.length)], n = idx(nx, ny); seen.add(n); stack.push(n); edges.push([c, n]);
  }
  for (let c = 0; c < rooms.length; c++) { const cx = c % cols; if (cx + 1 < cols && r() < .25) edges.push([c, c + 1]); if (c + cols < rooms.length && r() < .25) edges.push([c, c + cols]); }
  for (const [a, b] of edges) {
    const A = rooms[a], B = rooms[b]; let x = A.mx, y = A.my;
    const horizFirst = r() < .5;
    const stepX = () => { while (x !== B.mx) { x += Math.sign(B.mx - x); if (M[y][x] === '#') M[y][x] = ','; } };
    const stepY = () => { while (y !== B.my) { y += Math.sign(B.my - y); if (M[y][x] === '#') M[y][x] = ','; } };
    if (horizFirst) { stepX(); stepY(); } else { stepY(); stepX(); }
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (M[y][x] === ',') M[y][x] = '.';
  // distances between rooms by BFS on tiles from the start room
  const start = rooms[F.startRoom || 0];
  const dist = bfs(M, start.mx, start.my);
  const order = rooms.map((rm, i) => ({ i, d: dist[rm.my * W + rm.mx] })).filter(o => o.i !== 0).sort((a, b) => b.d - a.d);
  const solo = rooms.length === 1;
  const up = solo ? [start.mx, start.y + start.h - 1] : [start.mx, start.my]; M[up[1]][up[0]] = '<';
  const fl = { id: dunId, fi, W, H, M, up, down: null, markers: [], chests: {}, table: F.table, theme: D.theme, lava: {} };
  const used = new Set([0]);
  const primary = order.length ? rooms[order[0].i] : Object.assign({}, start, { my: start.y + 1 });
  if (order.length) used.add(order[0].i);
  if (F.boss) { fl.markers.push(Object.assign({ x: primary.mx, y: primary.my, type: 'boss' }, F.boss)); }
  if (F.npc) { fl.markers.push(Object.assign({ x: primary.mx, y: primary.my, type: 'npc' }, F.npc)); }
  if (F.down) {
    const room = (F.boss || F.npc) ? (order[1] ? rooms[order[1].i] : rooms[order[0].i]) : primary;
    if (order[1] && (F.boss || F.npc)) used.add(order[1].i);
    let dx = room.mx, dy = room.my; if (room === primary && (F.boss || F.npc)) { dx = room.x; dy = room.y; }
    fl.down = [dx, dy]; M[dy][dx] = F.seal ? '=' : '>';
    if (F.guard) fl.markers.push(Object.assign({ x: dx, y: dy, type: F.guard.npc ? 'npc' : 'guard' }, F.guard));
  }
  if (F.altar) { const ax = start.x, ay = start.y; if (M[ay][ax] === '.') { M[ay][ax] = 'a'; fl.altar = [ax, ay]; } }
  // chests in other rooms
  (F.chests || []).forEach((c, k) => {
    let tries = 0, rm;
    do { rm = rooms[Math.floor(r() * rooms.length)]; tries++; } while (tries < 40 && (used.has(rooms.indexOf(rm)) && rooms.length > used.size));
    used.add(rooms.indexOf(rm));
    let x = rm.x + Math.floor(r() * rm.w), y = rm.y + Math.floor(r() * rm.h), t = 0;
    while ((M[y][x] !== '.' || fl.markers.some(m => m.x === x && m.y === y)) && t++ < 50) { x = rm.x + Math.floor(r() * rm.w); y = rm.y + Math.floor(r() * rm.h); }
    if (M[y][x] === '.') { M[y][x] = '$'; fl.chests[x + ',' + y] = c; }
  });
  if (F.lava) {
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (M[y][x] === '.' && r() < F.lava && Math.abs(x - up[0]) + Math.abs(y - up[1]) > 2) M[y][x] = 'L';
  }
  if (F.exitDown) fl.exitDown = F.exitDown;
  return (DUN_CACHE[key] = fl);
}
function bfs(M, sx, sy) {
  const H = M.length, W = M[0].length, d = new Array(W * H).fill(1e9), q = [[sx, sy]]; d[sy * W + sx] = 0;
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H || M[ny][nx] === '#') continue;
      if (d[ny * W + nx] > d[y * W + x] + 1) { d[ny * W + nx] = d[y * W + x] + 1; q.push([nx, ny]); }
    }
  }
  return d;
}
if (typeof module !== 'undefined') module.exports = { COLO_ISLAND, coloIsland, WW, WH, LOCS, buildWorld, canEnter, worldTable, DUNGEONS, buildFloor, bfs, buildTown, buildCastle };
