'use strict';
/* Legend of the Four Crystals — game data. Original names; quest structure, pacing and leveling modeled on the classic NES RPG arc. */
const GAME_TITLE = 'LEGEND OF THE FOUR CRYSTALS';
const MAX_LV = Infinity;   // no level cap (was 50)
const xpFor = L => L <= 1 ? 0 : Math.round(40 * Math.pow(L - 1, 2.6));   // total xp to reach level L

/* ---------------- classes ---------------- */
// hp, str, agi, int, vit, lck ; g = chance per level of +1 (str,agi,int,vit,lck) ; hpg = avg hp per level
// mag: [school, max spell level, charge-level factor] base / promoted
const CLASSES = {
  WAR: { n: 'Warrior', p: 'Paladin', base: [35, 20, 5, 1, 10, 5], g: [.85, .45, .2, .7, .4], hpg: 14, hit: .06, mag: null, pmag: ['W', 3, .5], d: 'Heavy blades and plate. The front line.' },
  MNK: { n: 'Brawler', p: 'Grandmaster', base: [33, 5, 5, 5, 20, 5], g: [.6, .4, .2, .8, .3], hpg: 13, hit: .06, mag: null, pmag: null, unarmed: true, d: 'Best with bare fists. Hits many times.' },
  ROG: { n: 'Rogue', p: 'Shadow', base: [30, 5, 10, 5, 5, 15], g: [.5, .8, .3, .4, .8], hpg: 9, hit: .06, mag: null, pmag: ['B', 4, .5], run: 25, d: 'Fast and lucky. Gets the party out of trouble.' },
  SPB: { n: 'Spellblade', p: 'Battlemage', base: [30, 10, 10, 10, 5, 5], g: [.5, .6, .6, .4, .5], hpg: 9, hit: .04, mag: ['WB', 4, .75], pmag: ['WB', 7, .85], d: 'Sword and both schools of magic.' },
  CLR: { n: 'Cleric', p: 'Hierarch', base: [28, 5, 5, 15, 10, 5], g: [.4, .4, .8, .5, .4], hpg: 7, hit: .03, mag: ['W', 7, 1], pmag: ['W', 8, 1], d: 'Healing and holy magic.' },
  SOR: { n: 'Sorcerer', p: 'Archsorcerer', base: [25, 1, 10, 20, 1, 10], g: [.2, .6, .9, .3, .5], hpg: 5, hit: .02, mag: ['B', 7, 1], pmag: ['B', 8, 1], d: 'Destructive magic. Fragile.' },
};
const CLASS_IDS = ['WAR', 'MNK', 'ROG', 'SPB', 'CLR', 'SOR'];
const NAMES = ['ARDEN', 'BRISA', 'COLE', 'DARA', 'EVAN', 'FENN', 'GWEN', 'HALE', 'IRIS', 'JOSS', 'KAEL', 'LIRA', 'MACE', 'NELL', 'ORIN', 'PIPP', 'QUIN', 'ROWE', 'SAGE', 'TESS', 'ULRIC', 'VERA', 'WREN', 'XAN', 'YARA', 'ZEKE', 'SEAN', 'KAT'];

/* ---------------- spells ---------------- */
// tgt: e1 one enemy, eA all enemies, a1 one ally, aA all allies ; eff: dmg heal cure revive buff debuff stat kill exit undead
const SPELLS = {
  // white
  mend: { n: 'Mend', s: 'W', lv: 1, tgt: 'a1', eff: 'heal', pow: 30 }, aegis: { n: 'Aegis', s: 'W', lv: 1, tgt: 'a1', eff: 'buff', st: 'def', pow: 12 }, lumen: { n: 'Lumen', s: 'W', lv: 1, tgt: 'eA', eff: 'undead', pow: 40 },
  purify: { n: 'Purify', s: 'W', lv: 2, tgt: 'a1', eff: 'cure', st: ['poison'] }, veil: { n: 'Veil', s: 'W', lv: 2, tgt: 'aA', eff: 'buff', st: 'eva', pow: 20 }, hush: { n: 'Hush', s: 'W', lv: 2, tgt: 'eA', eff: 'stat', st: 'silence', pow: 55 },
  mend2: { n: 'Mend II', s: 'W', lv: 3, tgt: 'a1', eff: 'heal', pow: 85 }, bless: { n: 'Blessing', s: 'W', lv: 3, tgt: 'aA', eff: 'heal', pow: 45 }, fward: { n: 'Flame Ward', s: 'W', lv: 3, tgt: 'aA', eff: 'buff', st: 'rfire' },
  restore: { n: 'Restore', s: 'W', lv: 4, tgt: 'a1', eff: 'cure', st: ['stone', 'sleep', 'para', 'silence', 'poison'] }, iward: { n: 'Frost Ward', s: 'W', lv: 4, tgt: 'aA', eff: 'buff', st: 'rice' }, sanctum: { n: 'Sanctum', s: 'W', lv: 4, tgt: 'eA', eff: 'undead', pow: 130 },
  mend3: { n: 'Mend III', s: 'W', lv: 5, tgt: 'a1', eff: 'heal', pow: 200 }, revive: { n: 'Revive', s: 'W', lv: 5, tgt: 'a1', eff: 'revive', pow: .25 }, recall: { n: 'Recall', s: 'W', lv: 5, tgt: 'aA', eff: 'exit' },
  bless2: { n: 'Blessing II', s: 'W', lv: 6, tgt: 'aA', eff: 'heal', pow: 140 }, sward: { n: 'Storm Ward', s: 'W', lv: 6, tgt: 'aA', eff: 'buff', st: 'rbolt' }, banish: { n: 'Banish', s: 'W', lv: 6, tgt: 'eA', eff: 'undead', pow: 300 },
  mend4: { n: 'Mend IV', s: 'W', lv: 7, tgt: 'a1', eff: 'heal', pow: 9999 }, holy: { n: 'Holy', s: 'W', lv: 7, tgt: 'e1', eff: 'dmg', el: 'holy', pow: 320 }, bless3: { n: 'Blessing III', s: 'W', lv: 7, tgt: 'aA', eff: 'heal', pow: 300 },
  rebirth: { n: 'Rebirth', s: 'W', lv: 8, tgt: 'a1', eff: 'revive', pow: 1 }, sanctuary: { n: 'Sanctuary', s: 'W', lv: 8, tgt: 'aA', eff: 'heal', pow: 600 }, award: { n: 'Prism Ward', s: 'W', lv: 8, tgt: 'aA', eff: 'buff', st: 'rall' },
  // black
  ember: { n: 'Ember', s: 'B', lv: 1, tgt: 'e1', eff: 'dmg', el: 'fire', pow: 26 }, spark: { n: 'Spark', s: 'B', lv: 1, tgt: 'e1', eff: 'dmg', el: 'bolt', pow: 26 }, lull: { n: 'Lull', s: 'B', lv: 1, tgt: 'eA', eff: 'stat', st: 'sleep', pow: 50 },
  blaze: { n: 'Blaze', s: 'B', lv: 2, tgt: 'eA', eff: 'dmg', el: 'fire', pow: 34 }, freeze: { n: 'Freeze', s: 'B', lv: 2, tgt: 'e1', eff: 'dmg', el: 'ice', pow: 62 }, weaken: { n: 'Weaken', s: 'B', lv: 2, tgt: 'e1', eff: 'debuff', st: 'atk', pow: 20 },
  thunder: { n: 'Thunder', s: 'B', lv: 3, tgt: 'eA', eff: 'dmg', el: 'bolt', pow: 52 }, hasten: { n: 'Hasten', s: 'B', lv: 3, tgt: 'a1', eff: 'buff', st: 'haste' }, bind: { n: 'Bind', s: 'B', lv: 3, tgt: 'e1', eff: 'stat', st: 'para', pow: 60 },
  glacier: { n: 'Glacier', s: 'B', lv: 4, tgt: 'eA', eff: 'dmg', el: 'ice', pow: 78 }, slumber: { n: 'Slumber', s: 'B', lv: 4, tgt: 'eA', eff: 'stat', st: 'sleep', pow: 75 }, warpout: { n: 'Warp Out', s: 'B', lv: 4, tgt: 'aA', eff: 'exit' },
  inferno: { n: 'Inferno', s: 'B', lv: 5, tgt: 'eA', eff: 'dmg', el: 'fire', pow: 115 }, quake: { n: 'Quake', s: 'B', lv: 5, tgt: 'eA', eff: 'dmg', el: 'earth', pow: 100 }, petrify: { n: 'Petrify', s: 'B', lv: 5, tgt: 'e1', eff: 'stat', st: 'stone', pow: 45 },
  tempest: { n: 'Tempest', s: 'B', lv: 6, tgt: 'eA', eff: 'dmg', el: 'bolt', pow: 155 }, fury: { n: 'Fury', s: 'B', lv: 6, tgt: 'a1', eff: 'buff', st: 'atk', pow: 25 }, doom: { n: 'Doom', s: 'B', lv: 6, tgt: 'e1', eff: 'kill', pow: 40 },
  blizzard: { n: 'Blizzard', s: 'B', lv: 7, tgt: 'eA', eff: 'dmg', el: 'ice', pow: 210 }, starfall: { n: 'Starfall', s: 'B', lv: 7, tgt: 'eA', eff: 'dmg', pow: 185 }, unmake: { n: 'Unmake', s: 'B', lv: 7, tgt: 'eA', eff: 'kill', pow: 30 },
  cataclysm: { n: 'Cataclysm', s: 'B', lv: 8, tgt: 'eA', eff: 'dmg', pow: 360 }, annihil: { n: 'Annihilate', s: 'B', lv: 8, tgt: 'e1', eff: 'dmg', pow: 700 }, dread: { n: 'Dread', s: 'B', lv: 8, tgt: 'eA', eff: 'kill', pow: 50 },
};
const SPELL_PRICE = [0, 100, 400, 1500, 3500, 7000, 12000, 20000, 32000];
// monster-only abilities
const MSKILL = {
  breathF: { n: 'Fire Breath', tgt: 'aA', el: 'fire', pow: 1.0 }, breathI: { n: 'Frost Breath', tgt: 'aA', el: 'ice', pow: 1.0 }, breathB: { n: 'Storm Breath', tgt: 'aA', el: 'bolt', pow: 1.0 },
  gaze: { n: 'Stone Gaze', tgt: 'a1', st: 'stone', ch: 35 }, glare: { n: 'Glare', tgt: 'a1', st: 'para', ch: 45 }, song: { n: 'Lullaby', tgt: 'aA', st: 'sleep', ch: 35 },
  ink: { n: 'Ink Cloud', tgt: 'aA', st: 'silence', ch: 40 }, drain: { n: 'Drain', tgt: 'a1', drain: true, pow: 1.2 }, quakeM: { n: 'Tremor', tgt: 'aA', el: 'earth', pow: .8 },
  void: { n: 'Void Pulse', tgt: 'aA', pow: 1.3 }, cyclone: { n: 'Cyclone', tgt: 'aA', pow: 1.1 }, tsunami: { n: 'Tidal Wave', tgt: 'aA', pow: 1.2 },
};

