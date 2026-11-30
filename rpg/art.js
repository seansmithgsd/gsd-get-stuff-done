'use strict';
/* All art is generated in code: 16x16 tiles, 16x16 pixel-template sprites with palette swaps. */
function mk(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); fn(g); return c; }
function hsh(x, y, s = 0) { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function px(g, c, x, y, w = 1, h = 1) { g.fillStyle = c; g.fillRect(x, y, w, h); }
function dots(g, col, n, seed, w = 16, h = 16) { for (let i = 0; i < n; i++) px(g, col, Math.floor(hsh(i, seed, 7) * w), Math.floor(hsh(seed, i, 9) * h)); }

/* ---------------- templates ---------------- */
function T(rows) { return rows.map(r => (r + '................').slice(0, 16)); }
const HERO = {
  down: T(['................', '.....kkkkkk.....', '....khhhhhhk....', '...khhhhhhhhk...', '...khsssssshk...', '...kskssssksk...', '...kssssssssk...', '....kssssssk....',
    '...kccttttcck...', '..ksccccccccsk..', '..ksccccccccsk..', '...kddddddddk...', '...kdddkkdddk...', '...kbbbk.kddk...', '...kkkkk..kk....', '................']),
  up: T(['................', '.....kkkkkk.....', '....khhhhhhk....', '...khhhhhhhhk...', '...khhhhhhhhk...', '...khhhhhhhhk...', '...kshhhhhhsk...', '....kssssssk....',
    '...kcccccccck...', '..ksccccccccsk..', '..ksccccccccsk..', '...kddddddddk...', '...kdddkkdddk...', '...kbbbk.kddk...', '...kkkkk..kk....', '................']),
  side: T(['................', '.....kkkkkk.....', '....khhhhhhk....', '...khhhhhhhhk...', '...kssshhhhhk...', '...ksksshhhhk...', '...kssssshhk....', '....ksssssk.....',
    '....kcctcck.....', '....kscccck.....', '....kscccck.....', '....kddddk......', '....kddkddk.....', '...kbbk.kbbk....', '...kkk...kkk....', '................']),
  side2: T(['................', '.....kkkkkk.....', '....khhhhhhk....', '...khhhhhhhhk...', '...kssshhhhhk...', '...ksksshhhhk...', '...kssssshhk....', '....ksssssk.....',
    '....kcctcck.....', '....kscccck.....', '....kscccck.....', '....kddddk......', '....kddddk......', '....kbbbbk......', '....kkkkkk......', '................']),
};
// class headgear drawn on top of the hero (rows 0..3)
const HATS = {
  pointy: ['.......kk.......', '......khhk......', '.....khhhhk.....', '..kkkhhhhhhkkk..'],
  feather: ['..........ktk...', '.........kttk...', '.....kkkkkk.....', '...kkhhhhhhkk...'],
};
const MON = {
  slime: T(['', '', '', '', '......kkkk......', '....kkaaaakk....', '...kaaaaaaaak...', '..kaawaaaawaak..', '..kaawkaawkaak..', '.kaaaaaaaaaaaak.', '.kaaaabbbbaaaak.', '.kaaaaaaaaaaaak.', 'kaabaaaaaaaabaak', 'kbbbbbbbbbbbbbbk', '.kkkkkkkkkkkkkk.', '']),
  wolf: T(['', '', '...........kk.k.', '..........kaakak', '.........kaaaaak', 'k........kaawaak', 'kak.....kaaaaaak', '.kakkkkkaaaaakkk', '..kaaaaaaaaaak..', '..kaaaaaaaaaak..', '..kabaaaaaabak..', '..kaakkkkkkaak..', '..kak......kak..', '..kak......kak..', '..kkk......kkk..', '']),
  goblin: T(['', '......kkkk......', '.....kaaaak.....', '....kawaawak....', '....kaaaaaak....', '.k...kabbak...k.', '.kk.kcccccck.kk.', '..kkcccccccckk..', '...kcccccccck...', '...kcbbbbbbck...', '....kcccccck....', '....kcckkcck....', '....kbbk.kbbk...', '....kbbk.kbbk...', '...kkkkk.kkkkk..', '']),
  bat: T(['', '', '', '', 'k......kk......k', 'kak...kaak...kak', 'kaak.kaaaak.kaak', 'kaaakawaawakaaak', 'kaaaaaaaaaaaaaak', '.kaabaaaaaabaak.', '..kbk.kaak.kbk..', '...k...kk...k...', '', '', '', '']),
  snake: T(['', '........kkkk....', '.......kaaaak...', '......kawaaaak..', '......kaaaak.c..', '.......kaak.....', '........kaak....', '.....kkkaaak....', '....kaaaaaak....', '...kaabbbbaak...', '..kaak....kaak..', '..kaak...kaak...', '...kaakkkaak....', '....kaaaaak.....', '.....kkkkk......', '']),
  eye: T(['', '', '.....kkkkkk.....', '...kkaaaaaakk...', '..kaaaaaaaaaak..', '.kaaawwwwwwaaak.', '.kaawwweewwwaak.', 'kaawwweeeewwwaak', 'kaawwweeeewwwaak', '.kaawwweewwwaak.', '.kaaawwwwwwaaak.', '..kaaaaaaaaaak..', '...kkbaaaabkk...', '....kbk..kbk....', '.....k....k.....', '']),
  skull: T(['', '.....kkkkkk.....', '....kaaaaaak....', '...kaaaaaaaak...', '...kakkaakkak...', '...kakeaakeak...', '...kaaakkaaak...', '....kaakkaak....', '..k..kaaaak..k..', '.kak.kkbbkk.kak.', '..kaakabbakaak..', '....kaabbaak....', '....kbk..kbk....', '....kak..kak....', '...kkk....kkk...', '']),
  ghost: T(['', '......kkkk......', '....kkaaaakk....', '...kaaaaaaaak...', '..kaakkaakkaak..', '..kaakeaakeaak..', '..kaaaaaaaaaak..', '.kaaaakkkkaaaak.', '.kaaaaaaaaaaaak.', 'kaaaaaaaaaaaaaak', 'kaaaaaaaaaaaaaak', 'kaabaaaabaaaabak', 'kabakaabakaabak.', '.kk..kk...kk.k..', '', '']),
  insect: T(['', '', '', '..k..........k..', '...k..kkkk..k...', '....kkaaaakk....', '...kawaaaawak...', '..kaaaaaaaaaak..', '.kbkaaaaaaaakbk.', 'kb.kabbbbbbak.bk', 'k..kaaaaaaaak..k', '..kbkaaaaaakbk..', '.kb..kkkkkk..bk.', '.k............k.', '', '']),
  brute: T(['.....kkkkkk.....', '....kaaaaaak....', '....kaeaaeak....', '....kaaaaaak....', '...kkabbbbakk...', '..kaaakaaakaaak.', '.kaaaaaaaaaaaak.', '.kaakaaaaaakaak.', '.kaakccccccakak.', '.kbk.kccccck.kbk', '..k..kccccck..k.', '.....kcckcck....', '....kaak.kaak...', '....kaak.kaak...', '...kbbbk.kbbbk..', '...kkkkk.kkkkk..']),
  golem: T(['....kkkkkkkk....', '...kaaaaaaaak...', '...kaeeaaeeak...', '...kaaaaaaaak...', '.kkkkbbbbbbkkkk.', 'kaaakaaaaaakaaak', 'kaaakaabbaakaaak', 'kaaakaaaaaakaaak', 'kbbkkaabbaakkbbk', 'kaak.kaaaaak.kaak', '.kk.kbbbbbbk.kk.', '....kaak.kaak...', '....kaak.kaak...', '...kaaak.kaaak..', '...kbbbk.kbbbk..', '...kkkkk.kkkkk..']),
  plant: T(['', '.....kk..kk.....', '....kcck.kcck...', '...kcwcck.kcwck.', '....kcck.kcck...', '.....kkkkkk.....', '....kaaaaaak....', '...kaaakkaaak...', '..kaaak..kaaak..', '...kak.kk.kak...', '......kbbk......', '..kk..kbbk..kk..', '.kaak.kbbk.kaak.', '..kaakkbbkkaak..', '...kkbbbbbbkk...', '....kkkkkkkk....']),
  mage: T(['.......kk.......', '......kaak......', '.....kaaaak.....', '....kaaaaaak....', '...kkkkkkkkkk...', '....kkewwekk....', '....kkkkkkkk.c..', '...kaaaaaaak.k..', '..kaaaaaaaaakk..', '..kabaaaaaabak..', '..kaaaaaaaaak.k.', '..kaaaaaaaaak.k.', '..kabaaaaaabak..', '.kaaaaaaaaaaak..', '.kbbbbbbbbbbbk..', '.kkkkkkkkkkkkk..']),
  crab: T(['', '', '.kk..........kk.', 'kaak........kaak', 'kaak.k....k.kaak', '.kkk.kwk.kwk.kkk', '...kkkkkkkkkk...', '..kaaaaaaaaaak..', '.kaaabaaaabaaak.', 'kaaaaaaaaaaaaaak', 'kbbbbbbbbbbbbbbk', '.kkkkkkkkkkkkkk.', '.k.k.k....k.k.k.', 'k..k..k..k..k..k', '', '']),
  dragon: T(['..........kkk...', '.........kaaak.k', '..k.....kaewaakk', '.kak....kaaaaaak', 'kaaak..kaabkkkk.', 'kaaaakkaabk.....', 'kaaaaaaaabk.....', '.kaaaaaaaak.....', '..kaaaaaaaaak...', '..kcaccaaaaaak..', '..kcccccaaaaak..', '...kcccaaaaaak..', '....kaak..kaak..', '...kaak...kaak.k', '...kbbk...kbbkak', '...kkk....kkk.k.']),
  elem: T(['.......c........', '......cac.......', '...c..kaak..c...', '..cac.kaak.cac..', '.kaak.kaak.kaak.', '.kaakkaaaakkaak.', '..kaaaaaaaaaak..', '..kaaewaaewaak..', '...kaaaaaaaak...', '...kaabbbbaak...', '..kaaaaaaaaaak..', '.kaaakaaaakaaak.', '.kaak.kaak.kaak.', '..kk..kaak..kk..', '......kaak......', '.......kk.......']),
  knight: T(['.....kkkkkk..c..', '....kaaaaaak.c..', '....kakkkkak.c..', '....kakeekak.c..', '....kaaaaaak.c..', '..kkkkaaaakkkkc.', '.kaaakbbbbkaaakc', '.kaakbbccbbkaakc', '.kaakbbccbbkaak.', '.kbbkbbbbbbkbbk.', '.kaak.kbbk.kaak.', '..kk.kaaaak.kk..', '....kaak.kaak...', '....kaak.kaak...', '...kaaak.kaaak..', '...kkkkk.kkkkk..']),
};

// palette strings for heroes: h hair/hat, s skin, c cloth, d dark cloth, t trim, b boots
const HERO_PAL = {
  WAR: { h: '#9a9aa8', s: '#f8b878', c: '#c82020', d: '#801010', t: '#f8d838', b: '#583818' },
  MNK: { h: '#202020', s: '#e8a060', c: '#f0e0b8', d: '#a08058', t: '#d02828', b: '#583818' },
  ROG: { h: '#28a048', s: '#f8b878', c: '#208040', d: '#105020', t: '#a07040', b: '#402818' },
  SPB: { h: '#c82828', s: '#f8b878', c: '#b01818', d: '#600808', t: '#f8f8f8', b: '#402818' },
  CLR: { h: '#f8f8f8', s: '#f8b878', c: '#e8e8f8', d: '#8888c8', t: '#e02020', b: '#806040' },
  SOR: { h: '#2848c8', s: '#f8c890', c: '#2848d8', d: '#102070', t: '#f8d838', b: '#301808' },
};
const PROMO_PAL = {
  WAR: { h: '#e0e0f0', c: '#2858d8', d: '#102878', t: '#f8f8f8' }, MNK: { h: '#202020', c: '#f8f8f8', d: '#b0b0b0', t: '#2848d8' },
  ROG: { h: '#303040', c: '#383848', d: '#181820', t: '#c02020' }, SPB: { h: '#f8a020', c: '#e05010', d: '#802808', t: '#f8f8f8' },
  CLR: { h: '#f8e8a0', c: '#f8f8f8', d: '#c0a030', t: '#2848d8' }, SOR: { h: '#5818a8', c: '#7028c8', d: '#300860', t: '#f8f8f8' },
};
const CLASS_HAT = { SOR: 'pointy', SPB: 'feather' };

function paint(tpl, pal, flip = false, extra) {
  return mk(16, 16, g => {
    const rows = extra ? tpl.map((r, i) => (i < extra.length ? merge(extra[i], r) : r)) : tpl;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const ch = rows[y][x]; if (ch === '.' || ch === ' ' || ch === undefined) continue;
      const col = ch === 'k' ? '#000' : pal[ch]; if (!col) continue;
      px(g, col, flip ? 15 - x : x, y);
    }
  });
}
function merge(over, base) { let s = ''; for (let i = 0; i < 16; i++) s += over[i] && over[i] !== '.' ? over[i] : base[i]; return s; }