/* ---------------- items ---------------- */
// who: classes letters W M R S C B ; promoted classes get extra via PROMO_EQUIP
const PROMO_EQUIP = { WAR: 'WRS', MNK: 'M', ROG: 'RS', SPB: 'S', CLR: 'C', SOR: 'B' };
const CLASS_LETTER = { WAR: 'W', MNK: 'M', ROG: 'R', SPB: 'S', CLR: 'C', SOR: 'B' };
const ITEMS = {
  potion: { n: 'Potion', t: 'use', p: 40, heal: 30 }, hipotion: { n: 'Hi-Potion', t: 'use', p: 300, heal: 160 }, xpotion: { n: 'X-Potion', t: 'use', p: 1500, heal: 9999 },
  antidote: { n: 'Antidote', t: 'use', p: 60, cure: ['poison'] }, balm: { n: 'Stone Balm', t: 'use', p: 500, cure: ['stone'] }, waker: { n: 'Smelling Salt', t: 'use', p: 120, cure: ['sleep', 'para', 'silence'] },
  feather: { n: 'Phoenix Plume', t: 'use', p: 2500, revive: .3 },
  warpscroll: { n: 'Warp Scroll', t: 'warp', p: 1000 },   // field item: leaves a dungeon to the world map (like Warp Out / Recall)
  tent: { n: 'Tent', t: 'camp', p: 80, heal: 40 }, cottage: { n: 'Cottage', t: 'camp', p: 300, heal: 120 }, lodge: { n: 'Lodge', t: 'camp', p: 1200, heal: 9999, charges: true },
  // weapons: atk, acc, who, el, slay
  oakstaff: { n: 'Oak Staff', t: 'w', atk: 6, acc: 0, who: 'WMSCB' }, knife: { n: 'Knife', t: 'w', atk: 5, acc: 10, who: 'WRSB' }, mallet: { n: 'Mallet', t: 'w', atk: 9, acc: 0, who: 'WC' },
  rapier: { n: 'Rapier', t: 'w', atk: 9, acc: 5, who: 'WRS' }, nunchaku: { n: 'Nunchaku', t: 'w', atk: 12, acc: 0, who: 'M' }, shortsword: { n: 'Short Sword', t: 'w', atk: 14, acc: 10, who: 'W' },
  ironstaff: { n: 'Iron Staff', t: 'w', atk: 14, acc: 0, who: 'WMSC' }, scimitar: { n: 'Scimitar', t: 'w', atk: 15, acc: 5, who: 'WRS' }, handaxe: { n: 'Hand Axe', t: 'w', atk: 18, acc: 5, who: 'W' },
  longsword: { n: 'Longsword', t: 'w', atk: 21, acc: 10, who: 'WS' }, ironchucks: { n: 'Iron Nunchaku', t: 'w', atk: 18, acc: 0, who: 'M' }, hammer: { n: 'War Mallet', t: 'w', atk: 14, acc: 0, who: 'WC' },
  silverknife: { n: 'Silver Knife', t: 'w', atk: 14, acc: 15, who: 'WRSB', slay: 'undead' }, silversword: { n: 'Silver Sword', t: 'w', atk: 26, acc: 15, who: 'WS', slay: 'undead' },
  silverhammer: { n: 'Silver Hammer', t: 'w', atk: 22, acc: 5, who: 'WC', slay: 'undead' }, silveraxe: { n: 'Silver Axe', t: 'w', atk: 30, acc: 5, who: 'W' }, magestaff: { n: 'Mage Staff', t: 'w', atk: 18, acc: 0, who: 'SB' },
  greataxe: { n: 'Great Axe', t: 'w', atk: 36, acc: 5, who: 'W' }, falchion: { n: 'Falchion', t: 'w', atk: 32, acc: 15, who: 'WRS' }, runeblade: { n: 'Rune Blade', t: 'w', atk: 34, acc: 15, who: 'WS', slay: 'magic' },
  warhammer: { n: 'Iron Maul', t: 'w', atk: 30, acc: 5, who: 'WC' }, flamesword: { n: 'Flame Sword', t: 'w', atk: 42, acc: 20, who: 'WS', el: 'fire' }, frostsword: { n: 'Frost Sword', t: 'w', atk: 42, acc: 20, who: 'WS', el: 'ice' },
  sagestaff: { n: 'Sage Staff', t: 'w', atk: 30, acc: 10, who: 'SCB' }, dragonlance: { n: 'Dragon Lance', t: 'w', atk: 46, acc: 15, who: 'W', slay: 'dragon' }, steelchucks: { n: 'Steel Nunchaku', t: 'w', atk: 30, acc: 5, who: 'M' },
  thunderblade: { n: 'Thunder Blade', t: 'w', atk: 52, acc: 25, who: 'WRS', el: 'bolt' }, moonblade: { n: 'Moonblade', t: 'w', atk: 56, acc: 30, who: 'WR' }, holymace: { n: 'Holy Mace', t: 'w', atk: 42, acc: 15, who: 'C', slay: 'undead' },
  archstaff: { n: 'Arch Staff', t: 'w', atk: 40, acc: 15, who: 'B' }, kagero: { n: 'Kagero', t: 'w', atk: 72, acc: 40, who: 'WMRSCB' }, dawnblade: { n: 'Dawnblade', t: 'w', atk: 88, acc: 45, who: 'W', slay: 'all', promoOnly: true },
  // body armor
  cloth: { n: 'Cloth Tunic', t: 'a', def: 1, who: 'WMRSCB' }, leather: { n: 'Leather Vest', t: 'a', def: 4, who: 'WMRS' }, chain: { n: 'Chainmail', t: 'a', def: 15, who: 'WS' },
  ironplate: { n: 'Iron Plate', t: 'a', def: 24, who: 'W' }, silvermail: { n: 'Silver Mail', t: 'a', def: 18, who: 'WRS' }, knightplate: { n: 'Knight Plate', t: 'a', def: 34, who: 'W' },
  magerobe: { n: 'Mage Robe', t: 'a', def: 8, who: 'SCB' }, sagerobe: { n: 'Sage Robe', t: 'a', def: 18, who: 'SCB', res: 'all' }, dragonmail: { n: 'Dragon Mail', t: 'a', def: 42, who: 'W', res: 'fireice' },
  shadowgarb: { n: 'Shadow Garb', t: 'a', def: 26, who: 'RM' }, diamondplate: { n: 'Diamond Plate', t: 'a', def: 48, who: 'W' }, gi: { n: 'Master Gi', t: 'a', def: 10, who: 'M' },
  // shields
  buckler: { n: 'Buckler', t: 's', def: 2, who: 'WRS' }, ironshield: { n: 'Iron Shield', t: 's', def: 5, who: 'W' }, silvershield: { n: 'Silver Shield', t: 's', def: 9, who: 'WS' },
  flameshield: { n: 'Flame Shield', t: 's', def: 13, who: 'W', res: 'fire' }, iceshield: { n: 'Ice Shield', t: 's', def: 13, who: 'W', res: 'ice' }, aegisshield: { n: 'Aegis', t: 's', def: 18, who: 'WS', res: 'all' },
  // helms
  cap: { n: 'Cap', t: 'h', def: 1, who: 'WMRSCB' }, ironhelm: { n: 'Iron Helm', t: 'h', def: 3, who: 'W' }, silverhelm: { n: 'Silver Helm', t: 'h', def: 6, who: 'WS' },
  greathelm: { n: 'Great Helm', t: 'h', def: 10, who: 'W' }, ribbon: { n: 'Ribbon', t: 'h', def: 1, who: 'WMRSCB', immune: true }, circlet: { n: 'Circlet', t: 'h', def: 6, who: 'MRSCB' },
};
for (const k in ITEMS) { const it = ITEMS[k]; if (it.p === undefined) it.p = it.t === 'w' ? Math.round(Math.pow(it.atk, 1.75) * 6 / 5) * 5 : Math.round(Math.pow(it.def * 1.6, 1.75) * 6 / 5) * 5 + 10; }
ITEMS.kagero.p = 0; ITEMS.dawnblade.p = 0; ITEMS.ribbon.p = 0; ITEMS.aegisshield.p = 0; ITEMS.dragonmail.p = 0; ITEMS.diamondplate.p = 0; ITEMS.sagerobe.p = 0;
const KEY_ITEMS = {
  harp: 'Dawn Harp', eye: "Seer's Eye", draught: 'Waking Draught', akey: 'Arcane Key', powder: 'Blast Powder', crown: 'Elder Crown', garnet: 'Star Garnet', staff: 'Earthstaff',
  canoe: 'Canoe', float: 'Floatstone', sigil: 'Proof Sigil', sprite: 'Jarred Sprite', breath: 'Breathwater', cipher: 'Cipher Stone', cube: 'Rift Cube', chime: 'Wind Chime', starsteel: 'Starsteel',
};