const HERO_CACHE = {};
// dir: 0 down 1 up 2 left 3 right ; frame 0/1
function heroSprite(cls, promo, dir, frame) {
  const key = cls + promo + dir + frame; if (HERO_CACHE[key]) return HERO_CACHE[key];
  const pal = Object.assign({}, HERO_PAL[cls], promo ? PROMO_PAL[cls] : {}, { w: '#fff' });
  const hat = CLASS_HAT[cls] ? HATS[CLASS_HAT[cls]] : null;
  let c;
  if (dir === 0) c = paint(HERO.down, pal, frame === 1, hat);
  else if (dir === 1) c = paint(HERO.up, pal, frame === 1, hat);
  else c = paint(frame ? HERO.side2 : HERO.side, pal, dir === 3, hat);
  return (HERO_CACHE[key] = c);
}
const MON_CACHE = {};
function monSprite(tpl, pal, scale = 2) {
  const key = tpl + pal.join() + scale; if (MON_CACHE[key]) return MON_CACHE[key];
  const p = { a: pal[0], b: pal[1], c: pal[2] || '#f8d838', w: '#fff', e: pal[3] || '#e01818' };
  const base = paint(MON[tpl], p);
  const c = mk(16 * scale, 16 * scale, g => { g.imageSmoothingEnabled = false; g.drawImage(base, 0, 0, 16 * scale, 16 * scale); });
  return (MON_CACHE[key] = c);
}
// white silhouette for hit flashes
function flashOf(img) { return mk(img.width, img.height, g => { g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, img.width, img.height); }); }