/* ---------------- monsters ---------------- */
// id: [name, template, [main, dark, accent, eye], level, opts]
// opts: hp atk def agi (multipliers) weak res undead fly dragon boss fiend status(touch) spells/skills cast(chance) xp gil
const M = {
  gob: ['Gobbler', 'goblin', ['#58a838', '#306818', '#a87838'], 1], slm: ['Mire Slime', 'slime', ['#68c848', '#308818'], 1, { def: .5 }], pup: ['Wild Pup', 'wolf', ['#a87040', '#684020'], 2],
  bat: ['Cave Bat', 'bat', ['#7858a8', '#382868'], 2, { agi: 2, hp: .7, fly: 1 }], ggob: ['Grey Goblin', 'goblin', ['#909090', '#585858', '#605040'], 3], skel: ['Bonewalker', 'skull', ['#e8e8d8', '#a8a898'], 3, { undead: 1, weak: 'fire' }],
  brig: ['Brigand', 'goblin', ['#e8a070', '#c03030', '#303030'], 4], twolf: ['Thorn Wolf', 'wolf', ['#788048', '#404818'], 4], hornet: ['Hornet', 'insect', ['#f8c830', '#584010'], 5, { status: 'poison', fly: 1 }],
  viper: ['Viper', 'snake', ['#58a858', '#205020', '#e83030'], 5, { status: 'poison' }],
  crab: ['Reef Crab', 'crab', ['#e86838', '#983018'], 5, { def: 2, weak: 'bolt' }], serp: ['Sea Serpent', 'snake', ['#3888e8', '#184888', '#f8f8f8'], 6, { weak: 'bolt' }],
  brine: ['Brinekin', 'goblin', ['#48a8b8', '#186878', '#f8f8f8'], 6, { weak: 'bolt' }], fin: ['Razorfin', 'snake', ['#a0a8b8', '#506070', '#e83030'], 7, { atk: 1.3, weak: 'bolt' }],
  sap: ['Thornling', 'plant', ['#58a038', '#305818', '#e84890'], 6, { weak: 'fire', status: 'sleep' }], ogre: ['Ogre', 'brute', ['#c09858', '#806030', '#584028'], 8, { hp: 1.6, atk: 1.2, agi: .6 }],
  dusk: ['Duskhound', 'wolf', ['#504868', '#282038'], 7, { agi: 1.4 }], toad: ['Bog Toad', 'slime', ['#887830', '#584810'], 7, { status: 'poison' }], ghoul: ['Ghoul', 'skull', ['#90b878', '#587848'], 7, { undead: 1, weak: 'fire', status: 'para' }],
  lurk: ['Bog Lurker', 'slime', ['#9848a8', '#582868'], 8, { status: 'poison', hp: 1.2 }], gghoul: ['Grave Ghoul', 'skull', ['#c8a8e8', '#8868a8'], 9, { undead: 1, weak: 'fire', status: 'para' }],
  crawl: ['Crawler', 'insect', ['#c8c8a8', '#888868'], 9, { status: 'para' }], wraith: ['Marsh Wraith', 'ghost', ['#88c898', '#488858'], 10, { undead: 1, weak: 'holy', def: .5, spells: ['freeze'], cast: .25 }],
  bog: ['Bog Horror', 'elem', ['#509838', '#285818', '#c8e848'], 11, { boss: 1, hp: 3.5, atk: 1.4, status: 'poison', skills: ['ink'], cast: .3, weak: 'fire' }],
  archer: ['Dark Archer', 'mage', ['#384868', '#182038', '#c0c0c0'], 10, { spells: ['spark'], cast: .3 }], garg: ['Gargoyle', 'bat', ['#8888a0', '#484858'], 11, { def: 2, fly: 1 }],
  vaelis: ['Vaelis, Dark Elf', 'mage', ['#402870', '#180838', '#f8d838'], 12, { boss: 1, hp: 3.5, atk: 1.3, spells: ['thunder', 'freeze', 'lull'], cast: .5 }],
  rlizard: ['Rock Lizard', 'snake', ['#988870', '#584838', '#f8d838'], 10, { def: 2 }], hogre: ['Hill Ogre', 'brute', ['#a87858', '#684028', '#405028'], 11, { hp: 1.6, atk: 1.2, agi: .6 }],
  rgolem: ['Rubble Golem', 'golem', ['#988878', '#585048'], 13, { hp: 1.8, def: 2, agi: .5, weak: 'bolt' }], petr: ['Petrifier', 'snake', ['#68a888', '#306848', '#f8d838'], 13, { skills: ['gaze'], cast: .25 }],
  mummy: ['Mummy', 'skull', ['#d8c8a0', '#988860'], 12, { undead: 1, weak: 'fire', status: 'sleep' }], wyvern: ['Wyvern', 'dragon', ['#58a878', '#286848', '#f8d838'], 14, { fly: 1, dragon: 1 }],
  eelem: ['Earth Elemental', 'elem', ['#a07838', '#604018', '#c8a060'], 14, { hp: 1.5, res: 'earth', weak: 'bolt', skills: ['quakeM'], cast: .2 }],
  worm: ['Cave Worm', 'snake', ['#b07858', '#704030', '#f8f8f8'], 15, { hp: 1.5 }], basil: ['Basilisk', 'dragon', ['#789838', '#405818', '#e83030'], 15, { skills: ['gaze'], cast: .2, dragon: 1 }],
  shade: ['Shade', 'ghost', ['#707088', '#383848'], 16, { undead: 1, weak: 'holy', def: .5, status: 'para' }], ogrem: ['Ogre Mage', 'brute', ['#8858a8', '#482868', '#f8d838'], 16, { hp: 1.4, spells: ['blaze', 'freeze', 'lull'], cast: .4 }],
  baron: ['Night Baron', 'mage', ['#381828', '#100008', '#e83030'], 16, { boss: 1, hp: 3, atk: 1.4, undead: 1, weak: 'holy', skills: ['drain'], spells: ['lull'], cast: .35 }],
  morthis: ['Morthis, Fiend of Earth', 'skull', ['#a8c868', '#587828', '#f8d838', '#e83030'], 19, { cast: 0.45, fiend: 1, boss: 1, hp: 3, atk: 1.4, undead: 1, weak: 'fire', spells: ['glacier', 'slumber', 'quake', 'freeze'], cast: .55 }],
  saber: ['Sabercat', 'wolf', ['#e8b838', '#a07018', '#202020'], 17, { agi: 1.6 }], troll: ['Troll', 'brute', ['#68a858', '#386828', '#e83030'], 18, { hp: 2, atk: 1.2 }], mant: ['Manticore', 'dragon', ['#c87838', '#884018', '#e83030'], 18, { status: 'poison' }],
  snap: ['Snapjaw', 'crab', ['#58a8a8', '#286868'], 17, { def: 2.2, weak: 'bolt' }], naga: ['River Naga', 'snake', ['#48b8e8', '#186888', '#f8d838'], 18, { spells: ['freeze'], cast: .3, weak: 'bolt' }],
  flizard: ['Fire Lizard', 'snake', ['#e85818', '#982808', '#f8d838'], 19, { res: 'fire', weak: 'ice', skills: ['breathF'], cast: .2 }], hhound: ['Hellhound', 'wolf', ['#c82818', '#701008', '#f8d838'], 20, { res: 'fire', weak: 'ice', skills: ['breathF'], cast: .25 }],
  mgolem: ['Magma Golem', 'golem', ['#c84818', '#702008', '#f8d838'], 21, { hp: 1.8, def: 2, res: 'fire', weak: 'ice' }], felem: ['Fire Elemental', 'elem', ['#f87818', '#c03008', '#f8e858'], 21, { res: 'fire', weak: 'ice', spells: ['blaze'], cast: .35 }],
  rwyrm: ['Red Wyrm', 'dragon', ['#d82818', '#781008', '#f8d838'], 22, { boss: 1, hp: 3, atk: 1.4, dragon: 1, res: 'fire', weak: 'ice', skills: ['breathF'], cast: .4 }],
  pyrrha: ['Pyrrha, Fiend of Fire', 'elem', ['#f84818', '#a01808', '#f8e858', '#f8f8f8'], 23, { fiend: 1, boss: 1, hp: 3, atk: 1.4, res: 'fire', weak: 'ice', spells: ['inferno', 'blaze'], skills: ['breathF'], cast: .5 }],
  fwolf: ['Frost Wolf', 'wolf', ['#c8e8f8', '#6898c0', '#2848c8'], 21, { res: 'ice', weak: 'fire', skills: ['breathI'], cast: .2 }], igolem: ['Ice Golem', 'golem', ['#a8d8f8', '#5888c8'], 22, { hp: 1.8, def: 2, res: 'ice', weak: 'fire' }],
  fwraith: ['Frost Wraith', 'ghost', ['#c8f0f8', '#78a8c8'], 23, { undead: 1, weak: 'fire', spells: ['glacier'], cast: .3, def: .5 }],
  geye: ['Glacial Eye', 'eye', ['#88c8f8', '#3878c8', '#f8f8f8', '#2848c8'], 23, { boss: 1, hp: 3.5, atk: 1.3, res: 'ice', weak: 'fire', skills: ['glare', 'breathI'], spells: ['glacier'], cast: .5, fly: 1 }],
  sworm: ['Sand Worm', 'snake', ['#d8b868', '#987838', '#f8f8f8'], 22, { hp: 2 }], scorp: ['Scorpion', 'insect', ['#c86838', '#783818'], 22, { status: 'poison', def: 1.5 }],
  sknight: ['Spire Knight', 'knight', ['#9898b0', '#484868', '#e8e8f8'], 24, { def: 1.8 }], drake: ['Rotted Drake', 'dragon', ['#789870', '#384830', '#e8e8d8'], 25, { boss: 1, hp: 2.5, atk: 1.3, undead: 1, dragon: 1, weak: 'holy', skills: ['drain', 'breathI'], cast: .4 }],
  rzomb: ['Grave Drake', 'dragon', ['#98a888', '#586848', '#e8e8d8'], 24, { undead: 1, dragon: 1, weak: 'holy', hp: 1.5 }],
  fogre: ['Frost Ogre', 'brute', ['#e8e8f8', '#9898c0', '#2848c8'], 25, { hp: 2, atk: 1.3, res: 'ice', weak: 'fire' }], griff: ['Griffon', 'bat', ['#c8a058', '#886020'], 25, { fly: 1, agi: 1.5, weak: 'bolt' }],
  bear: ['Dire Bear', 'wolf', ['#684020', '#382008'], 26, { hp: 2, atk: 1.3 }],
  deep: ['Deepkin', 'goblin', ['#3878a8', '#184868', '#f8d838'], 26, { weak: 'bolt', spells: ['freeze'], cast: .2 }], welem: ['Water Elemental', 'elem', ['#38a8f8', '#1858b8', '#e8f8f8'], 27, { res: 'ice', weak: 'bolt', skills: ['tsunami'], cast: .2 }],
  eel: ['Giant Eel', 'snake', ['#588898', '#284858', '#f8d838'], 27, { hp: 1.8, weak: 'bolt', status: 'para' }], aeye: ['Abyss Eye', 'eye', ['#2848a8', '#101858', '#f8f8f8'], 28, { skills: ['gaze', 'ink'], cast: .3, fly: 1 }],
  krovath: ['Krovath, Fiend of Water', 'crab', ['#3868c8', '#182878', '#f8f8f8', '#e83030'], 28, { fiend: 1, boss: 1, hp: 3.5, atk: 1.8, weak: 'bolt', res: 'ice', skills: ['ink', 'tsunami'], spells: ['blizzard'], cast: .4 }],
  sentry: ['Clockwork Sentry', 'golem', ['#a8a8b8', '#585868', '#f8d838'], 27, { hp: 2, def: 2.5, weak: 'bolt' }], meye: ['Mind Eater', 'eye', ['#a858c8', '#582878', '#f8f8f8'], 27, { spells: ['slumber', 'thunder'], cast: .35, fly: 1 }],
  chim: ['Chimera', 'dragon', ['#c8a838', '#786018', '#e83030'], 28, { skills: ['breathF', 'breathI'], cast: .3 }], acol: ['Lich Acolyte', 'mage', ['#585878', '#282838', '#a8e848'], 28, { undead: 1, weak: 'holy', spells: ['glacier', 'inferno', 'slumber'], cast: .45 }],
  bwyrm: ['Blue Wyrm', 'dragon', ['#2858e8', '#102878', '#f8f8f8'], 29, { boss: 1, hp: 4, atk: 1.5, dragon: 1, res: 'bolt', skills: ['breathB'], cast: .45, fly: 1 }],
  ssent: ['Sky Sentinel', 'golem', ['#d8d8e8', '#7878a0', '#58c8f8'], 30, { hp: 2, def: 2.2, weak: 'bolt' }], selem: ['Storm Elemental', 'elem', ['#f8f8a8', '#a8a838', '#58c8f8'], 30, { res: 'bolt', spells: ['tempest'], cast: .35 }],
  veye: ['Void Eye', 'eye', ['#682888', '#300848', '#f8d838'], 30, { skills: ['gaze', 'glare'], spells: ['tempest'], cast: .35, fly: 1 }],
  warden: ['Ironwarden', 'golem', ['#585868', '#282830', '#e83030'], 34, { hp: 5, atk: 1.6, def: 2.5, skills: ['void'], cast: .35, xp: 4, gil: 4 }],
  zephyrax: ['Zephyrax, Fiend of Air', 'dragon', ['#a8e8f8', '#48a8c8', '#f8f8f8', '#e83030'], 32, { fiend: 1, boss: 1, hp: 5.5, atk: 1.7, fly: 1, dragon: 1, skills: ['breathF', 'breathI', 'breathB', 'cyclone'], spells: ['tempest'], cast: .55 }],
  dknight: ['Demon Knight', 'knight', ['#383848', '#101018', '#e83030'], 32, { def: 2, atk: 1.3 }], nmare: ['Nightmare', 'wolf', ['#282030', '#100810', '#e83030'], 32, { agi: 1.6, skills: ['song'], cast: .2 }],
  vwraith: ['Void Wraith', 'ghost', ['#583878', '#281048', '#e83030'], 33, { undead: 1, weak: 'holy', spells: ['blizzard', 'doom'], cast: .3, def: .5 }],
  corvane: ['Sir Corvane', 'knight', ['#787888', '#383848', '#c03030'], 3, { boss: 1, hp: 5, atk: 1.25, xp: 6 }],
  brisk: ['Captain Brisk', 'goblin', ['#e8a070', '#202020', '#c03030'], 5, { boss: 1, hp: 2.5, atk: 1.2 }],
  nullith: ['Nullith, the Endless', 'mage', ['#181018', '#080008', '#e8e8e8', '#e83030'], 38, { boss: 1, final: 1, hp: 5.5, atk: 1.9, spells: ['cataclysm', 'blizzard', 'inferno', 'tempest', 'doom'], skills: ['void', 'drain'], cast: .6 }],
};
const MONSTERS = {};
for (const id in M) {
  const [name, tpl, pal, lv, o = {}] = M[id];
  const hp = Math.round((6 + 3 * lv + 1.1 * lv * lv) * (o.hp || 1));
  MONSTERS[id] = {
    id, name, tpl, pal, lv, hp, atk: Math.round((6 + 3 * lv) * (o.atk || 1)), def: Math.round((1 + lv) * (o.def || 1)), agi: Math.round((5 + lv) * (o.agi || 1)),
    xp: Math.round(19 * Math.pow(lv, 1.6) * (o.boss ? (o.fiend ? 10 : 6) : 1) * (o.xp || 1) * (1 + (o.hp ? (o.hp - 1) * .4 : 0))),
    gil: Math.round((9 * lv + 1.5 * Math.pow(lv, 1.8)) * (o.boss ? 8 : 1) * (o.gil || 1)),
    weak: o.weak || '', res: o.res || '', undead: !!o.undead, dragon: !!o.dragon, boss: !!o.boss, fiend: !!o.fiend, final: !!o.final, status: o.status || '',
    spells: o.spells || [], skills: o.skills || [], cast: o.cast || 0, scale: o.boss ? 3 : (['brute', 'golem', 'dragon'].includes(tpl) && lv > 10 ? 2.5 : 2),
  };
}

/* ---------------- encounter tables ---------------- */
// each formation = list of [monster, min, max]
const TABLES = {
  c1: [[['gob', 2, 4]], [['slm', 2, 4]], [['pup', 1, 3]], [['gob', 1, 2], ['pup', 1, 2]], [['bat', 2, 4]], [['ggob', 1, 3]]],
  shrine: [[['skel', 2, 3]], [['bat', 3, 4]], [['ggob', 2, 3]], [['skel', 1, 2], ['bat', 1, 2]]],
  c1n: [[['brig', 2, 3]], [['twolf', 2, 3]], [['hornet', 2, 4]], [['viper', 1, 3]], [['ggob', 2, 3], ['twolf', 1, 2]]],
  sea1: [[['crab', 2, 3]], [['serp', 1, 2]], [['brine', 2, 4]], [['fin', 1, 2], ['brine', 1, 2]]],
  c2: [[['sap', 2, 4]], [['dusk', 2, 3]], [['toad', 2, 4]], [['ghoul', 2, 3]], [['ogre', 1, 2]], [['dusk', 1, 2], ['sap', 1, 2]]],
  marsh: [[['lurk', 2, 4]], [['gghoul', 2, 3]], [['crawl', 2, 3]], [['wraith', 1, 3]], [['ogre', 1, 1], ['toad', 2, 2]]],
  keep: [[['archer', 2, 3]], [['garg', 2, 3]], [['gghoul', 2, 3]], [['ogre', 1, 2], ['archer', 1, 1]]],
  c3: [[['rlizard', 2, 3]], [['hogre', 1, 2]], [['garg', 2, 3]], [['ogre', 2, 3]]],
  bay: [[['rgolem', 1, 2]], [['petr', 1, 3]], [['mummy', 2, 4]], [['wyvern', 1, 2]], [['hogre', 1, 2], ['petr', 1, 1]]],
  earth: [[['eelem', 1, 3]], [['worm', 1, 2]], [['basil', 1, 2]], [['shade', 2, 3]], [['ogrem', 1, 2]], [['mummy', 2, 3], ['shade', 1, 1]]],
  sea2: [[['fin', 2, 3]], [['serp', 2, 3]], [['snap', 1, 2]], [['naga', 1, 2]]],
  c4: [[['saber', 2, 3]], [['troll', 1, 2]], [['mant', 1, 2]], [['ogrem', 1, 2]], [['saber', 1, 2], ['troll', 1, 1]]],
  river: [[['snap', 2, 3]], [['naga', 1, 3]], [['eel', 1, 1]]],
  fire: [[['flizard', 2, 3]], [['hhound', 2, 3]], [['mgolem', 1, 2]], [['felem', 1, 3]], [['hhound', 1, 2], ['flizard', 1, 2]]],
  ice: [[['fwolf', 2, 3]], [['igolem', 1, 2]], [['fwraith', 1, 3]], [['fwolf', 1, 2], ['fwraith', 1, 1]]],
  desert: [[['sworm', 1, 2]], [['scorp', 2, 3]], [['sworm', 1, 1], ['scorp', 1, 2]]],
  spire: [[['sknight', 1, 3]], [['rzomb', 1, 2]], [['griff', 2, 3]], [['sknight', 1, 2], ['rzomb', 1, 1]]],
  north: [[['fogre', 1, 2]], [['griff', 2, 3]], [['bear', 1, 2]], [['chim', 1, 1]]],
  sunken: [[['deep', 2, 4]], [['welem', 1, 2]], [['eel', 1, 3]], [['aeye', 1, 2]], [['deep', 2, 2], ['welem', 1, 1]]],
  falls: [[['sentry', 1, 2]], [['meye', 1, 3]], [['eel', 1, 2]]],
  mirage: [[['chim', 1, 2]], [['acol', 1, 3]], [['meye', 2, 3]], [['sknight', 2, 3]]],
  sky: [[['ssent', 1, 2]], [['selem', 1, 3]], [['veye', 1, 2]], [['ssent', 1, 1], ['selem', 1, 2]], [['warden', 1, 1]]],
  past: [[['dknight', 1, 3]], [['nmare', 2, 3]], [['vwraith', 1, 2]], [['dknight', 1, 1], ['vwraith', 1, 1]]],
};