/* ---------------- NPC sprites (same hero body, other palettes) ---------------- */
const NPC_PAL = {
  king: { h: '#f8d838', s: '#f8b878', c: '#a01890', d: '#580850', t: '#f8d838', b: '#402010' },
  princess: { h: '#f8d838', s: '#f8c8a0', c: '#f878b8', d: '#b02870', t: '#f8f8f8', b: '#f878b8' },
  guard: { h: '#a8a8b8', s: '#f8b878', c: '#4858a8', d: '#202860', t: '#c0c0c0', b: '#303030' },
  elf: { h: '#d8e880', s: '#f8d0a8', c: '#30a060', d: '#186030', t: '#f8f8f8', b: '#604020' },
  dwarf: { h: '#c06020', s: '#e8a070', c: '#806040', d: '#403020', t: '#a0a0a0', b: '#302010' },
  sage: { h: '#e8e8e8', s: '#f0b890', c: '#6848a8', d: '#382868', t: '#f8d838', b: '#302010' },
  villager: { h: '#805020', s: '#f8b878', c: '#c8a058', d: '#806030', t: '#f8f8f8', b: '#402010' },
  woman: { h: '#a03010', s: '#f8c8a0', c: '#4890d8', d: '#205088', t: '#f8f8f8', b: '#402010' },
  pirate: { h: '#202020', s: '#e0a070', c: '#c03030', d: '#303030', t: '#f8f8f8', b: '#201008' },
  witch: { h: '#402060', s: '#d8b0a0', c: '#402060', d: '#200830', t: '#f8d838', b: '#100008' },
  robot: { h: '#a0a8b8', s: '#c0c8d0', c: '#7880a0', d: '#404858', t: '#f8d838', b: '#303038' },
  merchant: { h: '#f8f8f8', s: '#c08050', c: '#e0a020', d: '#906010', t: '#c02020', b: '#402010' },
  scholar: { h: '#606060', s: '#f8c090', c: '#805838', d: '#402818', t: '#f8f8f8', b: '#201008' },
};
const NPC_CACHE = {};
function npcSprite(kind, dir, frame) {
  const key = kind + dir + frame; if (NPC_CACHE[key]) return NPC_CACHE[key];
  const pal = Object.assign({ w: '#fff' }, NPC_PAL[kind] || NPC_PAL.villager);
  const hat = kind === 'witch' || kind === 'sage' ? HATS.pointy : null;
  let c;
  if (dir === 0) c = paint(HERO.down, pal, frame === 1, hat);
  else if (dir === 1) c = paint(HERO.up, pal, frame === 1, hat);
  else c = paint(frame ? HERO.side2 : HERO.side, pal, dir === 3, hat);
  return (NPC_CACHE[key] = c);
}