/* ---------------- shops ---------------- */
const SHOPS = {
  aldenmoor: { w: ['oakstaff', 'knife', 'mallet', 'rapier', 'nunchaku', 'shortsword'], a: ['cloth', 'leather', 'buckler', 'cap'], i: ['potion', 'antidote', 'tent'], wm: ['mend', 'aegis', 'lumen'], bm: ['ember', 'spark', 'lull'], inn: 30, clinic: 1 },
  halyard: { w: ['ironstaff', 'scimitar', 'handaxe', 'longsword', 'ironchucks', 'hammer'], a: ['leather', 'chain', 'ironshield', 'ironhelm', 'magerobe'], i: ['potion', 'antidote', 'tent', 'waker'], wm: ['purify', 'veil', 'hush'], bm: ['blaze', 'freeze', 'weaken'], inn: 60, clinic: 1 },
  sylvan: { w: ['silverknife', 'silversword', 'silverhammer', 'silveraxe', 'magestaff'], a: ['chain', 'ironplate', 'silvermail', 'silvershield', 'silverhelm', 'magerobe'], i: ['potion', 'hipotion', 'antidote', 'cottage', 'waker', 'warpscroll'], wm: ['mend2', 'bless', 'fward'], bm: ['thunder', 'hasten', 'bind'], inn: 120, clinic: 1 },
  grevmoor: { w: ['greataxe', 'falchion', 'runeblade', 'warhammer', 'steelchucks'], a: ['ironplate', 'silvermail', 'silvershield', 'silverhelm', 'gi'], i: ['hipotion', 'antidote', 'balm', 'cottage', 'waker', 'warpscroll'], wm: ['restore', 'iward', 'sanctum'], bm: ['glacier', 'slumber', 'warpout'], inn: 200, clinic: 1 },
  lunaris: { w: ['flamesword', 'frostsword', 'sagestaff', 'dragonlance'], a: ['knightplate', 'flameshield', 'iceshield', 'greathelm', 'circlet', 'shadowgarb'], i: ['hipotion', 'balm', 'cottage', 'lodge', 'feather', 'warpscroll'], wm: ['mend3', 'revive', 'recall'], bm: ['inferno', 'quake', 'petrify'], inn: 350, clinic: 1 },
  tidewick: { w: ['thunderblade', 'moonblade', 'holymace', 'archstaff'], a: ['knightplate', 'greathelm', 'circlet', 'shadowgarb'], i: ['hipotion', 'xpotion', 'balm', 'lodge', 'feather', 'warpscroll'], wm: ['bless2', 'sward', 'banish'], bm: ['tempest', 'fury', 'doom'], inn: 500, clinic: 1 },
  frostvale: { w: ['thunderblade', 'moonblade', 'holymace', 'archstaff'], a: ['knightplate', 'flameshield', 'iceshield', 'circlet'], i: ['xpotion', 'balm', 'lodge', 'feather', 'waker', 'warpscroll'], wm: ['mend4', 'holy', 'bless3'], bm: ['blizzard', 'starfall', 'unmake'], inn: 700, clinic: 1 },
  skyhold: { w: [], a: [], i: ['xpotion', 'lodge', 'feather', 'warpscroll'], wm: ['rebirth', 'sanctuary', 'award'], bm: ['cataclysm', 'annihil', 'dread'], inn: 900, clinic: 1 },
  caravan: { w: [], a: [], i: ['xpotion', 'lodge', 'feather', 'sprite', 'warpscroll'], wm: [], bm: [], inn: 0 },
};
ITEMS.sprite = { n: 'Jarred Sprite', t: 'key', p: 18000, key: 'sprite' };

/* ---------------- quests / bosses (reward ids) ---------------- */
const QUESTS = {
  rescue: 'Rescue Princess Elowen', ship: 'Free Port Halyard', crown: 'Recover the Elder Crown', eye: "Return Wenna's eye", prince: 'Wake the Elf Prince',
  powder: 'Find the Blast Powder', canal: 'Open the Hammerdeep canal', giant: 'Feed the Stone Giant', staff: 'Receive the Earthstaff', canoe: 'Counsel of the Sages',
  airship: 'Raise the airship', promote: 'Trial of the Dragon King', breath: 'Free the sprite', cube: 'Claim the Rift Cube', tongue: 'Learn the Old Tongue',
  chime: 'Receive the Wind Chime', dawnblade: 'Forge the Dawnblade', finale: 'Break the endless cycle',
};

/* ---------------- descriptions (Items / Key Items menus) ---------------- */
const KEY_DESC = {
  harp: "Elowen's gift. Its song opens a door through time at the Shrine of the Fallen altar.",
  eye: "Wenna the witch's stolen eye. Return it to her cave west of Port Halyard.",
  draught: 'Lifts a sleeping curse. Give it to the elf prince in Sylvanreach.',
  akey: 'Opens sealed doors, like the old vault in Aldenmoor Castle.',
  powder: 'Explosive. The dwarves of Hammerdeep need it to finish their canal.',
  crown: 'The lost Elder Crown. The "king" of Duskhold Keep wants it badly.',
  garnet: 'A red star gem. The hungry stone giant in the tunnel north of Grevmoor eats gems.',
  staff: "Oskar's staff. Breaks the stone seal deep inside Rotroot Cavern.",
  canoe: 'Lets you paddle rivers and lakes. Just walk into the water.',
  float: 'A stone that floats. Raises a ship of the sky at the Ashen Sands south of Lunaris.',
  sigil: 'Proof of courage from the Spire. Show it to Aurelion, the Dragon King, on his isle.',
  sprite: "A sprite in a jar. The spring keeper in Frostvale can set it free.",
  breath: 'Lets you breathe underwater. Dive in at the Undersea Spring south of Tidewick.',
  cipher: 'Written in the Old Tongue of the sky people. The scholar in Grevmoor can read it.',
  cube: 'Opens the warp at the top of the Mirage Spire, up to the Sky Citadel.',
  chime: 'Calms the howling winds that keep you out of the Mirage Spire in the desert.',
  starsteel: 'Metal that fell from the stars. The smith at Hammerdeep can forge it.',
};
const ITEM_DESC = {
  potion: 'Basic medicine', hipotion: 'Strong medicine', xpotion: 'Miracle medicine', antidote: 'Bitter herbs', balm: 'Softens stone flesh',
  waker: 'Sharp salts', feather: 'A burning red plume', tent: 'Camping gear', cottage: 'Folding cottage', lodge: 'A whole lodge in a bag',
  warpscroll: 'Escape scroll',
  silverknife: 'Blessed silver blade', silversword: 'Blessed silver blade', silverhammer: 'Blessed silver hammer',
  runeblade: 'Rune-etched, bites mages', flamesword: 'Wreathed in fire', frostsword: 'Cold as a glacier', dragonlance: 'Forged to slay dragons',
  thunderblade: 'Crackles with lightning', moonblade: 'Pale blade of moonlight', holymace: 'Smashes the undead', sagestaff: 'Staff of the sages', archstaff: 'Staff of the archmages',
  kagero: 'Legendary heat-haze blade', dawnblade: 'Starsteel sword of legend',
  sagerobe: 'Woven by the sages', dragonmail: 'Scales of a red wyrm', shadowgarb: 'Silent black garb', diamondplate: 'Plate of cut diamond', gi: 'A grandmaster\'s gi',
  flameshield: 'Cool to the touch', iceshield: 'Warm to the touch', aegisshield: 'The legendary shield', ribbon: 'A charm against all harm', circlet: 'A light silver circlet',
};