/* ---------------- vehicles ---------------- */
const VEH = {
  ship: f => mk(16, 16, g => {
    px(g, '#000', 7, 1, 1, 8); px(g, '#f8f8f8', 3, 2, 4, 5); px(g, '#d8d8d8', 8, 3, 4, 4); px(g, '#c82020', 7, 0, 3, 1);
    px(g, '#000', 1, 9, 14, 1); px(g, '#8a4a18', 2, 10, 12, 2); px(g, '#5a2a08', 3, 12, 10, 1); px(g, '#000', 3, 13, 10, 1);
    px(g, '#f8f8f8', f ? 0 : 1, 14, 3, 1); px(g, '#f8f8f8', f ? 12 : 13, 14, 3, 1);
  }),
  canoe: f => mk(16, 16, g => { px(g, '#000', 2, 10, 12, 1); px(g, '#a05a20', 2, 11, 12, 2); px(g, '#000', 3, 13, 10, 1); px(g, '#d8d8d8', f ? 13 : 1, 8, 1, 5); }),
  air: f => mk(16, 16, g => {
    px(g, '#000', 1, 2, 14, 1); px(g, '#c8c8d8', 2, 3, 12, 3); px(g, '#808098', 2, 5, 12, 1); px(g, '#000', 1, 6, 14, 1);
    px(g, '#000', 7, 7, 1, 2); px(g, '#000', 3, 9, 10, 1); px(g, '#c03018', 4, 10, 8, 2); px(g, '#000', 4, 12, 8, 1);
    px(g, '#f8f8f8', f ? 0 : 13, 3, 3, 1); px(g, '#f8d838', f ? 13 : 0, 4, 3, 1);
  }),
};
const VEH_CACHE = {};
function vehSprite(v, f) { const k = v + f; return VEH_CACHE[k] || (VEH_CACHE[k] = VEH[v](f)); }