/* ---------------- COLOSSEUM (post-game) ----------------
   New gear: anyone can wear it, no level limits, cannot be sold.
   powers: dbl = attacks twice, dcast = casts twice for 1 charge, hst = Haste, bers = Berserk (4 auto-attacks, no magic/items),
           proc = [spell, chance] cast for free when the wearer attacks. Set bonus guard = damage taken multiplier.
   set = one of COLO_SETS; wearing all 4 pieces adds the set bonus. */
const COLO_SETS = {
  ronin: { n: 'Ronin', bonus: { hst: 1 }, d: 'HASTE' },
  echo: { n: 'Echo', bonus: { mpow: 1.5, hst: 1, guard: .5 }, d: 'SPELL +50% HASTE HALF DMG' },
  gale: { n: 'Gale', bonus: { dbl: 1 }, d: 'DOUBLE ATTACK' },
  ravager: { n: 'Ravager', bonus: { steal: .25 }, d: 'DRAIN 25% OF HITS' },
  saint: { n: 'Saint', bonus: { immune: 1, guard: .5 }, d: 'NO STATUS, HALF DMG' },
  jester: { n: 'Jester', bonus: { procx: 2 }, d: 'DOUBLE PROC CHANCE' },
};
const COLO_ITEMS = {
  // Ronin set — twin strikes
  roninblade: { n: 'Ronin Blade', t: 'w', atk: 84, acc: 40, set: 'ronin' }, roninmail: { n: 'Ronin Mail', t: 'a', def: 44, set: 'ronin' },
  twinfang: { n: 'Twinfang Bracer', t: 's', def: 15, dbl: 1, set: 'ronin' }, roninhelm: { n: 'Ronin Kabuto', t: 'h', def: 12, set: 'ronin' },
  // Echo set — double magic
  echorod: { n: 'Echo Rod', t: 'w', atk: 48, acc: 20, proc: ['tempest', .15], set: 'echo' }, echorobe: { n: 'Echo Robe', t: 'a', def: 30, res: 'all', set: 'echo' },
  echoprism: { n: 'Echo Prism', t: 's', def: 10, dcast: 1, set: 'echo' }, echocrown: { n: 'Echo Crown', t: 'h', def: 10, set: 'echo' },
  // Gale set — speed
  galedagger: { n: 'Gale Dagger', t: 'w', atk: 74, acc: 60, set: 'gale' }, galegarb: { n: 'Gale Garb', t: 'a', def: 34, set: 'gale' },
  galebuckler: { n: 'Gale Buckler', t: 's', def: 13, set: 'gale' }, wingedcap: { n: 'Winged Cap', t: 'h', def: 9, hst: 1, set: 'gale' },
  // Ravager set — berserk
  ravageraxe: { n: 'Ravager Axe', t: 'w', atk: 98, acc: 20, set: 'ravager' }, ravagerhide: { n: 'Ravager Hide', t: 'a', def: 46, set: 'ravager' },
  ravagerspikes: { n: 'Ravager Spikes', t: 's', def: 16, set: 'ravager' }, ravagermask: { n: 'Ravager Mask', t: 'h', def: 12, bers: 1, set: 'ravager' },
  // Saint set — strike and heal
  mercyblade: { n: 'Mercy Blade', t: 'w', atk: 78, acc: 35, proc: ['mend3', .3], set: 'saint' }, saintmail: { n: 'Saint Mail', t: 'a', def: 42, set: 'saint' },
  sanctumshield: { n: 'Sanctum Shield', t: 's', def: 17, proc: ['bless', .2], set: 'saint' }, halo: { n: 'Halo', t: 'h', def: 10, proc: ['restore', .15], set: 'saint' },
  // Jester set — tricks
  jesterknife: { n: 'Jester Knife', t: 'w', atk: 72, acc: 60, proc: ['doom', .15], set: 'jester' }, motley: { n: 'Motley', t: 'a', def: 30, proc: ['weaken', .2], set: 'jester' },
  jestermirror: { n: 'Jester Mirror', t: 's', def: 12, proc: ['hush', .2], set: 'jester' }, bellcap: { n: 'Bell Cap', t: 'h', def: 8, proc: ['lull', .2], set: 'jester' },
  // single pieces
  emberfang: { n: 'Emberfang', t: 'w', atk: 70, acc: 30, proc: ['inferno', .15] }, frostfang: { n: 'Frostfang', t: 'w', atk: 70, acc: 30, proc: ['glacier', .15] },
  stormfang: { n: 'Stormfang', t: 'w', atk: 70, acc: 30, proc: ['tempest', .12] }, quakemaul: { n: 'Quake Maul', t: 'w', atk: 76, acc: 10, proc: ['quake', .15] },
  mendermace: { n: 'Mender Mace', t: 'w', atk: 60, acc: 20, proc: ['mend3', .35] }, pilgrimstaff: { n: 'Pilgrim Staff', t: 'w', atk: 52, acc: 15, proc: ['bless2', .2] },
  starsaber: { n: 'Star Saber', t: 'w', atk: 80, acc: 35, proc: ['starfall', .1] }, doomreaver: { n: 'Doomreaver', t: 'w', atk: 76, acc: 25, proc: ['doom', .12] },
  holyavenger: { n: 'Holy Avenger', t: 'w', atk: 82, acc: 35, proc: ['holy', .2] }, twinblades: { n: 'Twin Blades', t: 'w', atk: 58, acc: 40, dbl: 1 },
  twinstar: { n: 'Twinstar Orb', t: 's', def: 10, dcast: 1 }, phoenixguard: { n: 'Phoenix Guard', t: 's', def: 15, proc: ['revive', .1] },
  mirrorhelm: { n: 'Mirror Helm', t: 'h', def: 11, proc: ['veil', .2] }, swifthood: { n: 'Swiftwind Hood', t: 'h', def: 8, hst: 1 },
};
for (const k in COLO_ITEMS) ITEMS[k] = Object.assign({ who: 'WMRSCB', p: 0, colo: 1 }, COLO_ITEMS[k]);
Object.assign(ITEM_DESC, {
  roninblade: 'Blade of a masterless knight', roninmail: 'Lacquered ronin armor', twinfang: 'Lets the wearer strike twice', roninhelm: 'Horned ronin helmet',
  echorod: 'Its spells ring twice', echorobe: 'Shimmers with echoes', echoprism: 'Every spell comes twice', echocrown: 'Hums with old magic',
  galedagger: 'Light as the wind', galegarb: 'Woven from storm silk', galebuckler: 'Barely there at all', wingedcap: 'Feathered cap of the wind',
  ravageraxe: 'Hungry iron axe', ravagerhide: 'Hide of a mad beast', ravagerspikes: 'A shield made to hit', ravagermask: 'Fills the wearer with rage',
  mercyblade: 'Wounds foes, mends friends', saintmail: 'Blessed white mail', sanctumshield: 'Glows with soft light', halo: 'A ring of holy light',
  jesterknife: 'A cruel little joke', motley: 'Patchwork of a thousand colors', jestermirror: 'Laughs back at you', bellcap: 'Jingles sleepily',
  emberfang: 'Bursts into flame', frostfang: 'Freezes what it cuts', stormfang: 'Calls down the storm', quakemaul: 'Shakes the ground',
  mendermace: 'Heals as it smashes', pilgrimstaff: 'Staff of a holy pilgrim', starsaber: 'Pulls stars from the sky', doomreaver: 'Reaps souls',
  holyavenger: 'Burns with holy fire', twinblades: 'A matched pair of blades', twinstar: 'Every spell comes twice', phoenixguard: 'Raises the fallen',
  mirrorhelm: 'Wraps the party in a veil', swifthood: 'Light as a breeze',
});
// the colosseum shop sells every existing item; the end-game items that can't be found in shops cost 50,000
const COLO_ENDGAME = ['kagero', 'dawnblade', 'ribbon', 'aegisshield', 'dragonmail', 'diamondplate', 'sagerobe'];
const COLO_PRICE = id => COLO_ENDGAME.includes(id) ? 50000 : ITEMS[id].p;
const COLO_SHOP = (() => {
  const base = Object.keys(ITEMS).filter(k => !ITEMS[k].colo && ITEMS[k].t !== 'key');
  const byP = (a, b) => COLO_PRICE(a) - COLO_PRICE(b);
  return {
    w: base.filter(k => ITEMS[k].t === 'w').sort(byP), a: base.filter(k => 'ash'.includes(ITEMS[k].t)).sort(byP),
    i: base.filter(k => ['use', 'camp', 'warp'].includes(ITEMS[k].t)).sort(byP),
  };
})();
SHOPS.colosseum = { w: COLO_SHOP.w, a: COLO_SHOP.a, i: COLO_SHOP.i, wm: [], bm: [], inn: 0, price: COLO_PRICE };

/* ---- wagers: every item has a fixed prize and a fixed opponent; 5% of wagers hit a jackpot (a random set piece) ---- */
const COLO_JACKPOT = .05;
const COLO_SET_PIECES = Object.keys(COLO_ITEMS).filter(k => COLO_ITEMS[k].set);
const COLO_PRIZE = {
  // end-game treasures -> set pieces
  kagero: 'roninblade', dawnblade: 'ravageraxe', ribbon: 'halo', aegisshield: 'twinfang', dragonmail: 'roninmail', diamondplate: 'ravagerhide', sagerobe: 'echorobe',
  // top shop gear -> single colosseum pieces
  thunderblade: 'stormfang', moonblade: 'starsaber', holymace: 'mendermace', archstaff: 'pilgrimstaff', flamesword: 'emberfang', frostsword: 'frostfang',
  dragonlance: 'holyavenger', sagestaff: 'twinstar', greataxe: 'quakemaul', falchion: 'twinblades', runeblade: 'doomreaver',
  knightplate: 'galegarb', shadowgarb: 'motley', flameshield: 'phoenixguard', iceshield: 'phoenixguard', greathelm: 'mirrorhelm', circlet: 'swifthood',
  feather: 'phoenixguard',
  // single colosseum pieces -> set pieces
  emberfang: 'roninhelm', frostfang: 'echoprism', stormfang: 'echocrown', quakemaul: 'ravagerspikes', mendermace: 'saintmail', pilgrimstaff: 'echorod',
  starsaber: 'galedagger', doomreaver: 'jesterknife', holyavenger: 'mercyblade', twinblades: 'galebuckler', twinstar: 'echoprism', phoenixguard: 'sanctumshield',
  mirrorhelm: 'wingedcap', swifthood: 'wingedcap',
  // set pieces -> other set pieces (every piece can be chased)
  roninblade: 'ravagermask', roninmail: 'galebuckler', twinfang: 'galedagger', roninhelm: 'bellcap',
  echorod: 'motley', echorobe: 'jestermirror', echoprism: 'twinfang', echocrown: 'halo',
  galedagger: 'roninblade', galegarb: 'saintmail', galebuckler: 'ravagerspikes', wingedcap: 'swifthood',
  ravageraxe: 'mercyblade', ravagerhide: 'roninmail', ravagerspikes: 'sanctumshield', ravagermask: 'ravageraxe',
  mercyblade: 'holyavenger', saintmail: 'galegarb', sanctumshield: 'echoprism', halo: 'echocrown',
  jesterknife: 'doomreaver', motley: 'bellcap', jestermirror: 'jesterknife', bellcap: 'motley',
};
// everything else: the item two steps up in its own group (by price); the top of a group falls back to a colosseum piece
(() => {
  const groups = { w: [], a: [], s: [], h: [], use: [] };
  for (const k in ITEMS) {
    const it = ITEMS[k]; if (it.colo || it.t === 'key' || COLO_ENDGAME.includes(k)) continue;
    (groups[['use', 'camp', 'warp'].includes(it.t) ? 'use' : it.t] || []).push(k);
  }
  const top = { w: 'twinblades', a: 'galegarb', s: 'twinstar', h: 'swifthood', use: 'phoenixguard' };
  for (const gk in groups) {
    const list = groups[gk].sort((a, b) => ITEMS[a].p - ITEMS[b].p);
    list.forEach((k, i) => { if (!COLO_PRIZE[k]) COLO_PRIZE[k] = list[i + 2] || top[gk]; });
  }
})();
// opponent strength follows the wager's value: cheap items = weak foes (good for leveling recruits), set pieces = fiend-class foes
const coloValue = id => ITEMS[id].colo ? (ITEMS[id].set ? 100000 : 80000) : COLO_ENDGAME.includes(id) ? 60000 : ITEMS[id].p;
const COLO_FOE = {};
(() => {
  const ids = Object.keys(COLO_PRIZE).sort((a, b) => coloValue(a) - coloValue(b) || (a < b ? -1 : 1));
  const tpl = Object.values(MONSTERS).filter(m => !m.final && m.id !== 'corvane' && m.id !== 'brisk').sort((a, b) => a.lv - b.lv);
  ids.forEach((id, i) => {
    const CL = Math.round(1 + 49 * Math.pow(i / (ids.length - 1), 1.15));
    const near = tpl.filter(m => Math.abs(m.lv - Math.min(CL, 32)) <= 2), pickT = near.length ? near : [tpl[tpl.length - 1]];
    const m = pickT[(id.length * 7 + id.charCodeAt(0)) % pickT.length];
    COLO_FOE[id] = { tpl: m.id, lv: CL };
  });
})();
// past level 25 the foes get much tougher (the set-piece fights are meant to need colosseum gear)
const COLO_TUNE = { hp: .07, atk: .012 };
function coloMonster(id) {
  const f = COLO_FOE[id], T = MONSTERS[f.tpl], L = f.lv;
  return Object.assign({}, T, {
    lv: L, name: T.name.split(',')[0], hp: Math.round((6 + 3 * L + 1.1 * L * L) * (1.5 + Math.max(0, L - 25) * COLO_TUNE.hp)), atk: Math.round((6 + 3 * L) * (1.1 + Math.max(0, L - 25) * COLO_TUNE.atk)), def: Math.round((1 + L) * 1.1), agi: Math.round(5 + L),
    xp: Math.round(19 * Math.pow(L, 1.6)), gil: 0, boss: false, fiend: false, final: false,
  });
}