/* ---------------- tiles ---------------- */
const TILE_CACHE = {};
const THEMES = {
  crypt: { w: '#585868', w2: '#383848', f: '#202028', f2: '#2c2c38' }, marsh: { w: '#386830', w2: '#204818', f: '#283818', f2: '#344a20' },
  keep: { w: '#985838', w2: '#603018', f: '#383028', f2: '#463a30' }, earth: { w: '#906830', w2: '#584018', f: '#403018', f2: '#4c3a20' },
  fire: { w: '#a83818', w2: '#601808', f: '#381810', f2: '#482014' }, ice: { w: '#88c8f0', w2: '#4888c0', f: '#203858', f2: '#284868' },
  tower: { w: '#8058b8', w2: '#483078', f: '#281838', f2: '#342048' }, sunken: { w: '#2878a8', w2: '#104868', f: '#0c2438', f2: '#123048' },
  sky: { w: '#a0a8c0', w2: '#586078', f: '#283040', f2: '#323a4c' }, void: { w: '#502060', w2: '#280838', f: '#100818', f2: '#180c24' },
  cave: { w: '#706048', w2: '#403420', f: '#282018', f2: '#322a1e' },
};
function tileArt(key, frame = 0) {
  const ck = key + ':' + frame; if (TILE_CACHE[ck]) return TILE_CACHE[ck];
  const c = mk(16, 16, g => drawTile(g, key, frame));
  return (TILE_CACHE[ck] = c);
}
function grassBase(g, s = 1) { px(g, '#38a838', 0, 0, 16, 16); dots(g, '#58c848', 10, s); dots(g, '#288828', 8, s + 3); }
function oceanBase(g, f) { px(g, '#2050d8', 0, 0, 16, 16); for (let i = 0; i < 3; i++) { const y = 3 + i * 5, x = ((i * 5 + f * 3) % 12); px(g, '#80a8f8', x, y, 4, 1); px(g, '#80a8f8', x + 1, y - 1, 2, 1); } }
function drawTile(g, key, f) {
  const [kind, theme] = key.split('|');
  const th = THEMES[theme] || THEMES.crypt;
  switch (kind) {
    case 'ocean': oceanBase(g, f); break;
    case 'river': px(g, '#3878f0', 0, 0, 16, 16); for (let i = 0; i < 4; i++) px(g, '#a8c8f8', (i * 4 + f * 2) % 14, 2 + i * 4, 3, 1); break;
    case 'grass': grassBase(g); break;
    case 'desert': px(g, '#e8c870', 0, 0, 16, 16); dots(g, '#c8a048', 12, 5); dots(g, '#f8e8a0', 6, 6); break;
    case 'swamp': px(g, '#506828', 0, 0, 16, 16); dots(g, '#384818', 14, 8); px(g, '#608838', 2, 4, 4, 1); px(g, '#608838', 9, 11, 5, 1); break;
    case 'forest': grassBase(g, 2); for (const [x, y] of [[0, 1], [8, 0], [4, 7], [11, 8]]) { px(g, '#000', x + 1, y, 4, 1); px(g, '#106818', x, y + 1, 6, 5); px(g, '#28a030', x + 1, y + 1, 3, 2); px(g, '#000', x, y + 6, 6, 1); px(g, '#583010', x + 2, y + 6, 2, 2); } break;
    case 'mountain': grassBase(g, 3); g.fillStyle = '#000'; g.beginPath(); g.moveTo(0, 16); g.lineTo(8, 1); g.lineTo(16, 16); g.fill(); g.fillStyle = '#a07850'; g.beginPath(); g.moveTo(1.5, 15.5); g.lineTo(8, 3); g.lineTo(14.5, 15.5); g.fill(); g.fillStyle = '#c8a070'; g.beginPath(); g.moveTo(8, 3); g.lineTo(5, 9); g.lineTo(8, 8); g.fill(); px(g, '#f8f8f8', 7, 3, 2, 2); px(g, '#704828', 9, 10, 4, 1); px(g, '#704828', 4, 13, 3, 1); break;
    case 'bridge': oceanBase(g, f); px(g, '#000', 0, 3, 16, 10); px(g, '#a86828', 0, 4, 16, 8); for (let x = 1; x < 16; x += 3) px(g, '#683810', x, 4, 1, 8); break;
    case 'dock': oceanBase(g, f); px(g, '#000', 2, 0, 12, 16); px(g, '#b87838', 3, 0, 10, 16); for (let y = 2; y < 16; y += 3) px(g, '#784818', 3, y, 10, 1); break;
    case 'canal': px(g, '#806040', 0, 0, 16, 16); dots(g, '#584028', 20, 4); px(g, '#000', 3, 6, 10, 4); px(g, '#c8a070', 4, 7, 8, 2); break;
    case 'town': grassBase(g, 4); for (const [x, y] of [[1, 2], [9, 1], [5, 9]]) { px(g, '#000', x, y, 7, 6); px(g, '#c83020', x + 1, y + 1, 5, 2); px(g, '#f8e0b0', x + 1, y + 3, 5, 2); px(g, '#583010', x + 3, y + 4, 1, 1); } break;
    case 'keep': case 'castle': grassBase(g, 5); px(g, '#000', 1, 3, 14, 13); px(g, '#c0c0c8', 2, 4, 12, 11); for (let x = 2; x < 14; x += 3) px(g, '#000', x, 3, 1, 1); px(g, '#000', 6, 9, 4, 6); px(g, '#583010', 7, 10, 2, 5); px(g, '#808090', 2, 7, 12, 1); px(g, '#c02020', 7, 0, 3, 2); px(g, '#000', 7, 0, 1, 4); break;
    case 'cave': grassBase(g, 6); g.fillStyle = '#000'; g.beginPath(); g.moveTo(0, 16); g.lineTo(8, 2); g.lineTo(16, 16); g.fill(); g.fillStyle = '#907050'; g.beginPath(); g.moveTo(1.5, 15.5); g.lineTo(8, 4); g.lineTo(14.5, 15.5); g.fill(); px(g, '#000', 5, 9, 6, 7); px(g, '#000', 6, 8, 4, 1); break;
    case 'volcano': grassBase(g, 7); g.fillStyle = '#000'; g.beginPath(); g.moveTo(0, 16); g.lineTo(5, 3); g.lineTo(11, 3); g.lineTo(16, 16); g.fill(); g.fillStyle = '#783818'; g.beginPath(); g.moveTo(1.5, 15.5); g.lineTo(6, 4); g.lineTo(10, 4); g.lineTo(14.5, 15.5); g.fill(); px(g, f ? '#f8a020' : '#f8d838', 6, 3, 4, 2); px(g, '#e83010', 7, 5, 2, 6); px(g, '#000', 6, 11, 4, 5); break;
    case 'tower': grassBase(g, 8); px(g, '#000', 4, 0, 8, 16); px(g, '#a898c8', 5, 1, 6, 15); px(g, '#685888', 5, 5, 6, 1); px(g, '#685888', 5, 10, 6, 1); px(g, '#000', 7, 2, 2, 2); px(g, '#000', 6, 12, 4, 4); break;
    case 'shrine': grassBase(g, 9); px(g, '#000', 0, 3, 16, 13); px(g, '#d8d0b8', 1, 4, 14, 2); for (let x = 2; x < 15; x += 4) px(g, '#e8e0c8', x, 6, 2, 9); px(g, '#000', 6, 10, 4, 6); break;
    case 'summon': px(g, '#e8c870', 0, 0, 16, 16); dots(g, '#c8a048', 10, 5); g.strokeStyle = f ? '#f8f8f8' : '#a8e8f8'; g.strokeRect(2.5, 2.5, 11, 11); px(g, f ? '#a8e8f8' : '#f8f8f8', 7, 7, 2, 2); break;
    case 'spring': grassBase(g, 10); px(g, '#000', 2, 3, 12, 10); px(g, '#2878d8', 3, 4, 10, 8); g.strokeStyle = '#a8d8f8'; g.beginPath(); g.arc(8, 8, f ? 2.5 : 3.5, 0, 6.3); g.stroke(); break;
    case 'falls': px(g, '#3878f0', 0, 0, 16, 16); for (let x = 1; x < 16; x += 3) px(g, '#e8f0f8', x, (f * 4 + x) % 16, 1, 6); px(g, '#000', 4, 10, 8, 6); break;
    case 'colosseum': grassBase(g, 14); px(g, '#000', 0, 4, 16, 12); px(g, '#d8c8a0', 1, 5, 14, 10); px(g, '#b8a478', 1, 8, 14, 1); px(g, '#b8a478', 1, 12, 14, 1);
      for (let x = 2; x < 15; x += 3) { px(g, '#000', x, 9, 2, 3); px(g, '#000', x, 13, 2, 2); } px(g, '#000', 6, 2, 1, 3); px(g, f ? '#f8d838' : '#c83020', 7, 2, 3, 2); break;
    case 'caravan': px(g, '#e8c870', 0, 0, 16, 16); dots(g, '#c8a048', 10, 5); px(g, '#000', 2, 5, 12, 9); px(g, '#f8f0d8', 3, 6, 10, 4); px(g, '#c83020', 3, 6, 10, 1); px(g, '#583010', 4, 13, 2, 2); px(g, '#583010', 10, 13, 2, 2); break;
    // ---- dungeon ----
    case 'wall': px(g, th.w2, 0, 0, 16, 16); for (let y = 0; y < 16; y += 4) { const o = (y / 4) % 2 ? 4 : 0; for (let x = -o; x < 16; x += 8) px(g, th.w, x + 1, y + 1, 6, 2); } break;
    case 'floor': px(g, th.f, 0, 0, 16, 16); px(g, th.f2, 0, 0, 8, 8); px(g, th.f2, 8, 8, 8, 8); break;
    case 'up': drawTile(g, 'floor|' + theme); for (let i = 0; i < 4; i++) { px(g, '#000', 2 + i * 2, 12 - i * 3, 12 - i * 2, 1); px(g, '#c8c8c8', 2 + i * 2, 13 - i * 3, 12 - i * 2, 2); } break;
    case 'down': drawTile(g, 'floor|' + theme); px(g, '#000', 2, 2, 12, 12); for (let i = 0; i < 4; i++) px(g, '#686868', 3 + i, 3 + i * 3, 10 - i * 2, 2); break;
    case 'chest': drawTile(g, 'floor|' + theme); px(g, '#000', 2, 4, 12, 10); px(g, '#c87818', 3, 5, 10, 8); px(g, '#f8d838', 3, 8, 10, 1); px(g, '#f8d838', 7, 7, 2, 3); break;
    case 'chestopen': drawTile(g, 'floor|' + theme); px(g, '#000', 2, 7, 12, 7); px(g, '#784808', 3, 8, 10, 5); px(g, '#000', 2, 3, 12, 4); px(g, '#c87818', 3, 4, 10, 2); break;
    case 'lava': px(g, '#c82808', 0, 0, 16, 16); dots(g, f ? '#f8a020' : '#f8d838', 12, 3 + f); px(g, '#f86818', 3, 5, 5, 2); break;
    case 'seal': drawTile(g, 'floor|' + theme); px(g, '#000', 1, 1, 14, 14); px(g, '#808898', 2, 2, 12, 12); px(g, '#c0c8d8', 4, 4, 8, 8); px(g, '#404858', 7, 3, 2, 10); px(g, '#404858', 3, 7, 10, 2); break;
    case 'warp': drawTile(g, 'floor|' + theme); g.strokeStyle = f ? '#f8f8f8' : '#78d8f8'; g.beginPath(); g.arc(8, 8, 6, 0, 6.3); g.stroke(); g.beginPath(); g.arc(8, 8, 3, 0, 6.3); g.stroke(); break;
    case 'altar': drawTile(g, 'floor|' + theme); px(g, '#000', 2, 6, 12, 9); px(g, '#d8d0b8', 3, 7, 10, 3); px(g, '#a8a090', 4, 10, 8, 4); px(g, '#f8d838', 7, 4, 2, 3); break;
    case 'dwater': px(g, '#103868', 0, 0, 16, 16); px(g, '#3870b8', (f * 5) % 12, 5, 4, 1); px(g, '#3870b8', (f * 5 + 7) % 12, 11, 4, 1); break;
    // ---- town ----
    case 'tgrass': grassBase(g, 11); break;
    case 'path': px(g, '#d8b878', 0, 0, 16, 16); dots(g, '#b89858', 8, 12); break;
    case 'tree': grassBase(g, 12); px(g, '#000', 3, 1, 10, 11); px(g, '#187820', 4, 2, 8, 9); px(g, '#30a838', 5, 3, 4, 3); px(g, '#000', 6, 12, 4, 4); px(g, '#684018', 7, 12, 2, 4); break;
    case 'roof': px(g, '#a02818', 0, 0, 16, 16); for (let y = 1; y < 16; y += 4) px(g, '#701808', 0, y, 16, 1); px(g, '#000', 0, 15, 16, 1); break;
    case 'hwall': px(g, '#f0e0b8', 0, 0, 16, 16); px(g, '#b0a080', 0, 15, 16, 1); px(g, '#000', 3, 4, 4, 5); px(g, '#78c8f8', 4, 5, 2, 3); px(g, '#000', 10, 4, 4, 5); px(g, '#78c8f8', 11, 5, 2, 3); break;
    case 'door': px(g, '#f0e0b8', 0, 0, 16, 16); px(g, '#000', 4, 3, 8, 13); px(g, '#784818', 5, 4, 6, 12); px(g, '#f8d838', 9, 10, 1, 1); break;
    case 'fence': grassBase(g, 13); px(g, '#000', 0, 5, 16, 6); px(g, '#c09050', 0, 6, 16, 1); px(g, '#c09050', 0, 9, 16, 1); for (let x = 1; x < 16; x += 5) px(g, '#c09050', x, 4, 2, 8); break;
    case 'twater': px(g, '#2860d8', 0, 0, 16, 16); px(g, '#88b0f8', (f * 4) % 12, 4, 4, 1); px(g, '#88b0f8', (f * 4 + 6) % 12, 11, 4, 1); break;
    case 'fountain': px(g, '#d8b878', 0, 0, 16, 16); px(g, '#000', 1, 3, 14, 12); px(g, '#a8a8b0', 2, 4, 12, 10); px(g, '#3878e8', 3, 6, 10, 7); px(g, '#f8f8f8', 7, f ? 2 : 3, 2, 6); break;
    case 'cwall': px(g, '#686878', 0, 0, 16, 16); for (let y = 0; y < 16; y += 4) { const o = (y / 4) % 2 ? 4 : 0; for (let x = -o; x < 16; x += 8) px(g, '#9898a8', x + 1, y + 1, 6, 2); } break;
    case 'cfloor': px(g, '#c8b898', 0, 0, 16, 16); px(g, '#b0a080', 0, 0, 1, 16); px(g, '#b0a080', 0, 0, 16, 1); break;
    case 'carpet': px(g, '#b81828', 0, 0, 16, 16); px(g, '#f8d838', 1, 0, 1, 16); px(g, '#f8d838', 14, 0, 1, 16); break;
    case 'locked': px(g, '#686878', 0, 0, 16, 16); px(g, '#000', 3, 2, 10, 14); px(g, '#585060', 4, 3, 8, 13); px(g, '#f8d838', 7, 8, 2, 3); break;
    case 'counter': px(g, '#c8b898', 0, 0, 16, 16); px(g, '#000', 0, 6, 16, 6); px(g, '#905830', 0, 7, 16, 4); break;
    case 'bed': px(g, '#c8b898', 0, 0, 16, 16); px(g, '#000', 2, 1, 12, 14); px(g, '#f8f8f8', 3, 2, 10, 4); px(g, '#4878d8', 3, 6, 10, 8); break;
    case 'black': px(g, '#000', 0, 0, 16, 16); break;
    default: px(g, '#f0f', 0, 0, 16, 16);
  }
}
function signArt(letter) {
  const ck = 'sign' + letter; if (TILE_CACHE[ck]) return TILE_CACHE[ck];
  return (TILE_CACHE[ck] = mk(20, 9, g => { px(g, '#000', 0, 0, 20, 9); px(g, '#2038b8', 1, 1, 18, 7); txt(g, letter, 10 - letter.length * 3 + 1, 1, '#fff'); }));
}

/* ---------------- HD art (garage-box PNGs in rpg/art, listed in rpg/art/manifest.json) ----------------
   Anything missing falls back to the code-drawn art above. The ART switch in the menu flips HD on/off. */
const ART_V = 2;
let HD_ON = true; try { HD_ON = localStorage.getItem('rpgArt') !== 'classic'; } catch (e) {}
const HD = { list: null, img: {} };
fetch('art/manifest.json?v=' + Date.now()).then(r => r.ok ? r.json() : []).then(l => { HD.list = new Set(l); }).catch(() => { HD.list = new Set(); });
function hd(id) {
  if (!HD_ON || !HD.list || !HD.list.has(id)) return null;
  let im = HD.img[id];
  if (!im) { im = new Image(); im.src = 'art/' + id + (id.startsWith('RPG_B_') ? '.jpg' : '.png') + '?v=' + ART_V; HD.img[id] = im; }
  return im.complete && im.naturalWidth ? im : null;
}
// fit an image inside a box (keeps aspect), centered horizontally, standing on the box bottom
function drawFit(g, im, x, y, w, h, flip, cover) {
  const k = cover ? Math.max(w / im.width, h / im.height) : Math.min(w / im.width, h / im.height);
  const dw = im.width * k, dh = im.height * k, dx = x + (w - dw) / 2, dy = cover ? y + (h - dh) / 2 : y + h - dh;
  g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  if (flip) { g.translate(dx + dw, dy); g.scale(-1, 1); g.drawImage(im, 0, 0, dw, dh); } else g.drawImage(im, dx, dy, dw, dh);
  g.restore();
}
// world/town/dungeon tile key -> [base tile id(s), prop overlay id]
function hdTileParts(k, f) {
  const [kind, th] = k.split('|');
  const T = id => 'RPG_T_' + id, P = id => 'RPG_' + id;
  switch (kind) {
    case 'ocean': return [T(f ? 'ocean2' : 'ocean')];
    case 'river': case 'grass': case 'desert': case 'swamp': case 'bridge': case 'dock': case 'canal': case 'tgrass': case 'path': case 'roof': case 'hwall': case 'twater': case 'cwall': case 'cfloor': case 'carpet': return [T(kind)];
    case 'lava': return [T(f ? 'lava2' : 'lava')];
    case 'forest': return [T('grass'), P('P_forest')];
    case 'mountain': return [T('grass'), P('P_mountain')];
    case 'town': return [T('grass'), P('L_town')];
    case 'castle': return [T('grass'), P('L_castle')];
    case 'keep': return [T('grass'), P('L_keep')];
    case 'cave': return [T('grass'), P('L_cave')];
    case 'tower': return [T('grass'), P('L_tower')];
    case 'shrine': return [T('grass'), P('L_shrine')];
    case 'volcano': return [T('grass'), P('L_volcano')];
    case 'summon': return [T('desert'), P('L_summon')];
    case 'spring': return [T('grass'), P('L_spring')];
    case 'falls': return [T('river'), P('L_falls')];
    case 'caravan': return [T('desert'), P('L_caravan')];
    case 'colosseum': return [T('grass'), P('L_colosseum')];
    case 'wall': return [T('wall_' + th)];
    case 'floor': return [T('floor_' + th)];
    case 'up': case 'down': case 'seal': case 'altar': case 'warp': return [T('floor_' + th), P('P_' + kind)];
    case 'chest': case 'chestopen': return th === 'keep' ? [T('cfloor'), P('P_' + kind)] : [T('floor_' + th), P('P_' + kind)];
    case 'tree': return [T('tgrass'), P('P_tree')];
    case 'fence': return [T('tgrass'), P('P_fence')];
    case 'door': return [T('hwall'), P('P_door')];
    case 'fountain': return [T('path'), P('P_fountain')];
    case 'locked': return [T('cwall'), P('P_locked')];
    case 'counter': return [T('cfloor'), P('P_counter')];
    case 'bed': return [T('cfloor'), P('P_bed')];
  }
  return null;
}
// draws the HD version of a tile at x,y (16x16 logical); false = not available, caller draws classic art
function drawHDTile(g, k, f, x, y) {
  const parts = hdTileParts(k, f); if (!parts) return false;
  const base = hd(parts[0]), prop = parts[1] && hd(parts[1]);
  if (!base && !prop) return false;
  if (base) { g.save(); g.imageSmoothingEnabled = true; g.drawImage(base, x, y, 16, 16); g.restore(); }
  else {   // no HD ground yet: classic ground under the HD prop
    const id = parts[0].slice(6), fl = /^(floor|wall)_(.+)$/.exec(id);
    g.drawImage(tileArt(fl ? fl[1] + '|' + fl[2] : id, f), x, y);
  }
  if (parts[1]) { const p = hd(parts[1]); if (p) drawFit(g, p, x - 1, y - 2, 18, 18); else g.drawImage(tileArt(k, f), x, y); }
  return true;
}
