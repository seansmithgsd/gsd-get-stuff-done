'use strict';
/* Legend of the Four Crystals — engine: input, audio, maps, menus, battle, saves, rewards to the GSD village. */
const EMBED = new URLSearchParams(location.search).has('embed');
const cv = document.getElementById('cv'), g = cv.getContext('2d');
const Q = 4;   // internal resolution x4: pixel art stays crisp, HD art and backdrops get real detail
cv.width = 256 * Q; cv.height = 240 * Q; g.imageSmoothingEnabled = false;
const SW = 256, SH = 240;
const rnd = () => Math.random(), ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = a => a[Math.floor(Math.random() * a.length)];

/* =============================== INPUT =============================== */
const KEYMAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  KeyZ: 'a', Enter: 'a', Space: 'a', KeyJ: 'a', KeyX: 'b', Escape: 'b', Backspace: 'b', KeyK: 'b', KeyM: 'mute', KeyC: 'start', Tab: 'start' };
const held = {}, pressed = {}, holdT = {};
addEventListener('keydown', e => {
  const k = KEYMAP[e.code]; if (!k) return; e.preventDefault(); auInit();
  if (!held[k]) { pressed[k] = true; holdT[k] = 0; } held[k] = true;
  if (k === 'mute') toggleMute();
});
addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) held[k] = false; });
addEventListener('blur', () => { for (const k in held) held[k] = false; });
for (const b of document.querySelectorAll('[data-k]')) {
  const k = b.dataset.k;
  const down = e => { e.preventDefault(); auInit(); if (!held[k]) { pressed[k] = true; holdT[k] = 0; } held[k] = true; b.classList.add('on'); if (k === 'mute') toggleMute(); };
  const up = e => { e.preventDefault(); held[k] = false; b.classList.remove('on'); };
  b.addEventListener('pointerdown', down); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
}
// menu navigation: press, then auto-repeat while held
function nav(k) { if (pressed[k]) return true; if (held[k] && holdT[k] > 16 && holdT[k] % 5 === 0) return true; return false; }
const A = () => pressed.a, B = () => pressed.b;

/* =============================== AUDIO =============================== */
const AU = { ctx: null, on: true, cur: null, nextT: 0, pos: [0, 0], timer: null, master: null };
try { AU.on = localStorage.getItem('rpgMute') !== '1'; } catch (e) {}
function auInit() {
  if (!AU.ctx) { try { AU.ctx = new (window.AudioContext || window.webkitAudioContext)(); AU.master = AU.ctx.createGain(); AU.master.gain.value = AU.on ? 1 : 0; AU.master.connect(AU.ctx.destination); } catch (e) { return; } }
  if (AU.ctx.state === 'suspended') AU.ctx.resume();
  if (AU.want && AU.cur !== AU.want) playMusic(AU.want, true);
}
function toggleMute() { AU.on = !AU.on; try { localStorage.setItem('rpgMute', AU.on ? '0' : '1'); } catch (e) {} if (AU.master) AU.master.gain.value = AU.on ? 1 : 0; toast(AU.on ? 'SOUND ON' : 'SOUND OFF'); }
const NOTE = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
function freq(n) { const m = /^([A-G]#?)(\d)$/.exec(n); if (!m) return 0; return 440 * Math.pow(2, (NOTE[m[1]] + (+m[2] + 1) * 12 - 69) / 12); }
function tone(f, t, d, type = 'square', vol = .04) {
  if (!AU.ctx || !f) return;
  const o = AU.ctx.createOscillator(), v = AU.ctx.createGain(); o.type = type; o.frequency.value = f;
  v.gain.setValueAtTime(vol, t); v.gain.setValueAtTime(vol, t + d * .7); v.gain.linearRampToValueAtTime(0, t + d * .98);
  o.connect(v); v.connect(AU.master); o.start(t); o.stop(t + d);
}
function seq(s) { return s.trim().split(/\s+/).map(tk => { const [n, l] = tk.split('/'); return [n, +(l || 1)]; }); }
const MUSIC = {
  title: { bpm: 84, lead: seq('E4/2 A4/2 B4/2 C5/4 B4/2 A4/2 E5/4 D5/2 C5/2 B4/4 C5/2 B4/2 A4/2 G4/2 A4/8 r/4 C5/2 D5/2 E5/4 G5/2 F5/2 E5/4 D5/2 C5/2 D5/4 E5/2 D5/2 C5/2 B4/2 A4/8 r/4'),
    bass: seq('A2/4 E3/4 F2/4 C3/4 G2/4 D3/4 A2/4 E3/4') },
  world: { bpm: 128, lead: seq('C5/2 D5/1 E5/1 G5/2 E5/2 D5/2 C5/2 A4/4 G4/2 A4/2 C5/2 D5/2 E5/6 r/2 F5/2 E5/1 D5/1 C5/2 D5/2 E5/2 G4/2 A4/4 C5/2 B4/2 A4/2 B4/2 C5/8 E5/2 F5/2 G5/4 A5/2 G5/2 E5/4 D5/2 E5/2 F5/2 E5/2 D5/2 C5/2 D5/4 E5/2 D5/2 C5/2 A4/2 G4/4 A4/2 B4/2 C5/8'),
    bass: seq('C3/2 G3/2 E3/2 G3/2 A2/2 E3/2 C3/2 E3/2 F2/2 C3/2 A2/2 C3/2 G2/2 D3/2 B2/2 D3/2') },
  town: { bpm: 108, lead: seq('G4/2 B4/2 D5/2 B4/2 C5/2 E5/2 D5/4 B4/2 A4/2 G4/2 A4/2 B4/6 r/2 G4/2 B4/2 D5/2 G5/2 F#5/2 E5/2 D5/4 C5/2 B4/2 A4/2 F#4/2 G4/6 r/2'),
    bass: seq('G2/4 D3/4 C3/4 G2/4 E2/4 B2/4 D3/4 D3/4') },
  dungeon: { bpm: 92, lead: seq('A4/2 r/1 A4/1 C5/2 B4/2 G#4/4 E4/4 A4/2 B4/2 C5/2 D5/2 E5/4 r/4 F5/2 E5/2 D5/2 C5/2 B4/4 G#4/4 A4/2 G#4/2 E4/2 F4/2 E4/8'),
    bass: seq('A2/2 A2/2 E2/2 E2/2 F2/2 F2/2 E2/2 E2/2'), type: 'triangle' },
  battle: { bpm: 168, lead: seq('E5/1 E5/1 r/1 E5/1 D5/1 E5/1 G5/2 E5/1 D5/1 C5/1 D5/1 E5/2 B4/2 C5/1 C5/1 r/1 C5/1 B4/1 C5/1 E5/2 D5/1 C5/1 B4/1 C5/1 D5/2 G4/2 A4/1 B4/1 C5/1 D5/1 E5/2 G5/2 F5/1 E5/1 D5/1 C5/1 B4/2 G#4/2 A4/1 B4/1 C5/1 B4/1 A4/2 E5/2 A5/4 r/4'),
    bass: seq('A2/1 A3/1 A2/1 A3/1 A2/1 A3/1 A2/1 A3/1 F2/1 F3/1 F2/1 F3/1 G2/1 G3/1 G2/1 G3/1') },
  boss: { bpm: 152, lead: seq('D5/1 F5/1 A5/2 G#5/1 A5/1 G5/2 F5/1 E5/1 D5/2 C#5/2 D5/1 E5/1 F5/2 E5/1 F5/1 G5/2 A5/2 A#5/2 A5/4 D5/1 F5/1 A5/2 G5/1 F5/1 E5/2 C#5/2 E5/2 D5/8'),
    bass: seq('D2/1 D3/1 D2/1 D3/1 A#1/1 A#2/1 A#1/1 A#2/1 C2/1 C3/1 C2/1 C3/1 A1/1 A2/1 A1/1 A2/1') },
  victory: { bpm: 140, once: 1, lead: seq('C5/1 C5/1 C5/1 C5/3 G#4/3 A#4/3 C5/2 A#4/1 C5/6'), bass: seq('C3/3 C3/3 G#2/3 A#2/3 C3/6') },
  air: { bpm: 140, lead: seq('E5/2 G5/2 A5/2 B5/2 A5/4 E5/4 D5/2 E5/2 G5/2 E5/2 D5/4 B4/4 C5/2 D5/2 E5/2 G5/2 A5/4 C6/4 B5/2 A5/2 G5/2 E5/2 A5/8'),
    bass: seq('A2/4 E3/4 G2/4 D3/4 F2/4 C3/4 E2/4 B2/4') },
};
function playMusic(name, force) {
  AU.want = name;
  if (!AU.ctx || (AU.cur === name && !force)) return;
  AU.cur = name; AU.pos = [0, 0]; AU.nextT = [AU.ctx.currentTime + .05, AU.ctx.currentTime + .05];
  if (!AU.timer) AU.timer = setInterval(musicTick, 60);
}
function musicTick() {
  if (!AU.ctx || !AU.cur) return;
  const m = MUSIC[AU.cur], spb = 60 / m.bpm / 2, ahead = AU.ctx.currentTime + .25;
  [m.lead, m.bass].forEach((track, ti) => {
    while (AU.nextT[ti] < ahead) {
      if (AU.pos[ti] >= track.length) { if (m.once) { if (ti === 0) { AU.cur = null; } return; } AU.pos[ti] = 0; }
      const [n, l] = track[AU.pos[ti]++], d = l * spb;
      if (n !== 'r') tone(freq(n), AU.nextT[ti], d * .92, ti ? 'triangle' : (m.type || 'square'), ti ? .07 : .035);
      AU.nextT[ti] += d;
    }
  });
}
function stopMusic() { AU.cur = null; AU.want = null; }
function sfx(n) {
  if (!AU.ctx) return; const t = AU.ctx.currentTime;
  const S = {
    cur: () => tone(1320, t, .03, 'square', .03), ok: () => { tone(880, t, .05); tone(1320, t + .05, .06); }, no: () => tone(150, t, .12, 'square', .05),
    hit: () => { tone(220, t, .05, 'sawtooth', .06); tone(110, t + .04, .08, 'sawtooth', .05); }, crit: () => { tone(330, t, .05, 'sawtooth', .07); tone(165, t + .05, .1, 'sawtooth', .06); },
    miss: () => tone(600, t, .05, 'triangle', .04), magic: () => { for (let i = 0; i < 6; i++) tone(500 + i * 160, t + i * .03, .05, 'square', .03); },
    heal: () => { for (let i = 0; i < 5; i++) tone(700 + i * 120, t + i * .05, .08, 'triangle', .05); }, enc: () => { for (let i = 0; i < 8; i++) tone(200 + (i % 2) * 300, t + i * .04, .04, 'square', .04); },
    step: () => {}, chest: () => { tone(660, t, .06); tone(880, t + .07, .06); tone(1100, t + .14, .1); }, coin: () => { tone(1320, t, .05); tone(1760, t + .05, .08); },
    level: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * .08, .1, 'square', .04)); }, die: () => { for (let i = 0; i < 6; i++) tone(300 - i * 40, t + i * .05, .06, 'sawtooth', .05); },
    bump: () => tone(90, t, .06, 'square', .04), run: () => { for (let i = 0; i < 4; i++) tone(800 - i * 150, t + i * .04, .04, 'triangle', .04); },
  };
  (S[n] || S.cur)();
}

/* =============================== PARENT (GSD village) LINK =============================== */
function tell(m) { try { if (parent !== window) parent.postMessage(m, location.origin); } catch (e) {} }
let TOASTS = [];
function toast(s) { TOASTS.push({ s, t: 150 }); }
addEventListener('message', e => {
  if (e.origin !== location.origin || !e.data) return;
  const d = e.data;
  if (d.t === 'pause') { if (AU.ctx) AU.ctx.suspend(); }
  if (d.t === 'reward') toast(d.msg);
  if (d.t === 'rpgState' && MODE === 'title') {
    const saves = d.saves || [d.save];
    for (let n = 1; n <= SLOTS; n++) {
      const sv = saves[n - 1]; if (!sv || !sv.party) continue;
      const local = loadLocal(n);
      if (!local || (sv.saved || 0) > (local.saved || 0)) { try { localStorage.setItem(slotKey(n), JSON.stringify(sv)); } catch (er) {} }
    }
    UI.length = 0; titleMenu = null;
  }
});
addEventListener('focus', () => { if (AU.ctx && AU.ctx.state === 'suspended') AU.ctx.resume(); });

/* =============================== GAME STATE =============================== */
let G = null;               // the save
let MODE = 'title';         // title create map battle scene ending
const R = { world: null, docks: null, map: null, mv: null, enc: 20, anim: 0, flash: 0, npcs: [], fadeIn: 0 };
function newGame(party) {
  party.forEach((c, i) => { c.uid = i; });
  G = { v: 1, party, gil: 400, inv: { potion: 2, antidote: 1 }, keys: {}, flags: {}, beaten: {}, opened: {}, earned: {}, crystals: {},
    pos: { m: 'world', x: LOCS.aldenmoor.x, y: LOCS.aldenmoor.y + 1, f: 0 }, dir: 0, veh: 'foot', ship: null, air: null, steps: 0, time: 0, saved: 0 };
}
function mkChar(name, cls) {
  const C = CLASSES[cls], [hp, str, agi, int, vit, lck] = C.base;
  const c = { name, cls, promo: 0, lv: 1, xp: 0, hp, mhp: hp, str, agi, int, vit, lck, eq: { w: null, a: 'cloth', s: null, h: null }, spells: [], ch: [0, 0, 0, 0, 0, 0, 0, 0, 0], st: {} };
  if (cls === 'WAR') c.eq.w = 'shortsword'; else if (cls === 'ROG') c.eq.w = 'knife'; else if (cls === 'SPB') c.eq.w = 'rapier'; else if (cls === 'CLR') c.eq.w = 'mallet'; else if (cls === 'SOR') c.eq.w = 'knife';
  if (cls === 'CLR') c.spells.push('mend'); if (cls === 'SOR') c.spells.push('ember'); if (cls === 'SPB') c.spells.push('ember');
  refill(c); return c;
}
// 3 save slots: slot 1 keeps the original 'rpgSave' key so existing saves land in slot 1
const SLOTS = 3; let SLOT = 1;
function slotKey(n) { return n === 1 ? 'rpgSave' : 'rpgSave' + n; }
function loadLocal(n) { try { const s = JSON.parse(localStorage.getItem(slotKey(n || SLOT)) || 'null'); return s && s.party ? s : null; } catch (e) { return null; } }
function save(quiet) {
  if (!G) return; G.saved = Date.now(); G.slot = SLOT;
  try { localStorage.setItem(slotKey(SLOT), JSON.stringify(G)); } catch (e) {}
  tell({ t: 'rpgSave', slot: SLOT, save: G });
  if (!quiet) toast('GAME SAVED');
}
function reward(id, kind, label) {
  if (!G || G.earned[id]) return; G.earned[id] = { kind, label };
  tell({ t: 'rpgReward', id, kind, label });
}
function resendRewards() { if (!G) return; for (const id in G.earned) tell({ t: 'rpgReward', id, kind: G.earned[id].kind, label: G.earned[id].label }); }

/* =============================== CHARACTER MATH =============================== */
const alive = c => c.hp > 0 && !c.st.stone;
const able = c => alive(c) && !c.st.sleep && !c.st.para;
function clsName(c) { const C = CLASSES[c.cls]; return c.promo ? C.p : C.n; }
function magInfo(c) { const C = CLASSES[c.cls]; return c.promo ? (C.pmag || C.mag) : C.mag; }
function maxCharges(c, s) {
  const m = magInfo(c); if (!m || s > m[1]) return 0;
  const L = c.lv * m[2]; return clamp(Math.floor((L - (s - 1) * 4 + 3) / 2), 0, 9);
}
function refill(c) { for (let s = 1; s <= 8; s++) c.ch[s] = maxCharges(c, s); }
function canLearn(c, sp) {
  const S = SPELLS[sp], m = magInfo(c); if (!m || !m[0].includes(S.s) || S.lv > m[1]) return false;
  if (c.spells.includes(sp)) return false;
  return c.spells.filter(x => SPELLS[x].lv === S.lv).length < 3;
}
function letters(c) { return CLASS_LETTER[c.cls] + (c.promo ? PROMO_EQUIP[c.cls] : ''); }
function canEquip(c, id) {
  const it = ITEMS[id]; if (!it || !'wash'.includes(it.t)) return false;
  if (it.promoOnly && !(c.promo && c.cls === 'WAR')) return false;
  return [...letters(c)].some(l => it.who.includes(l));
}
function unarmed(c) { return CLASSES[c.cls].unarmed && !c.eq.w; }
function atkOf(c) { const w = c.eq.w ? ITEMS[c.eq.w].atk : 0; return (unarmed(c) ? c.lv * 2 + 4 : w) + Math.floor(c.str / 2); }
function accOf(c) { return (c.eq.w ? ITEMS[c.eq.w].acc : 10) + c.lv + Math.floor(c.agi / 4); }
function defOf(c) {
  let d = 0; for (const s of ['a', 's', 'h']) if (c.eq[s]) d += ITEMS[c.eq[s]].def;
  if (CLASSES[c.cls].unarmed && (!c.eq.a || c.eq.a === 'cloth' || c.eq.a === 'gi')) d += c.lv;
  return d + Math.floor(c.vit / 8);
}
function evaOf(c) { return 10 + Math.floor(c.agi / 2) + (c.cls === 'ROG' ? 8 : 0); }
function hitsOf(c) { const C = CLASSES[c.cls]; let h = 1 + Math.floor(c.lv * C.hit * (unarmed(c) ? 2 : 1)); if (c.promo && 'WARROGMNK'.includes(c.cls)) h++; return h; }
function resOf(c) {
  const r = new Set();
  for (const s of ['a', 's', 'h']) { const it = c.eq[s] && ITEMS[c.eq[s]]; if (it && it.res) { if (it.res === 'all') ['fire', 'ice', 'bolt', 'earth'].forEach(x => r.add(x)); else if (it.res === 'fireice') { r.add('fire'); r.add('ice'); } else r.add(it.res); } }
  return r;
}
function immune(c) { return c.eq.h === 'ribbon' || hasPow(c, 'immune'); }
// ---- colosseum gear powers (see COLO_ITEMS in data.js) ----
function eqList(c) { return c.eq ? ['w', 'a', 's', 'h'].map(s => c.eq[s] && ITEMS[c.eq[s]]).filter(Boolean) : []; }
function fullSet(c) { const L = eqList(c); if (L.length < 4) return null; const s = L[0].set; return s && L.every(it => it.set === s) ? s : null; }
function hasPow(c, k) { if (eqList(c).some(it => it[k])) return true; const s = fullSet(c); return !!(s && COLO_SETS[s].bonus[k]); }
function setBonus(c, k, def) { const s = fullSet(c); return s && COLO_SETS[s].bonus[k] !== undefined ? COLO_SETS[s].bonus[k] : def; }
function hasted(c) { return !!(c.buf && c.buf.haste) || hasPow(c, 'hst'); }
function berserk(c) { return hasPow(c, 'bers'); }
function attackReps(c) { return berserk(c) ? 4 : hasPow(c, 'dbl') ? 2 : 1; }      // haste doubles the hits inside each attack
function castReps(c) { return (hasPow(c, 'dcast') ? 2 : 1) * (hasted(c) ? 2 : 1); }
function spellMult(c) { return setBonus(c, 'mpow', 1); }
function guardOf(c) { return setBonus(c, 'guard', 1); }   // damage taken multiplier (caster sets)
function procList(c) { const x = setBonus(c, 'procx', 1); return eqList(c).filter(it => it.proc).map(it => [it.proc[0], Math.min(.9, it.proc[1] * x), it.n]); }
// the set bonus only turns on with all 4 pieces worn
function setLine(set) { return `ALL 4 ${COLO_SETS[set].n.toUpperCase()}: ${COLO_SETS[set].d}`; }
function powText(it) {
  const p = [];
  if (it.dbl) p.push('DOUBLE ATTACK'); if (it.dcast) p.push('DOUBLE CAST'); if (it.hst) p.push('HASTE'); if (it.bers) p.push('BERSERK');
  if (it.proc) p.push(`${Math.round(it.proc[1] * 100)}% ${SPELLS[it.proc[0]].n.toUpperCase()}`);
  return p.join(' ');
}
function gainLevel(c) {
  const C = CLASSES[c.cls];
  c.lv++; const hp = Math.max(2, Math.round(C.hpg * (.7 + rnd() * .6) + c.vit / 8));
  c.mhp += hp; c.hp += hp;
  const keys = ['str', 'agi', 'int', 'vit', 'lck'], up = [];
  keys.forEach((k, i) => { if (rnd() < C.g[i]) { c[k]++; up.push(k); } if (c.promo && rnd() < .2) c[k]++; });
  refill(c); return { hp, up };
}
function promote(c) { c.promo = 1; c.str += 4; c.agi += 3; c.int += 4; c.vit += 4; c.mhp += 30; c.hp += 30; refill(c); }

/* =============================== WINDOWS =============================== */
function win(x, y, w, h) {
  g.fillStyle = '#000'; g.fillRect(x, y, w, h);
  g.fillStyle = '#2038ec'; g.fillRect(x + 2, y + 2, w - 4, h - 4);
  g.fillStyle = '#fff'; g.fillRect(x + 3, y + 2, w - 6, 1); g.fillRect(x + 3, y + h - 3, w - 6, 1); g.fillRect(x + 2, y + 3, 1, h - 6); g.fillRect(x + w - 3, y + 3, 1, h - 6);
}
function hand(x, y) {
  g.fillStyle = '#000'; g.fillRect(x, y, 9, 7);
  g.fillStyle = '#fff'; g.fillRect(x + 1, y + 2, 5, 3); g.fillRect(x + 6, y + 1, 2, 5); g.fillRect(x + 1, y + 1, 3, 1);
  g.fillStyle = '#a0a0a0'; g.fillRect(x + 2, y + 4, 4, 1);
}
const UI = [];   // modal stack: {update, draw}
function push(u) { UI.push(u); return u; }
function pop(u) { const i = UI.lastIndexOf(u); if (i >= 0) UI.splice(i, 1); }
// list menu
function menu(o) {
  // o: x y w h items[{t, r, dis, col}] cols onSel(i,m) onCancel(m) title rows sel
  const m = Object.assign({ cols: 1, sel: 0, top: 0, lh: 10 }, o);
  m.rowsVis = m.rows || Math.floor((m.h - 12 - (m.title ? 11 : 0)) / m.lh);   // a title takes a row: never draw a row past the window's bottom edge
  m.update = () => {
    const n = m.items.length; if (!n) { if (B() || A()) { pop(m); m.onCancel && m.onCancel(m); } return; }
    const c = m.cols;
    if (nav('down')) { m.sel = (m.sel + c) % (Math.ceil(n / c) * c); if (m.sel >= n) m.sel = m.sel % c; sfx('cur'); }
    if (nav('up')) { m.sel -= c; if (m.sel < 0) { m.sel += Math.ceil(n / c) * c; while (m.sel >= n) m.sel -= c; } sfx('cur'); }
    if (c > 1 && nav('right')) { m.sel = (m.sel + 1) % n; sfx('cur'); }
    if (c > 1 && nav('left')) { m.sel = (m.sel - 1 + n) % n; sfx('cur'); }
    if (m.onLR && !(c > 1)) { if (nav('left')) m.onLR(-1, m); if (nav('right')) m.onLR(1, m); }
    const row = Math.floor(m.sel / c); if (row < m.top) m.top = row; if (row >= m.top + m.rowsVis) m.top = row - m.rowsVis + 1;
    if (A()) { const it = m.items[m.sel]; if (it.dis) { sfx('no'); return; } sfx('ok'); m.onSel && m.onSel(m.sel, m); }
    else if (B()) { if (m.noCancel) return; sfx('cur'); pop(m); m.onCancel && m.onCancel(m); }
  };
  m.draw = () => {
    win(m.x, m.y, m.w, m.h);
    let y0 = m.y + 6; if (m.title) { txt(g, m.title, m.x + 8, y0, '#f8d838'); y0 += 11; }
    const cw = Math.floor((m.w - 16) / m.cols);
    const first = m.top * m.cols, last = Math.min(m.items.length, first + m.rowsVis * m.cols);
    for (let i = first; i < last; i++) {
      const it = m.items[i], col = (i - first) % m.cols, row = Math.floor((i - first) / m.cols);
      const x = m.x + 14 + col * cw, y = y0 + row * m.lh;
      txt(g, it.t, x, y, it.dis ? '#8890b8' : (it.col || '#fff'));
      if (it.r !== undefined) { const s = String(it.r); txt(g, s, m.x + m.w - 8 - s.length * 6 - (m.cols > 1 ? (m.cols - 1 - col) * cw : 0), y, it.dis ? '#8890b8' : '#fff'); }
      if (i === m.sel && UI[UI.length - 1] === m && (R.anim >> 4) % 4 !== 3) hand(x - 11, y);
      else if (i === m.sel && UI[UI.length - 1] !== m) hand(x - 11, y);
    }
    // more-rows arrows sit on the window frame so they never cover a row's text or count
    const ax = m.x + m.w - 12;
    if (m.top > 0) for (let k = 0; k < 3; k++) px(g, '#f8d838', ax + 2 - k, m.y + k, 1 + k * 2, 1);
    if (last < m.items.length) for (let k = 0; k < 3; k++) px(g, '#f8d838', ax + k, m.y + m.h - 3 + k, 5 - k * 2, 1);
    m.extra && m.extra(m);
  };
  return push(m);
}
// message box: text pages, then cb
function say(text, cb, opt = {}) {
  const lines = wrap(text, 38), pages = []; for (let i = 0; i < lines.length; i += 4) pages.push(lines.slice(i, i + 4));
  const m = { p: 0, t: 0, cb };
  m.update = () => { m.t++; if ((A() || B()) && m.t > 6) { sfx('cur'); m.p++; m.t = 0; if (m.p >= pages.length) { pop(m); cb && cb(); } } };
  m.draw = () => {
    const y = opt.top ? 4 : 172; win(4, y, 248, 62);
    const pg = pages[m.p] || [], shown = Math.floor(m.t * 2.5);
    let n = 0; pg.forEach((ln, i) => { const s = ln.slice(0, Math.max(0, shown - n)); n += ln.length; txt(g, s, 14, y + 9 + i * 11); });
    if (shown >= n && (R.anim >> 3) % 2) txt(g, 'V', 236, y + 50, '#f8d838');
  };
  return push(m);
}
function sayAll(list, cb) { const next = i => i >= list.length ? (cb && cb()) : say(list[i], () => next(i + 1)); next(0); }
function confirm(q, yes, no) {
  say(q, () => menu({ x: 180, y: 128, w: 70, h: 40, items: [{ t: 'YES' }, { t: 'NO' }], onSel: (i, m) => { pop(m); i === 0 ? yes() : (no && no()); }, onCancel: () => no && no() }));
}

/* =============================== TITLE / CREATE =============================== */
let titleMenu = null;
function drawStars() { for (let i = 0; i < 60; i++) { const x = Math.floor(hsh(i, 1) * 256), y = Math.floor(hsh(i, 2) * 240); if ((R.anim + i * 7) % 90 > 4) px(g, i % 5 ? '#6878c8' : '#fff', x, y); } }
function titleUpdate() {
  if (!titleMenu) {
    let has = false; for (let n = 1; n <= SLOTS; n++) if (loadLocal(n)) has = true;
    titleMenu = menu({ x: 80, y: 150, w: 96, h: 40, items: [{ t: 'NEW GAME' }, { t: 'CONTINUE', dis: !has }], sel: has ? 1 : 0, noCancel: true,
      onSel: (i) => { auInit(); slotMenu(i === 0); } });
  }
}
function slotLabel(n) {
  const s = loadLocal(n); if (!s) return { t: `SLOT ${n}  - EMPTY -`, empty: true };
  const t = Math.floor(s.time || 0), hm = `${Math.floor(t / 3600)}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}`;
  return { t: `SLOT ${n}  ${s.party[0].name} LV${s.party[0].lv}`, r: hm };
}
function slotMenu(isNew) {
  const items = []; for (let n = 1; n <= SLOTS; n++) { const L = slotLabel(n); items.push({ t: L.t, r: L.r, dis: !isNew && L.empty }); }
  let sel = 0; if (!isNew) { let best = 0; for (let n = 1; n <= SLOTS; n++) { const s = loadLocal(n); if (s && (s.saved || 0) >= best) { best = s.saved || 0; sel = n - 1; } } }
  menu({ x: 28, y: 100, w: 200, h: 56, title: isNew ? 'NEW GAME - PICK A SLOT' : 'CONTINUE - PICK A SLOT', items, sel,
    onSel: (i, m) => {
      const n = i + 1;
      const go = () => { UI.length = 0; titleMenu = null; SLOT = n; if (isNew) startCreate(); else { G = loadLocal(n); migrate(); enterSaved(); } };
      if (isNew && loadLocal(n)) { pop(m); confirm(`Slot ${n} has a save. A new game here erases it. Overwrite?`, go, () => slotMenu(true)); }
      else go();
    } });
}
function titleDraw() {
  g.fillStyle = '#000'; g.fillRect(0, 0, SW, SH); drawStars();
  const cols = ['#88c8f8', '#f85818', '#3878f8', '#a8e8a8'];
  for (let i = 0; i < 4; i++) { const x = 64 + i * 40, y = 40 + Math.sin((R.anim + i * 20) / 20) * 3; g.fillStyle = '#000'; g.beginPath(); g.moveTo(x + 8, y); g.lineTo(x + 16, y + 10); g.lineTo(x + 8, y + 22); g.lineTo(x, y + 10); g.fill(); g.fillStyle = cols[i]; g.beginPath(); g.moveTo(x + 8, y + 2); g.lineTo(x + 14, y + 10); g.lineTo(x + 8, y + 20); g.lineTo(x + 2, y + 10); g.fill(); px(g, '#fff', x + 6, y + 7, 2, 4); }
  txt(g, 'LEGEND OF THE', 128 - 13 * 3, 80, '#f8d838'); txt(g, 'FOUR CRYSTALS', 128 - 13 * 3, 92, '#f8d838');
  txt(g, 'A GSD CONSULTANTS GAME', 128 - 22 * 3, 112, '#a8b8f8');
  txt(g, 'ARROWS MOVE  Z OK  X BACK', 128 - 25 * 3, 208, '#6878c8'); txt(g, 'C MENU  M SOUND', 128 - 15 * 3, 220, '#6878c8');
}
let CR = null;
function startCreate() {
  MODE = 'create'; playMusic('title');
  const nm = NAMES.slice().sort(() => rnd() - .5);
  CR = { slots: [['WAR', nm[0]], ['ROG', nm[1]], ['CLR', nm[2]], ['SOR', nm[3]]], i: 0, row: 0 };
}
function createUpdate() {
  if (UI.length) return;
  if (nav('up')) { CR.i = (CR.i + 4) % 5; sfx('cur'); } if (nav('down')) { CR.i = (CR.i + 1) % 5; sfx('cur'); }
  if (CR.i < 4) {
    const s = CR.slots[CR.i];
    if (nav('left') || nav('right')) { const d = held.left ? -1 : 1, k = CLASS_IDS.indexOf(s[0]); s[0] = CLASS_IDS[(k + d + 6) % 6]; sfx('cur'); }
    if (A()) { s[1] = pick(NAMES.filter(n => !CR.slots.some(o => o[1] === n))); sfx('ok'); }
  } else if (A()) {
    sfx('ok'); newGame(CR.slots.map(([c, n]) => mkChar(n, c)));
    MODE = 'map'; loadMap('world'); save(true);
    sayAll(['Long ago, four crystals held the world in balance. One by one they went dark, and the land began to rot.',
      'A prophecy spoke of four warriors who would arrive carrying shards of those crystals...', 'Your party arrives outside the town of Aldenmoor. The king waits in the castle to the north.']);
  }
  if (B()) { MODE = 'title'; sfx('cur'); }
}
function createDraw() {
  g.fillStyle = '#000'; g.fillRect(0, 0, SW, SH);
  win(4, 4, 248, 26); txt(g, 'CHOOSE YOUR PARTY', 76, 13, '#f8d838');
  CR.slots.forEach(([c, n], i) => {
    const y = 34 + i * 40; win(4, y, 248, 38);
    drawHeroWalk(c, 0, 0, (R.anim >> 4) & 1, 16, y + 11);
    txt(g, n, 40, y + 8); txt(g, '< ' + CLASSES[c].n + ' >', 40, y + 20, '#f8d838');
    wrap(CLASSES[c].d, 21).slice(0, 2).forEach((ln, k) => txt(g, ln, 116, y + 8 + k * 12, '#a8b8f8'));
    if (CR.i === i) hand(4, y + 14);
  });
  win(80, 196, 96, 22); txt(g, 'BEGIN', 112, 203); if (CR.i === 4) hand(96, 203);
  txt(g, 'LEFT/RIGHT CLASS  Z NEW NAME', 128 - 28 * 3, 226, '#6878c8');
}

/* =============================== MAPS =============================== */
function migrate() { G.earned = G.earned || {}; G.crystals = G.crystals || {}; G.opened = G.opened || {}; G.bench = G.bench || []; if (G.nextUid === undefined) G.nextUid = Math.max(3, ...G.party.concat(G.bench).map(c => c.uid | 0)) + 1; }
function locShown(l) { return !l.hidden || !!G.flags[l.hidden]; }
function enterSaved() { MODE = 'map'; loadMap(G.pos.m, G.pos.f, true); resendRewards(); toast('WELCOME BACK'); }
function locDun(id) { return LOCS[id] && (LOCS[id].dun || (LOCS[id].kind === 'dungeon' ? id : null)); }
function loadMap(m, f = 0, keepPos) {
  R.npcs = []; R.mv = null; R.fadeIn = 12;
  if (m === 'world') { R.map = { kind: 'world' }; playMusic(G.veh === 'air' ? 'air' : 'world'); }
  else if (m === 'castle') { R.map = Object.assign({}, buildCastle()); spawnNPCs(); playMusic('town'); }
  else if (DUNGEONS[m]) { R.map = Object.assign({ kind: 'dungeon' }, buildFloor(m, f)); playMusic(m === 'past' && f === 4 ? 'boss' : 'dungeon'); }
  else { R.map = buildTown(m); spawnNPCs(); playMusic('town'); }
  G.pos.m = m; G.pos.f = f;
  if (!keepPos && R.map.start) { G.pos.x = R.map.start[0]; G.pos.y = R.map.start[1]; G.dir = 1; }
  R.enc = ri(12, 30);
}
function tileAt(x, y) {
  const M = R.map;
  if (M.kind === 'world') return (x < 0 || y < 0 || x >= WW || y >= WH) ? '~' : (!G.flags.done && coloIsland(x, y)) ? '~' : R.world[y][x];
  if (x < 0 || y < 0 || x >= M.W || y >= M.H) return M.kind === 'dungeon' ? '#' : 'EXIT';
  let t = M.M[y][x];
  if (M.kind === 'dungeon') {
    if (t === '$' && G.opened[M.id + M.fi + ':' + x + ',' + y]) t = '_';
    if (t === '=' && G.flags['seal_' + M.id + M.fi]) t = '>';
    for (const mk of M.markers) if (mk.x === x && mk.y === y && MONSTERS[mk.mon && mk.mon[0][0]] && MONSTERS[mk.mon[0][0]].fiend && mk.type === 'boss' && G.beaten[mk.id]) t = '*';
  }
  if (M.kind === 'castle' && t === '$' && G.opened['castle:' + x + ',' + y]) t = '_';
  if (M.kind === 'castle' && t === 'L' && G.flags.vault) t = 'k';
  return t;
}
const WT = { '~': 'ocean', g: 'grass', f: 'forest', m: 'mountain', d: 'desert', s: 'swamp', r: 'river', b: 'bridge', D: 'dock', T: 'town', C: 'castle', K: 'keep', V: 'cave', W: 'tower', S: 'shrine', O: 'volcano', A: 'summon', U: 'spring', F: 'falls', Y: 'caravan', X: 'colosseum' };
const TT = { ',': 'tgrass', '.': 'path', t: 'tree', f: 'fence', R: 'roof', H: 'hwall', D: 'door', w: 'twater', o: 'fountain', K: 'cwall', k: 'cfloor', '|': 'carpet', $: 'chest|crypt', _: 'chestopen|crypt', L: 'locked', b: 'bed', EXIT: 'tgrass' };
function tileKey(t, x, y) {
  const M = R.map;
  if (M.kind === 'world') { if (t === 'B') return G.flags.bridge ? 'bridge' : 'ocean'; if (t === 'c') return G.flags.canal ? 'ocean' : 'canal'; return WT[t] || 'ocean'; }
  if (M.kind === 'dungeon') {
    const th = '|' + M.theme;
    if (t === '#') { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= 0 && xx >= 0 && yy < M.H && xx < M.W && M.M[yy][xx] !== '#') return 'wall' + th; } return 'black'; }
    return ({ '.': 'floor', '<': 'up', '>': 'down', '$': 'chest', '_': 'chestopen', L: 'lava', '=': 'seal', a: 'altar', '*': 'warp' }[t] || 'floor') + th;
  }
  if (M.kind === 'castle' && (t === '$' || t === '_')) return (t === '$' ? 'chest' : 'chestopen') + '|keep';
  return TT[t] || 'tgrass';
}
function anyTileAnim(k) { return /ocean|river|bridge|dock|lava|twater|fountain|summon|spring|falls|warp|dwater|volcano|colosseum/.test(k); }
function camera() {
  let px = G.pos.x * 16, py = G.pos.y * 16;
  if (R.mv) { const p = R.mv.t / R.mv.n; px = (R.mv.fx + (G.pos.x - R.mv.fx) * p) * 16; py = (R.mv.fy + (G.pos.y - R.mv.fy) * p) * 16; }
  return [px - 7 * 16, py - 7 * 16 + 8, px, py];
}
// ---- sprite drawing with HD art when available ----
function drawHeroWalk(cls, promo, dir, fr, x, y) {
  const base = 'RPG_H_' + cls + (promo ? 'P' : '') + '_walk_' + (dir === 0 ? 'down' : dir === 1 ? 'up' : 'side') + (fr ? '2' : '');
  const im = hd(base) || hd(base.replace(/2$/, ''));
  if (im) drawFit(g, im, x - 2, y - 4, 20, 20, dir === 3); else g.drawImage(heroSprite(cls, promo, dir, fr), x, y);
}
function drawHeroBattle(c, pose, x, y) {
  const id = 'RPG_H_' + c.cls + (c.promo ? 'P' : '') + '_' + pose, im = hd(id) || (pose !== 'idle' && hd('RPG_H_' + c.cls + (c.promo ? 'P' : '') + '_idle'));
  if (!im) return false;
  drawFit(g, im, x - 6, y - 10, 28, 28, false); return true;
}
function drawNPC(kind, dir, fr, x, y) {
  const id = 'RPG_N_' + kind + '_' + (dir === 0 ? (fr ? 'down2' : 'down') : dir === 1 ? 'up' : 'side'), im = hd(id) || hd('RPG_N_' + kind + '_down');
  if (im) drawFit(g, im, x - 2, y - 4, 20, 20, dir === 3); else g.drawImage(npcSprite(kind, dir, fr), x, y);
}
function drawVeh(v, f, x, y) { const im = hd('RPG_V_' + v); if (im) drawFit(g, im, x - 3, y - 4 + (f ? 1 : 0), 22, 20, false); else g.drawImage(vehSprite(v, f), x, y); }
function setPose(who, pose) { who.pose = pose; who.poseT = 22; }
function backdropId() {
  const M = R.map;
  if (M && M.kind === 'dungeon') return 'RPG_B_' + ({ crypt: 'crypt', marsh: 'swamp', keep: 'keep', earth: 'cave', fire: 'fire', ice: 'ice', tower: 'tower', sunken: 'sunken', sky: 'sky', void: 'void', cave: 'cave' }[M.theme] || 'cave');
  if (G.veh === 'ship') return 'RPG_B_sea';
  const t = R.world[G.pos.y] && R.world[G.pos.y][G.pos.x], reg = worldTable(R.world, G.pos.x, G.pos.y);
  if (reg === 'north' || reg === 'spire') return 'RPG_B_tundra';
  return 'RPG_B_' + ({ f: 'forest', d: 'desert', s: 'swamp', r: 'river', '~': 'sea', D: 'sea', A: 'desert', Y: 'desert' }[t] || 'plains');
}
function drawMap() {
  const [cx, cy, ppx, ppy] = camera(), f = (R.anim >> 5) & 1;
  const tx0 = Math.floor(cx / 16), ty0 = Math.floor(cy / 16);
  for (let ty = ty0; ty <= ty0 + 15; ty++) for (let tx = tx0; tx <= tx0 + 16; tx++) {
    const t = tileAt(tx, ty), k = tileKey(t, tx, ty);
    const fr = anyTileAnim(k) ? f : 0;
    if (!drawHDTile(g, k, fr, tx * 16 - cx, ty * 16 - cy)) g.drawImage(tileArt(k, fr), tx * 16 - cx, ty * 16 - cy);
  }
  const M = R.map;
  // town signs
  if (M.doors) for (const key in M.doors) { const [dx, dy] = key.split(',').map(Number); g.drawImage(signArt(SIGN[M.doors[key]]), dx * 16 - cx - 2, (dy - 1) * 16 - cy + 4); }
  // dungeon markers
  if (M.kind === 'dungeon') for (const mk of M.markers) { if (markerGone(mk)) continue; drawMarker(mk, mk.x * 16 - cx, mk.y * 16 - cy); }
  // castle / town npcs
  for (const n of R.npcs) if (!n.hide || !n.hide()) drawNPC(n.kind, n.dir, (R.anim >> 4) & 1, n.x * 16 - cx + (n.ox || 0), n.y * 16 - cy + (n.oy || 0));
  // vehicles parked
  if (M.kind === 'world') {
    if (G.ship && !(G.veh === 'ship')) drawVeh('ship', f, G.ship.x * 16 - cx, G.ship.y * 16 - cy);
    if (G.air && !(G.veh === 'air')) drawVeh('air', f, G.air.x * 16 - cx, G.air.y * 16 - cy);
  }
  // player
  const sx = ppx - cx, sy = ppy - cy, lead = G.party.find(alive) || G.party[0];
  const walkF = R.mv ? ((R.mv.t > R.mv.n / 2) ? 1 : 0) ^ (G.steps & 1) : 0;
  if (M.kind === 'world' && G.veh === 'ship') drawVeh('ship', f, sx, sy);
  else if (M.kind === 'world' && G.veh === 'air') { drawVeh('air', (R.anim >> 2) & 1, sx, sy - 6); px(g, 'rgba(0,0,0,.35)', sx + 4, sy + 13, 8, 2); }
  else if (M.kind === 'world' && R.world[G.pos.y][G.pos.x] === 'r' || M.kind === 'world' && R.world[G.pos.y][G.pos.x] === 'F') { drawVeh('canoe', f, sx, sy + 2); drawHeroWalk(lead.cls, lead.promo, G.dir, 0, sx, sy - 4); }
  else drawHeroWalk(lead.cls, lead.promo, G.dir, walkF, sx, sy);
  if (R.fadeIn > 0) { g.fillStyle = `rgba(0,0,0,${R.fadeIn / 12})`; g.fillRect(0, 0, SW, SH); R.fadeIn--; }
  // location name strip in world
  if (M.kind === 'world' && !UI.length) {
    const here = Object.values(LOCS).find(l => l.x === G.pos.x && l.y === G.pos.y && locShown(l));
    if (G.veh === 'air') { win(4, 216, 248, 20); txt(g, 'Z: LAND (GRASS OR SAND)', 14, 222, '#f8d838'); }
    else if (here) { win(4, 4, here.n.length * 6 + 20, 20); txt(g, here.n, 14, 10); }
  }
}
function markerGone(mk) {
  if (mk.type === 'boss' || mk.type === 'guard') return !!G.beaten[mk.id];
  if (mk.id === 'vaelis') return !!G.beaten.vaelis;
  if (mk.id === 'giant') return !!G.flags.giant;
  if (mk.id === 'robot') return !!G.flags.cube;
  return false;
}
function drawMarker(mk, x, y) {
  if (mk.npc === 'giant' || mk.id === 'giant') { const im = hd('RPG_M_rgolem_idle'); if (im) drawFit(g, im, x - 4, y - 8, 24, 24); else g.drawImage(monSprite('golem', ['#988870', '#585040'], 1), x, y); return; }
  if (mk.kind === 'warp' || mk.id === 'rift') { g.drawImage(tileArt('warp|' + R.map.theme, (R.anim >> 4) & 1), x, y); return; }
  if (mk.kind) { drawNPC(mk.kind, 0, (R.anim >> 4) & 1, x, y); return; }
  const mon = MONSTERS[mk.mon[0][0]], im = hd('RPG_M_' + mon.id + '_idle');
  if (im) drawFit(g, im, x - 2, y - 4 + ((R.anim >> 4) & 1), 20, 20, false); else g.drawImage(monSprite(mon.tpl, mon.pal, 1), x, y + ((R.anim >> 4) & 1));
}

/* ---------------- NPCs ---------------- */
function spawnNPCs() {
  const M = R.map, list = (STORY[M.id] && STORY[M.id].npcs) ? STORY[M.id].npcs() : [];
  R.npcs = list.map(n => Object.assign({ dir: 0, home: [n.x, n.y] }, n));
  for (const n of R.npcs) { if (blocked(n.x, n.y, true)) { const p = freeNear(n.x, n.y); n.x = p[0]; n.y = p[1]; } }
}
function freeNear(x, y) { for (let r = 1; r < 8; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (!blocked(x + dx, y + dy, true)) return [x + dx, y + dy]; return [x, y]; }
function npcAt(x, y) { return R.npcs.find(n => n.x === x && n.y === y && !(n.hide && n.hide())); }
function blocked(x, y, forNpc) {
  const M = R.map, t = tileAt(x, y);
  if (M.kind === 'dungeon') { if (t === '#') return true; if (M.markers.some(m => m.x === x && m.y === y && !markerGone(m))) return true; return false; }
  if (t === 'EXIT') return !!forNpc;
  if ('tfRHDwobK$_L'.includes(t) && t !== '') return true;
  if (forNpc && G && G.pos.x === x && G.pos.y === y) return true;
  if (npcAt(x, y)) return true;
  return false;
}
function npcTick() {
  for (const n of R.npcs) {
    if (!n.wander || (n.hide && n.hide())) continue;
    if (rnd() < .008) {
      const d = ri(0, 3), dx = [0, 0, -1, 1][d], dy = [1, -1, 0, 0][d], nx = n.x + dx, ny = n.y + dy;
      n.dir = d;
      if (Math.abs(nx - n.home[0]) <= 3 && Math.abs(ny - n.home[1]) <= 3 && !blocked(nx, ny, true) && tileAt(nx, ny) !== 'EXIT') { n.x = nx; n.y = ny; }
    }
  }
}

/* ---------------- movement ---------------- */
const DIRV = [[0, 1], [0, -1], [-1, 0], [1, 0]];
function mapUpdate() {
  R.anim++;
  if (UI.length) return;
  npcTick();
  if (R.mv) { R.mv.t++; if (R.mv.t >= R.mv.n) { const bump = R.mv.bump; R.mv = null; if (!bump) afterStep(); } return; }
  if (pressed.start || pressed.b) { openMainMenu(); return; }
  if (A()) { interact(); return; }
  let d = -1;
  if (held.up) d = 1; else if (held.down) d = 0; else if (held.left) d = 2; else if (held.right) d = 3;
  if (d < 0) return;
  G.dir = d; const [dx, dy] = DIRV[d]; tryMove(G.pos.x + dx, G.pos.y + dy);
}
function startStep(nx, ny, n = 8) { R.mv = { fx: G.pos.x, fy: G.pos.y, t: 0, n }; G.pos.x = nx; G.pos.y = ny; G.steps++; }
function tryMove(nx, ny) {
  const M = R.map;
  if (M.kind === 'world') {
    if (G.veh === 'air') { if (nx < 0 || ny < 0 || nx >= WW || ny >= WH) return; startStep(nx, ny, 5); return; }
    const t = tileAt(nx, ny);
    if (G.veh === 'ship') {
      if (canEnter(t, 'ship', G.flags)) { startStep(nx, ny, 7); if (t === 'D') { G.veh = 'foot'; G.ship = { x: nx, y: ny }; } return; }
      sfx('bump'); bumpWait(); return;
    }
    if (G.ship && G.ship.x === nx && G.ship.y === ny) { G.veh = 'ship'; G.ship = null; startStep(nx, ny); return; }
    if (G.air && G.air.x === nx && G.air.y === ny) { startStep(nx, ny); G.veh = 'air'; G.air = null; sfx('ok'); playMusic('air'); return; }
    if (canEnter(t, G.keys.canoe ? 'canoe' : 'foot', G.flags)) { startStep(nx, ny); return; }
    if ((t === 'r') && !G.keys.canoe && !R.toldCanoe) { R.toldCanoe = 1; say('The river is too deep to wade. A canoe would carry you.'); }
    sfx('bump'); bumpWait(); return;
  }
  const t = tileAt(nx, ny);
  if (t === 'EXIT') { leaveToWorld(); return; }
  if (M.kind === 'dungeon') {
    const mk = M.markers.find(m => m.x === nx && m.y === ny && !markerGone(m));
    if (mk) { markerTalk(mk); return; }
    if (t === '#') { sfx('bump'); bumpWait(); return; }
    if (t === '$') { openChest(nx, ny); return; }
    if (t === '=') { sealTalk(nx, ny); return; }
    if (t === 'a') { altarTalk(); return; }
    startStep(nx, ny); return;
  }
  const n = npcAt(nx, ny); if (n) { talkNPC(n); return; }
  if (t === 'D' && M.doors[nx + ',' + ny]) { openShop(M.doors[nx + ',' + ny]); return; }
  if (t === '$') { openChest(nx, ny); return; }
  if (t === 'L') { if (G.keys.akey) { G.flags.vault = 1; sfx('ok'); say('The Arcane Key turns. The vault door opens.'); } else say('The door is sealed with an arcane lock.'); return; }
  if (blocked(nx, ny)) { sfx('bump'); bumpWait(); return; }
  startStep(nx, ny);
}
function bumpWait() { R.mv = { fx: G.pos.x, fy: G.pos.y, t: 0, n: 8 }; R.mv.bump = 1; }
function afterStep() {
  const M = R.map;
  if (M.kind === 'world') {
    if (G.veh === 'air') return;
    const here = Object.entries(LOCS).find(([, l]) => l.x === G.pos.x && l.y === G.pos.y && locShown(l));
    if (here) { enterLoc(here[0]); return; }
    stepPoison();
    if (--R.enc <= 0) { R.enc = ri(14, 34); const tb = worldTable(R.world, G.pos.x, G.pos.y); if (tb && !(G.air && G.air.x === G.pos.x && G.air.y === G.pos.y)) startRandomBattle(tb); }
    return;
  }
  if (M.kind === 'dungeon') {
    const t = tileAt(G.pos.x, G.pos.y);
    if (t === '<') { goUp(); return; }
    if (t === '>') { goDown(); return; }
    if (t === '*') { exitDungeonToWorld(); return; }
    if (t === 'L') { for (const c of G.party) if (alive(c)) c.hp = Math.max(1, c.hp - 4); R.flash = 4; sfx('hit'); }
    stepPoison();
    if (M.table && --R.enc <= 0) { R.enc = ri(9, 24); startRandomBattle(M.table); }
  }
}
function stepPoison() { let any = 0; for (const c of G.party) if (alive(c) && c.st.poison) { c.hp = Math.max(1, c.hp - 1); any = 1; } if (any && G.steps % 4 === 0) R.flash = 2; }
function interact() {
  const M = R.map;
  if (M.kind === 'world') {
    if (G.veh === 'air') { const t = tileAt(G.pos.x, G.pos.y); if (t === 'g' || t === 'd') { G.veh = 'foot'; G.air = { x: G.pos.x, y: G.pos.y }; sfx('ok'); playMusic('world'); } else { sfx('no'); } return; }
    if (G.air && G.air.x === G.pos.x && G.air.y === G.pos.y) { G.veh = 'air'; G.air = null; sfx('ok'); playMusic('air'); return; }
    if (G.ship && G.ship.x === G.pos.x && G.ship.y === G.pos.y) { G.veh = 'ship'; G.ship = null; sfx('ok'); return; }
    return;
  }
  const [dx, dy] = DIRV[G.dir], nx = G.pos.x + dx, ny = G.pos.y + dy;
  if (M.kind === 'dungeon') { const mk = M.markers.find(m => m.x === nx && m.y === ny && !markerGone(m)); if (mk) return markerTalk(mk); const t = tileAt(nx, ny); if (t === '$') return openChest(nx, ny); if (t === '=') return sealTalk(nx, ny); if (t === 'a') return altarTalk(); return; }
  const n = npcAt(nx, ny); if (n) return talkNPC(n);
  if (tileAt(nx, ny) === 'D' && M.doors[nx + ',' + ny]) return openShop(M.doors[nx + ',' + ny]);
  if (tileAt(nx, ny) === '$') return openChest(nx, ny);
}
function talkNPC(n) {
  n.dir = [1, 0, 3, 2][G.dir];
  const s = typeof n.say === 'function' ? n.say(n) : n.say;
  if (s) say(s);
}

/* ---------------- locations ---------------- */
function enterLoc(id) {
  const L = LOCS[id];
  G.ret = { x: L.x, y: L.y };
  if (L.kind === 'town') { loadMap(id); save(true); return; }
  if (L.kind === 'castle') { loadMap('castle'); return; }
  if (L.kind === 'house') { houseScene(id); return; }
  if (L.kind === 'special') { specialTile(id); return; }
  if (L.kind === 'dungeon') {
    if (id === 'mirage' && !G.keys.chime) { say('A howling wind pushes you back from the spire door. Something must calm it.'); return; }
    const dun = locDun(id);
    loadMap(dun, 0);
    if (L.at === 'down') { const fl = R.map; G.pos.x = fl.down[0]; G.pos.y = fl.down[1]; }
    else { G.pos.x = R.map.up[0]; G.pos.y = R.map.up[1]; }
    stepOff();
  }
}
// after arriving on stairs, step onto a neighbouring free floor tile so we don't loop
function stepOff() {
  for (const [dx, dy] of DIRV) { const x = G.pos.x + dx, y = G.pos.y + dy, t = tileAt(x, y); if (t === '.' && !blocked(x, y)) { G.pos.x = x; G.pos.y = y; return; } }
  for (const [dx, dy] of DIRV) { const x = G.pos.x + dx, y = G.pos.y + dy, t = tileAt(x, y); if ((t === 'L' || t === '_') && !blocked(x, y)) { G.pos.x = x; G.pos.y = y; return; } }
}
function leaveToWorld() {
  const id = R.map.id === 'castle' ? 'castle' : R.map.id, L = LOCS[id];
  loadMap('world'); G.pos.x = L.x; G.pos.y = L.y; G.dir = 0;
  R.skipEnter = 1; stepWorldOff();
}
function stepWorldOff() { const [dx, dy] = [0, 1]; const t = tileAt(G.pos.x + dx, G.pos.y + dy); if (canEnter(t, G.keys.canoe ? 'canoe' : 'foot', G.flags) && !Object.values(LOCS).some(l => l.x === G.pos.x + dx && l.y === G.pos.y + dy)) { G.pos.y += dy; } }
const DUN_EXIT = { shrine: 'shrine', marsh: 'marsh', keep: 'keep', earth: 'earth', titan: 'titanS', volcano: 'volcano', icecave: 'icecave', spire: 'spire', sunken: 'spring', falls: 'falls', mirage: 'mirage', sky: 'mirage', past: 'shrine' };
function goUp() {
  const M = R.map;
  if (M.fi > 0) { loadMap(M.id, M.fi - 1); const fl = R.map; G.pos.x = fl.down[0]; G.pos.y = fl.down[1]; stepOff(); return; }
  if (M.id === 'sky') { loadMap('mirage', 2); G.pos.x = R.map.up[0]; G.pos.y = R.map.up[1]; stepOff(); return; }
  if (M.id === 'past') { loadMap('shrine', 0); const fl = R.map; G.pos.x = fl.altar[0]; G.pos.y = fl.altar[1]; stepOff(); return; }
  exitDungeonToWorld();
}
function goDown() {
  const M = R.map;
  if (M.exitDown) { const L = LOCS[M.exitDown]; loadMap('world'); G.pos.x = L.x; G.pos.y = L.y; stepWorldOff(); return; }
  loadMap(M.id, M.fi + 1); G.pos.x = R.map.up[0]; G.pos.y = R.map.up[1]; stepOff();
}
function exitDungeonToWorld() { const L = LOCS[DUN_EXIT[R.map.id] || 'aldenmoor']; loadMap('world'); G.pos.x = L.x; G.pos.y = L.y; stepWorldOff(); }
function openChest(x, y) {
  const M = R.map, key = M.kind === 'castle' ? 'castle:' + x + ',' + y : M.id + M.fi + ':' + x + ',' + y;
  if (G.opened[key]) return;
  const c = M.chests[x + ',' + y]; if (!c) return;
  G.opened[key] = 1; sfx('chest');
  say('Found ' + giveThing(c) + '!');
}
function giveThing(c) {
  if (c.startsWith('gil:')) { const n = +c.slice(4); G.gil += n; return n + ' GIL'; }
  if (c.startsWith('key:')) { const k = c.slice(4); G.keys[k] = 1; if (k === 'powder') reward('q:powder', 'quest', QUESTS.powder); save(true); return KEY_ITEMS[k]; }
  G.inv[c] = (G.inv[c] || 0) + 1; return ITEMS[c].n;
}

/* ---------------- dungeon interactions ---------------- */
function markerTalk(mk) {
  const id = mk.id;
  if (mk.type === 'boss' || mk.type === 'guard') {
    const pre = BOSS_LINES[id] || 'A fearsome foe blocks the way!';
    sayAll([].concat(pre), () => startBattle(mk.mon, { boss: id, music: 'boss' }));
    return;
  }
  if (id === 'vaelis') {
    if (G.keys.crown) sayAll(['KING: The Elder Crown! At last it is mine...', 'KING: Fools! There is no king here. I am VAELIS, and the crown was the last thing I needed!'], () => startBattle([['vaelis', 1]], { boss: 'vaelis', music: 'boss' }));
    else say('KING: I am the true king of this keep, cast out by a curse. Bring me the Elder Crown from Mirewater Cave in the western marsh and you will be rewarded.');
    return;
  }
  if (id === 'giant') {
    if (G.keys.garnet) { delete G.keys.garnet; G.flags.giant = 1; sfx('ok'); reward('q:giant', 'quest', QUESTS.giant); sayAll(['GIANT: ...GEM! CRUNCH CRUNCH. TASTY.', 'GIANT: GIANT FULL. GIANT SLEEP NOW. YOU PASS.']); save(true); }
    else say('GIANT: HUNGRY... GIANT WANT GEM... SHINY RED STAR GEM...');
    return;
  }
  if (id === 'robot') {
    if (!G.flags.cube) { G.flags.cube = 1; G.keys.cube = 1; sfx('chest'); reward('q:cube', 'quest', QUESTS.cube); sayAll(['SENTRY: BZZT. VISITOR DETECTED. MY BUILDERS LEFT THIS FOR THE WARRIORS OF LIGHT.', 'Received the Rift Cube!', 'SENTRY: THE CUBE OPENS THE WAY FROM THE MIRAGE SPIRE TO THE SKY CITADEL.']); save(true); }
    return;
  }
  if (id === 'rift') {
    if (G.keys.cube) sayAll(['The Rift Cube glows. The air tears open...'], () => { loadMap('sky', 0); G.pos.x = R.map.up[0]; G.pos.y = R.map.up[1]; stepOff(); });
    else say('A warp field hums here. Something cube-shaped would fit the socket.');
  }
}
function sealTalk(x, y) {
  if (G.keys.staff) { G.flags['seal_' + R.map.id + R.map.fi] = 1; delete G.keys.staff; sfx('ok'); say('You strike the seal with the Earthstaff. It cracks apart, revealing stairs down!'); }
  else say('A stone seal blocks the stairs. It hums with earth magic.');
}
function altarTalk() {
  const n = Object.keys(G.crystals).length;
  if (n >= 4 && G.keys.harp) sayAll(['Four crystals blaze in the altar\'s sockets.', 'You play the Dawn Harp. Its song bends time itself...'], () => { loadMap('past', 0); G.pos.x = R.map.up[0]; G.pos.y = R.map.up[1]; stepOff(); });
  else say(`An old altar with four sockets. ${n} of them glow. ${n >= 4 ? 'It seems to want music.' : ''}`);
}
const BOSS_LINES = {
  corvane: ['CORVANE: So the king sends children? The princess stays with me. I will knock you all down!'],
  bog: ['Something huge rises from the black water, wearing a crown of reeds...'],
  baron: ['NIGHT BARON: Warm blood wanders into my hall. How generous.'],
  morthis: ['MORTHIS: The earth rots because I will it. I am the Fiend of Earth, and your bones will feed the soil!'],
  rwyrm: ['A red wyrm coils around the stairs, smoke pouring from its jaws!'],
  pyrrha: ['PYRRHA: Four little sparks. I am the Fiend of Fire. Burn!'],
  geye: ['A great frozen eye opens in the ice and stares into you...'],
  drake: ['The rotting drakes of the Spire rise to test you!'],
  krovath: ['KROVATH: The sea drowns all. I am the Fiend of Water, and you are far from shore.'],
  bwyrm: ['A blue wyrm crackling with lightning guards the way up!'],
  zephyrax: ['ZEPHYRAX: You climbed into my sky. I am the Fiend of Air, master of every wind!'],
  p_morthis: ['Morthis, two thousand years younger, bars the way!'], p_pyrrha: ['Pyrrha burns bright in the past!'], p_krovath: ['Krovath rises from a sea that no longer exists!'], p_zephyrax: ['Zephyrax screams down from the ancient sky!'],
  nullith: ['A shape of nothing sits on a throne of nothing.', 'NULLITH: I am the fiends\' master, and the loop that binds them. In two thousand years I will send them forward again, and again, and again.', 'NULLITH: You cannot break a circle. You can only become part of it!'],
};
function bossWon(id) {
  G.beaten[id] = 1;
  const isFiend = ['morthis', 'pyrrha', 'krovath', 'zephyrax'].includes(id);
  const lines = [];
  if (isFiend) {
    const cr = { morthis: 'earth', pyrrha: 'fire', krovath: 'water', zephyrax: 'air' }[id];
    G.crystals[cr] = 1; reward('f:' + id, 'fiend', MONSTERS[id].name);
    lines.push(`The ${cr.toUpperCase()} CRYSTAL blazes back to life!`);
    // a warp home appears where the fiend stood
    lines.push('A warp circle shimmers where the fiend fell.');
  } else if (!id.startsWith('p_')) reward('b:' + id, 'boss', MONSTERS[(R.lastMon || id)] ? MONSTERS[R.lastMon || id].name : id);
  if (id === 'corvane') { G.flags.rescue = 1; reward('q:rescue', 'quest', QUESTS.rescue); lines.push('ELOWEN: You came for me! Please, take me home to the castle.'); }
  if (id === 'bog') { G.keys.crown = 1; reward('q:crown', 'quest', QUESTS.crown); lines.push('Found the Elder Crown!'); }
  if (id === 'vaelis') { delete G.keys.crown; G.keys.eye = 1; lines.push("Vaelis drops the Seer's Eye as he fades away."); }
  if (id === 'baron') { G.keys.garnet = 1; lines.push('Found the Star Garnet!'); }
  if (id === 'geye') { G.keys.float = 1; lines.push('The ice shatters. Found the Floatstone!'); }
  if (id === 'drake') { G.keys.sigil = 1; lines.push('Found the Proof Sigil! The Dragon King will want to see this.'); }
  if (id === 'nullith') { reward('q:finale', 'quest', QUESTS.finale); save(true); sayAll(lines.concat(['Nullith unravels. The loop of two thousand years snaps like a harp string.']), () => startEnding()); return; }
  save(true);
  if (lines.length) sayAll(lines);
}

/* ---------------- houses and specials ---------------- */
let SCENE = null;
function houseScene(id) {
  MODE = 'scene'; SCENE = { id, npc: { witch: 'witch', hammerdeep: 'dwarf', sage: 'sage', dragonking: 'king', caravan: 'merchant', colosseum: 'merchant' }[id] };
  playMusic('town');
  const done = () => { MODE = 'map'; SCENE = null; stepWorldOff(); playMusic('world'); };
  const H = HOUSES[id]; H(done);
}
function sceneDraw() {
  g.fillStyle = '#000'; g.fillRect(0, 0, SW, SH);
  const id = SCENE.id;
  if (id === 'colosseum') { coloSceneDraw(); return; }
  const th = id === 'caravan' ? '#c8a050' : id === 'dragonking' ? '#a8a0d8' : '#584830';
  for (let y = 0; y < 10; y++) for (let x = 0; x < 16; x++) g.drawImage(tileArt(id === 'caravan' ? 'desert' : (y < 3 ? 'wall|cave' : 'floor|cave')), x * 16, y * 16);
  if (id === 'dragonking') { g.drawImage(monSprite('dragon', ['#f8d838', '#a87818', '#f8f8f8'], 4), 96, 40); }
  else drawNPC(SCENE.npc, 0, (R.anim >> 4) & 1, 120, 90);
  const lead = G.party[0]; drawHeroWalk(lead.cls, lead.promo, 1, 0, 120, 130);
  win(4, 4, LOCS[id].n.length * 6 + 20, 20); txt(g, LOCS[id].n, 14, 10, '#f8d838');
  void th;
}
const HOUSES = {
  witch: done => {
    if (G.keys.eye) { delete G.keys.eye; G.keys.draught = 1; reward('q:eye', 'quest', QUESTS.eye); sfx('chest'); save(true);
      sayAll(["WENNA: My Seer's Eye! Now I can see again... You lot look exhausted.", 'WENNA: Take this Waking Draught. It will lift the curse from the sleeping elf prince in Sylvanreach.', 'Received the Waking Draught!'], done); }
    else if (G.keys.draught) say('WENNA: The draught is for the elf prince in Sylvanreach, across the southern sea. Off you go!', done);
    else if (G.flags.prince) say('WENNA: The prince is awake? Good. Hee hee. The world needs more awake people.', done);
    else say("WENNA: Who's there? I can't see a thing! A dark elf stole my Seer's Eye. Bring it back and I'll make it worth your while.", done);
  },
  hammerdeep: done => {
    const lines = [];
    if (G.keys.starsteel) { delete G.keys.starsteel; G.inv.dawnblade = (G.inv.dawnblade || 0) + 1; reward('q:dawnblade', 'quest', QUESTS.dawnblade); sfx('chest'); save(true);
      sayAll(['SMITH: Starsteel! Fell from the sky, did it? Give me a moment... CLANG! CLANG! CLANG!', 'Received the DAWNBLADE! Only a Paladin can wield it.'], done); return; }
    if (G.keys.powder && !G.flags.canal) { delete G.keys.powder; G.flags.canal = 1; reward('q:canal', 'quest', QUESTS.canal); sfx('hit'); save(true);
      sayAll(['DWARF: Blast Powder! The good stuff! Stand back...', 'KA-BOOOM!', 'DWARF: The canal to the western bay is open! Your ship can sail through to Grevmoor now.'], done); return; }
    if (G.flags.canal) lines.push('DWARF: The canal\'s open. Grevmoor is through the bay to the west.');
    else lines.push('DWARF: We\'ve been digging a canal to the western bay for a hundred years. One good blast would finish it. Aldenmoor Castle keeps some Blast Powder locked away, I hear.');
    lines.push('SMITH: Bring me a metal from the stars and I\'ll forge a blade worthy of a legend.');
    sayAll(lines, done);
  },
  sage: done => {
    if (!G.keys.staff && !G.flags.staffGot) { G.flags.staffGot = 1; G.keys.staff = 1; reward('q:staff', 'quest', QUESTS.staff); sfx('chest'); save(true);
      sayAll(['OSKAR: You fed the giant? Clever. I\'ve been waiting for you.', 'OSKAR: Morthis, the Fiend of Earth, hides beneath a stone seal deep in Rotroot Cavern. This Earthstaff will break it.', 'Received the Earthstaff!'], done); }
    else say('OSKAR: Break the seal in Rotroot Cavern and restore the Earth Crystal. Then visit the sages of Lunaris, to the east.', done);
  },
  dragonking: done => {
    if (G.keys.sigil) { delete G.keys.sigil; G.flags.promote = 1; const up = G.party.concat(G.bench || []).filter(c => !c.promo); up.forEach(promote); reward('q:promote', 'quest', QUESTS.promote); sfx('level'); save(true);
      sayAll(['AURELION: The Proof Sigil. You walked the Spire and lived. Kneel, warriors.', 'A blinding light pours over the party...', ...up.map(c => `${c.name} became a ${clsName(c)}!`)], done); }
    else if (G.flags.promote && G.party.concat(G.bench || []).some(c => !c.promo)) say('AURELION: New blood, untested. The rotted drakes have risen in the Spire of Proof once more. Bring me a new sigil and your recruits will be raised too.', done);
    else if (G.flags.promote) say('AURELION: Go, warriors. The skies and seas still need their crystals.', done);
    else say('AURELION: I am Aurelion, king of dragons. Climb the Spire of Proof to the northeast and bring me its sigil. Then I will grant you true power.', done);
  },
  colosseum: done => coloEnter(done),
  caravan: done => { say('MERCHANT: Welcome, welcome! Rare goods from every desert. Have a look!', () => openShopSpec('caravan', 'i', done)); },
};
function specialTile(id) {
  if (id === 'summon') {
    if (G.keys.float && !G.flags.airship) { G.flags.airship = 1; delete G.keys.float; G.air = { x: G.pos.x, y: G.pos.y }; reward('q:airship', 'quest', QUESTS.airship); sfx('level'); save(true);
      sayAll(['You hold up the Floatstone. The sand begins to roar...', 'An ancient AIRSHIP rises out of the dunes!', 'Walk onto the airship and press Z to board. Press Z again over grass or sand to land.']); }
    else if (!G.flags.airship) say('The sand here shimmers strangely, as if something huge sleeps beneath it.');
    return;
  }
  if (id === 'spring') {
    if (G.keys.breath) { sayAll(['You drink the Breathwater and dive into the spring...'], () => { loadMap('sunken', 0); G.pos.x = R.map.up[0]; G.pos.y = R.map.up[1]; stepOff(); }); }
    else say('A deep spring runs down into the sea. You would never hold your breath long enough.');
  }
}

/* =============================== TOWN STORY =============================== */
const clinicNPC = (x, y) => ({ kind: 'sage', x, y, say: () => { clinic(); return null; } });
const STORY = {
  aldenmoor: { npcs: () => [
    { kind: 'villager', x: 9, y: 9, wander: 1, say: () => G.flags.rescue ? 'The princess is home! The king says a bridge to the north will be rebuilt.' : 'Sir Corvane went mad and carried Princess Elowen off to the Shrine of the Fallen, west of town.' },
    { kind: 'woman', x: 18, y: 9, wander: 1, say: 'Long ago four crystals kept earth, fire, water and air in balance. Now all four have gone dark.' },
    { kind: 'guard', x: 12, y: 16, say: 'The castle is just north of town. The king has been waiting for warriors like you.' },
    { kind: 'scholar', x: 16, y: 15, wander: 1, say: 'Tip: inns restore HP and magic charges. On the world map, press C to open the menu and save.' },
    clinicNPC(11, 6),
    { kind: 'villager', x: 6, y: 16, wander: 1, say: 'Monsters near town are weak. Fight a few before you head anywhere dangerous.' },
  ] },
  castle: { npcs: () => [
    { kind: 'king', x: 12, y: 2, say: () => {
      if (!G.flags.rescue) return 'KING: Sir Corvane has taken my daughter Elowen to the Shrine of the Fallen, west of here. Please, bring her home!';
      if (!G.flags.bridge) { G.flags.bridge = 1; save(true); return 'KING: You saved Elowen! I have ordered the bridge to the north rebuilt. Go and find Port Halyard beyond it.'; }
      return 'KING: The bridge north is open. May the crystals guide you.';
    } },
    { kind: 'princess', x: 14, y: 2, hide: () => !G.flags.rescue, say: () => {
      if (!G.flags.harp) { G.flags.harp = 1; G.keys.harp = 1; sfx('chest'); save(true); return 'ELOWEN: Thank you for saving me. Please take this, the Dawn Harp. It is said its song can open a door through time. Received the Dawn Harp!'; }
      return 'ELOWEN: That harp has a strange, old song inside it.';
    } },
    { kind: 'guard', x: 11, y: 7, say: 'The western vault has been sealed with an arcane lock for as long as anyone remembers.' },
    { kind: 'guard', x: 13, y: 7, say: () => G.flags.bridge ? 'Workers finished the northern bridge in one night. Amazing what a happy king can do.' : 'The princess was taken a week ago. The king has not slept.' },
    { kind: 'woman', x: 19, y: 3, wander: 1, say: 'The old songs say the four fiends return every two thousand years.' },
  ] },
  halyard: { npcs: () => [
    { kind: 'pirate', x: 13, y: 13, hide: () => !!G.flags.ship, say: () => { sayAll(['CAPTAIN BRISK: Ho! Fresh coin purses walking right up to me!', "BRISK: Get 'em, lads!"], () => startBattle([['brisk', 1], ['brig', 3]], { boss: 'brisk', music: 'boss' })); return null; } },
    { kind: 'pirate', x: 15, y: 12, hide: () => !!G.flags.ship, say: 'Yarr. Captain Brisk runs this port now.' },
    { kind: 'villager', x: 8, y: 9, wander: 1, say: () => G.flags.ship ? 'You beat the pirates! Their ship is yours now. It\'s waiting at the dock east of town.' : 'Pirates took over the port. Nobody can sail anywhere.' },
    { kind: 'woman', x: 19, y: 9, wander: 1, say: 'A blind witch named Wenna lives in a cave to the west of here.' },
    { kind: 'scholar', x: 6, y: 15, wander: 1, say: 'The elves of Sylvanreach live across the sea to the south.' },
    clinicNPC(11, 6),
  ] },
  sylvan: { npcs: () => [
    { kind: 'elf', x: 13, y: 5, say: () => {
      if (G.flags.prince) return 'PRINCE: Thanks to you I am awake. Use the Arcane Key well.';
      if (G.keys.draught) { delete G.keys.draught; G.flags.prince = 1; G.keys.akey = 1; reward('q:prince', 'quest', QUESTS.prince); sfx('chest'); save(true); return 'You pour the Waking Draught on the prince\'s lips... PRINCE: Ah! I am free of the curse! Please, take our Arcane Key. It opens any sealed door. Received the Arcane Key!'; }
      return 'The elf prince lies in a cursed sleep. Only a witch\'s draught could wake him.';
    } },
    { kind: 'elf', x: 8, y: 9, wander: 1, say: 'Vaelis the dark elf cursed our prince. He hides in Duskhold Keep to the east, pretending to be a king.' },
    { kind: 'elf', x: 18, y: 9, wander: 1, say: 'The Elder Crown was lost in Mirewater Cave in the western swamp. Bring antidotes. Lots of them.' },
    { kind: 'elf', x: 6, y: 15, wander: 1, say: 'Aldenmoor Castle has a vault sealed by an arcane lock. Our key could open it.' },
    { kind: 'woman', x: 17, y: 15, wander: 1, say: 'Silver weapons cut through the undead like nothing else.' },
    clinicNPC(11, 6),
  ] },
  grevmoor: { npcs: () => [
    { kind: 'villager', x: 8, y: 9, wander: 1, say: () => G.crystals.earth ? 'The crops are growing again! The earth is healed!' : 'The land is rotting. It started in Rotroot Cavern, just south of town.' },
    { kind: 'woman', x: 18, y: 9, wander: 1, say: 'A stone giant blocks the tunnel to the north. They say he eats gemstones.' },
    { kind: 'scholar', x: 16, y: 15, say: () => {
      if (G.flags.tongue) return 'SCHOLAR: With the Old Tongue you can speak with the sky people of Skyhold, on the far northwestern isle.';
      if (G.keys.cipher) { delete G.keys.cipher; G.flags.tongue = 1; reward('q:tongue', 'quest', QUESTS.tongue); sfx('chest'); save(true); return 'SCHOLAR: The Cipher Stone! With this I can teach you the Old Tongue... there! You can now understand the people of Skyhold.'; }
      return 'SCHOLAR: I study the Old Tongue of the sky people. Without a cipher stone, it is hopeless.';
    } },
    { kind: 'dwarf', x: 6, y: 15, wander: 1, say: 'The sage Oskar lives beyond the giant\'s tunnel. He knows about the fiends.' },
    clinicNPC(11, 6),
  ] },
  lunaris: { npcs: () => [
    { kind: 'sage', x: 13, y: 4, say: () => {
      if (G.keys.canoe) return 'ELDER: The rivers from the great lake lead to Embercrag in the southeast and Rimehollow in the northeast.';
      if (G.crystals.earth) { G.keys.canoe = 1; reward('q:canoe', 'quest', QUESTS.canoe); sfx('chest'); save(true); return 'ELDER: The Earth Crystal shines again! You are the warriors of the prophecy. Take our canoe. The rivers will carry you to the fire fiend. Received the Canoe!'; }
      return 'ELDER: We twelve sages watch over the crystals. The Earth Crystal is dark. Restore it first, then return to us.';
    } },
    { kind: 'sage', x: 10, y: 6, say: 'Pyrrha, the Fiend of Fire, sleeps in Embercrag, past the great lake.' },
    { kind: 'sage', x: 16, y: 6, say: 'Rimehollow holds a stone that floats. With it, a ship of the sky can rise from the Ashen Sands.' },
    { kind: 'sage', x: 9, y: 9, say: 'The water fiend waits under the sea, the air fiend above the clouds. All four came from the same place.' },
    { kind: 'sage', x: 17, y: 9, say: 'Lava burns. Ice shields help in Embercrag.' },
    { kind: 'sage', x: 8, y: 15, wander: 1, say: 'Two thousand years ago the fiends were born. Two thousand years from now they will return. Time runs in a circle.' },
    clinicNPC(19, 14),
  ] },
  frostvale: { npcs: () => [
    { kind: 'woman', x: 13, y: 5, say: () => {
      if (G.keys.breath) return 'The Breathwater lets you breathe below the sea. Dive in at the Undersea Spring near Tidewick.';
      if (G.keys.sprite) { delete G.keys.sprite; G.keys.breath = 1; reward('q:breath', 'quest', QUESTS.breath); sfx('chest'); save(true); return 'You open the jar. The sprite flies to our spring and comes back carrying Breathwater for you! Received Breathwater!'; }
      return 'Our spring is sacred. A sprite could carry its Breathwater, which lets you breathe underwater. The desert caravan in the far southeast sells sprites in jars.';
    } },
    { kind: 'elf', x: 8, y: 9, wander: 1, say: 'The Dragon King lives on a small isle southwest of the Spire of Proof.' },
    { kind: 'villager', x: 18, y: 9, wander: 1, say: 'Our shops sell the strongest magic left in the world.' },
    clinicNPC(11, 6),
  ] },
  tidewick: { npcs: () => [
    { kind: 'villager', x: 8, y: 9, wander: 1, say: 'The Undersea Spring is just south of town. Below it lies a sunken shrine.' },
    { kind: 'woman', x: 18, y: 9, wander: 1, say: 'A river north of town ends in a waterfall. Something made of metal lives behind it.' },
    { kind: 'merchant', x: 16, y: 15, wander: 1, say: 'Mermaids used to trade with us. Then the sea fiend woke up.' },
    { kind: 'scholar', x: 6, y: 15, wander: 1, say: 'The sky people of Skyhold only speak the Old Tongue. A scholar in Grevmoor has spent his life studying it.' },
    clinicNPC(11, 6),
  ] },
  skyhold: { npcs: () => [
    { kind: 'robot', x: 13, y: 5, say: () => {
      if (!G.flags.tongue) return G.keys.cipher ? 'KAAL VETH ORU MIN? (The elder taps your Cipher Stone and repeats one word: GREVMOOR. GREVMOOR.)' : 'KAAL VETH ORU MIN? SHA DEN VEL!';
      if (G.flags.chimeGot) return 'ELDER: Ring the chime at the Mirage Spire in the northern desert. The wind there will calm.';
      G.flags.chimeGot = 1; G.keys.chime = 1; reward('q:chime', 'quest', QUESTS.chime); sfx('chest'); save(true);
      return 'ELDER: You speak our tongue! Our ancestors built the Sky Citadel above the Mirage Spire. Take this Wind Chime. It will calm the spire\'s winds. Received the Wind Chime!';
    } },
    { kind: 'robot', x: 8, y: 9, wander: 1, say: () => G.flags.tongue ? 'We fled to this isle when the air fiend took the citadel.' : 'ORU ORU. VEL SHAN?' },
    { kind: 'robot', x: 18, y: 9, wander: 1, say: () => G.flags.tongue ? 'Ironwardens still patrol the citadel. Run if you see one.' : 'MIN DA KORA... GREVMOOR... KORA. (You only catch the word GREVMOOR.)' },
    clinicNPC(11, 6),
  ] },
};

/* =============================== MAIN MENU =============================== */
function partyPanel(x, y, w, sel, compact) {
  if (compact) {   // a bottom sub-menu (ITEMS/MAGIC/KEY ITEMS/EQUIP) is open: squeeze all 4 heroes above it so none is hidden
    win(x, y, w, 112);
    G.party.forEach((c, i) => {
      const yy = y + 6 + i * 26;
      drawHeroWalk(c.cls, c.promo, 0, 0, x + 8, yy + 1);
      txt(g, c.name, x + 30, yy, c.hp <= 0 ? '#e83030' : '#fff'); txt(g, 'LV' + c.lv, x + 30 + 6 * 7, yy, '#f8d838');
      txt(g, `HP ${c.hp}/${c.mhp}`, x + 30, yy + 11); txt(g, statusTag(c), x + w - 30, yy + 11, '#f88');
      if (sel === i) hand(x + 2, yy + 4);
    });
    return;
  }
  win(x, y, w, 168);
  G.party.forEach((c, i) => {
    const yy = y + 8 + i * 40;
    drawHeroWalk(c.cls, c.promo, 0, 0, x + 8, yy + 6);
    txt(g, c.name, x + 30, yy, c.hp <= 0 ? '#e83030' : '#fff'); txt(g, 'LV' + c.lv, x + 30 + 6 * 7, yy, '#f8d838');
    txt(g, clsName(c), x + 30, yy + 10, '#a8b8f8');
    txt(g, `HP ${c.hp}/${c.mhp}`, x + 30, yy + 20); txt(g, statusTag(c), x + w - 30, yy + 20, '#f88');
    if (sel === i) hand(x + 2, yy + 8);
  });
}
function statusTag(c) { if (c.hp <= 0) return 'KO'; if (c.st.stone) return 'STN'; if (c.st.poison) return 'PSN'; if (c.st.sleep) return 'SLP'; if (c.st.para) return 'PAR'; if (c.st.silence) return 'SIL'; return ''; }
function openMainMenu() {
  sfx('ok');
  const panel = { update() {}, draw() { partyPanel(4, 4, 168, panel.sel, UI.some(u => u !== panel && u.y === 120 && u.w === 248)); win(4, 176, 168, 60); txt(g, 'GIL ' + G.gil, 14, 184, '#f8d838'); txt(g, 'CRYSTALS ' + Object.keys(G.crystals).length + '/4', 14, 196); txt(g, 'TIME ' + fmtTime(G.time), 14, 208); txt(g, 'LEVELS ' + G.party.map(c => c.lv).join('/'), 14, 220, '#a8b8f8'); } };
  push(panel);
  const items = [{ t: 'ITEMS' }, { t: 'MAGIC' }, { t: 'EQUIP' }, { t: 'STATUS' }, { t: 'ORDER' }, { t: 'SAVE', dis: R.map.kind !== 'world' && R.map.kind !== 'town' }, { t: 'SOUND' }, { t: 'KEY ITEMS' }, { t: 'ART' }, { t: 'QUIT' }];
  if (G.bench && G.bench.length) items.splice(5, 0, { t: 'ROSTER' });
  const IDX = ['ITEMS', 'MAGIC', 'EQUIP', 'STATUS', 'ORDER', 'SAVE', 'SOUND', 'KEY ITEMS', 'ART', 'QUIT'];
  const m = menu({ x: 176, y: 4, w: 76, h: items.length * 10 + 22, items, onCancel: () => pop(panel), onSel: (k) => {
    if (items[k].t === 'ROSTER') { rosterSwap(panel); return; }
    const i = IDX.indexOf(items[k].t);
    if (i === 0) itemMenu(panel);
    if (i === 1) choosePartner(panel, c => magicMenu(c, panel));
    if (i === 2) choosePartner(panel, c => equipMenu(c, panel));
    if (i === 3) choosePartner(panel, c => statusScreen(c));
    if (i === 4) choosePartner(panel, a => choosePartner(panel, b => { const ia = G.party.indexOf(a), ib = G.party.indexOf(b); [G.party[ia], G.party[ib]] = [G.party[ib], G.party[ia]]; sfx('ok'); }));
    if (i === 5) { save(); }
    if (i === 6) toggleMute();
    if (i === 7) keyItemsMenu();
    if (i === 8) { HD_ON = !HD_ON; try { localStorage.setItem('rpgArt', HD_ON ? 'hd' : 'classic'); } catch (e) {} toast(HD_ON ? 'HD ART ON' : 'CLASSIC ART'); }
    if (i === 9) confirm('Return to the title screen? Unsaved progress will be lost.', () => { UI.length = 0; MODE = 'title'; titleMenu = null; playMusic('title'); });
  } });
  void m;
}
function fmtTime(s) { s = Math.floor(s); return Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0'); }
function choosePartner(panel, cb, filter) {
  const ctl = { update() {
    if (nav('down')) { panel.sel = (panel.sel + 1) % 4; sfx('cur'); } if (nav('up')) { panel.sel = (panel.sel + 3) % 4; sfx('cur'); }
    if (A()) { const c = G.party[panel.sel]; if (filter && !filter(c)) { sfx('no'); return; } sfx('ok'); pop(ctl); const keep = panel.sel; cb(c); panel.sel = keep; }
    if (B()) { sfx('cur'); pop(ctl); panel.sel = undefined; }
  }, draw() {} };
  panel.sel = 0; push(ctl);
}
// description box under item / key item lists (3 lines)
function descBox(lines) { win(4, 182, 248, 54); lines.slice(0, 4).forEach((l, i) => txt(g, l, 12, 189 + i * 11, i === 0 ? '#f8d838' : '#fff')); }
const WHO_NAME = { W: 'Warrior', M: 'Brawler', R: 'Rogue', S: 'Spellblade', C: 'Cleric', B: 'Sorcerer' };
function itemDesc(id) {
  const it = ITEMS[id]; if (!it) return [];
  const flavor = ITEM_DESC[id];
  if (it.t === 'w' || it.t === 'a' || it.t === 's' || it.t === 'h') {
    const kind = { w: 'WEAPON', a: 'BODY ARMOR', s: 'SHIELD', h: 'HELM' }[it.t];
    const stat = it.t === 'w' ? `ATK ${it.atk}  ACC ${it.acc}` : `DEF ${it.def}`;
    const extra = it.slay ? (it.slay === 'all' ? ' STRONG VS ALL' : ' STRONG VS ' + it.slay.toUpperCase()) : it.el ? ' ' + it.el.toUpperCase() + ' DAMAGE' : it.res ? ' RESIST ' + (it.res === 'fireice' ? 'FIRE+ICE' : it.res.toUpperCase()) : it.immune ? ' BLOCKS ALL STATUS' : '';
    const who = it.promoOnly ? 'PALADIN ONLY' : it.who.length >= 6 ? 'ANYONE CAN EQUIP' : [...it.who].map(l => WHO_NAME[l]).join(' ');
    if (it.colo) return [flavor || kind, stat + extra, powText(it) || who, it.set ? setLine(it.set) : who];
    return [flavor || kind, stat + extra, who];
  }
  if (it.t === 'warp') return [flavor || 'Field item', 'Leaves a dungeon and returns', 'you to the world map.'];
  if (it.t === 'camp') return [flavor || 'Camping gear', `World map only: party +${it.heal >= 9999 ? 'ALL' : it.heal} HP${it.charges ? ', MAGIC' : ''}.`, 'Saves the game.'];
  if (it.t === 'key') return [it.n].concat(wrap(KEY_DESC[it.key] || '', 39));
  const lines = [flavor || 'Usable item'];
  if (it.heal) lines.push(it.heal >= 9999 ? 'Fully restores one ally\'s HP.' : `Restores ${it.heal} HP to one ally.`);
  if (it.cure) lines.push('Cures ' + it.cure.map(c => ({ poison: 'poison', stone: 'stone', sleep: 'sleep', para: 'paralysis', silence: 'silence' }[c])).join(', ') + '.');
  if (it.revive) lines.push(`Revives a fallen ally at ${Math.round(it.revive * 100)}% HP.`);
  return lines;
}
function itemMenu(panel) {
  const ids = () => Object.keys(G.inv).filter(k => G.inv[k] > 0);
  const build = () => ids().map(k => ({ t: ITEMS[k].n, r: G.inv[k], dis: !['use', 'camp', 'warp'].includes(ITEMS[k].t), id: k }));
  const m = menu({ x: 4, y: 120, w: 248, h: 62, cols: 2, items: build(), title: null, extra: mm => { const it = mm.items[mm.sel]; if (it && it.id) descBox(itemDesc(it.id)); }, onSel: (i) => {
    const id = m.items[i].id, it = ITEMS[id];
    if (it.t === 'warp') { if (R.map.kind !== 'dungeon') { say('That only works inside a dungeon.'); return; } G.inv[id]--; if (G.inv[id] <= 0) delete G.inv[id]; UI.length = 0; sfx('magic'); exitDungeonToWorld(); return; }
    if (it.t === 'camp') { if (R.map.kind !== 'world') { say('You can only camp on the world map.'); return; } useCamp(id); m.items = build(); m.sel = Math.min(m.sel, m.items.length - 1); return; }
    choosePartner(panel, c => { if (useItemOn(id, c)) { m.items = build(); m.sel = Math.max(0, Math.min(m.sel, m.items.length - 1)); } });
  } });
}
function useItemOn(id, c) {
  const it = ITEMS[id];
  if (it.revive) { if (c.hp > 0) { sfx('no'); return false; } c.hp = Math.max(1, Math.round(c.mhp * it.revive)); }
  else if (c.hp <= 0) { sfx('no'); return false; }
  if (it.heal) c.hp = Math.min(c.mhp, c.hp + it.heal);
  if (it.cure) { let any = 0; for (const s of it.cure) if (c.st[s]) { delete c.st[s]; any = 1; } if (!it.heal && !any) { sfx('no'); return false; } }
  G.inv[id]--; if (G.inv[id] <= 0) delete G.inv[id]; sfx('heal'); return true;
}
function useCamp(id) {
  const it = ITEMS[id]; G.inv[id]--; if (G.inv[id] <= 0) delete G.inv[id];
  for (const c of G.party) if (c.hp > 0 && !c.st.stone) { c.hp = Math.min(c.mhp, c.hp + it.heal); if (it.charges) refill(c); }
  sfx('heal'); save(); say(`You set up a ${it.n.toLowerCase()} and rest. The game was saved.`);
}
function keyItemsMenu() {
  const items = Object.keys(G.keys).map(k => ({ t: KEY_ITEMS[k], k })); if (!items.length) items.push({ t: '(NONE)', dis: 1 });
  menu({ x: 4, y: 120, w: 248, h: 62, cols: 2, title: null, items, extra: mm => { const it = mm.items[mm.sel]; if (it && it.k) descBox([it.t].concat(wrap(KEY_DESC[it.k] || '', 39))); }, onSel: () => {} });
}
function magicMenu(c, panel) {
  if (!c.spells.length) { say(`${c.name} knows no spells.`); return; }
  const build = () => c.spells.slice().sort((a, b) => SPELLS[a].lv - SPELLS[b].lv).map(s => { const S = SPELLS[s], field = ['heal', 'cure', 'revive', 'exit'].includes(S.eff); return { t: `L${S.lv} ${S.n}`, r: c.ch[S.lv], dis: !field || c.ch[S.lv] <= 0 || !alive(c) || c.st.silence, id: s }; });
  const m = menu({ x: 4, y: 120, w: 248, h: 116, cols: 2, title: c.name + ' MAGIC', items: build(), onSel: (i) => {
    const sp = m.items[i].id, S = SPELLS[sp];
    if (S.eff === 'exit') { if (R.map.kind !== 'dungeon') { say('That only works inside a dungeon.'); return; } c.ch[S.lv]--; UI.length = 0; sfx('magic'); exitDungeonToWorld(); return; }
    const cast = targets => { c.ch[S.lv]--; for (const t of targets) fieldSpell(S, c, t); sfx('heal'); m.items = build(); };
    if (S.tgt === 'aA') cast(G.party); else choosePartner(panel, t => { if (S.eff === 'revive' ? t.hp > 0 : t.hp <= 0) { sfx('no'); return; } cast([t]); });
  } });
}
function fieldSpell(S, c, t) {
  if (S.eff === 'heal' && t.hp > 0 && !t.st.stone) t.hp = Math.min(t.mhp, t.hp + Math.round(S.pow * (1 + rnd() * .5) + c.int / 2));
  if (S.eff === 'cure') for (const s of S.st) delete t.st[s];
  if (S.eff === 'revive' && t.hp <= 0) t.hp = Math.max(1, Math.round(t.mhp * S.pow));
}
function equipMenu(c, panel) {
  const SL = [['w', 'WEAPON'], ['a', 'ARMOR'], ['s', 'SHIELD'], ['h', 'HELM']];
  const info = { update() {}, draw() { win(4, 176, 248, 60); txt(g, `${c.name}  ATK ${atkOf(c)}  DEF ${defOf(c)}  HITS ${hitsOf(c)}`, 14, 184); txt(g, info.msg || 'CHOOSE A SLOT', 14, 198, '#a8b8f8'); txt(g, info.msg2 || '', 14, 212, '#f8d838'); } };
  push(info);
  const build = () => SL.map(([s, n]) => ({ t: n, r: c.eq[s] ? ITEMS[c.eq[s]].n : '-' }));
  const m = menu({ x: 4, y: 120, w: 248, h: 56, cols: 1, items: build(), title: null, rows: 4, onCancel: () => pop(info), onSel: (i) => {
    const slot = SL[i][0];
    const opts = Object.keys(G.inv).filter(k => G.inv[k] > 0 && ITEMS[k].t === slot && canEquip(c, k));
    const items = [{ t: '(REMOVE)', id: null }].concat(opts.map(k => ({ t: ITEMS[k].n, r: G.inv[k], id: k })));
    const preview = mm => { const id = mm.items[mm.sel].id; if (!id) { info.msg = 'TAKE OFF'; info.msg2 = ''; return; } const it = ITEMS[id]; const old = c.eq[slot]; c.eq[slot] = id; const a = atkOf(c), d = defOf(c); c.eq[slot] = old; info.msg = it.t === 'w' ? `ATK ${atkOf(c)} > ${a}` : `DEF ${defOf(c)} > ${d}`; info.msg2 = it.colo && powText(it) ? powText(it) : it.set ? setLine(it.set) : it.res ? 'RESISTS ' + it.res.toUpperCase() : it.slay ? 'STRONG VS ' + it.slay.toUpperCase() : it.immune ? 'BLOCKS ALL STATUS' : ''; };
    const sub = menu({ x: 4, y: 4, w: 248, h: 114, cols: 2, title: SL[i][1], items, onSel: (j) => {
      const id = sub.items[j].id, old = c.eq[slot];
      if (old) G.inv[old] = (G.inv[old] || 0) + 1;
      if (id) { G.inv[id]--; if (G.inv[id] <= 0) delete G.inv[id]; }
      c.eq[slot] = id; pop(sub); m.items = build(); info.msg = ''; info.msg2 = '';
    }, onCancel: () => { info.msg = ''; info.msg2 = ''; } });
    const up = sub.update; sub.update = () => { up(); if (UI[UI.length - 1] === sub) preview(sub); };
  } });
  void panel;
}
function statusScreen(c) {
  const s = { update() { if (A() || B()) { sfx('cur'); pop(s); } }, draw() {
    win(4, 4, 248, 232);
    drawHeroWalk(c.cls, c.promo, 0, (R.anim >> 4) & 1, 16, 16);
    txt(g, c.name, 40, 14); txt(g, clsName(c), 40, 26, '#a8b8f8'); txt(g, 'LV ' + c.lv, 160, 14, '#f8d838');
    txt(g, `EXP  ${c.xp}`, 16, 44); txt(g, `NEXT ${c.lv >= MAX_LV ? '-' : xpFor(c.lv + 1) - c.xp}`, 16, 56);
    txt(g, `HP   ${c.hp}/${c.mhp}`, 16, 72);
    const st = [['STR', c.str], ['AGI', c.agi], ['INT', c.int], ['VIT', c.vit], ['LCK', c.lck]];
    st.forEach(([k, v], i) => txt(g, `${k} ${v}`, 16, 92 + i * 12));
    const d = [['ATTACK', atkOf(c)], ['ACCURACY', accOf(c)], ['HITS', hitsOf(c)], ['DEFENSE', defOf(c)], ['EVADE', evaOf(c)]];
    d.forEach(([k, v], i) => txt(g, `${k} ${v}`, 120, 92 + i * 12));
    txt(g, 'MAGIC CHARGES', 16, 160, '#f8d838');
    for (let l = 1; l <= 8; l++) txt(g, `L${l}:${c.ch[l]}/${maxCharges(c, l)}`, 16 + ((l - 1) % 4) * 58, 174 + Math.floor((l - 1) / 4) * 12);
    txt(g, 'SPELLS ' + (c.spells.map(x => SPELLS[x].n).join(', ') || 'NONE').slice(0, 33), 16, 204, '#a8b8f8');
    txt(g, (c.spells.map(x => SPELLS[x].n).join(', ')).slice(33, 72), 16, 216, '#a8b8f8');
  } };
  push(s);
}

/* =============================== SHOPS / INN / CLINIC =============================== */
function openShop(kind) { openShopSpec(LOCS[R.map.id].shop, kind); }
function openShopSpec(shopId, kind, done) {
  const sh = SHOPS[shopId];
  const gilBox = { update() {}, draw() { win(176, 4, 76, 24); txt(g, 'GIL', 184, 12, '#f8d838'); const s = String(G.gil); txt(g, s, 244 - s.length * 6, 12); } };
  const close = () => { pop(gilBox); done && done(); };
  if (kind === 'inn') {
    push(gilBox);
    confirm(`INNKEEPER: A room for the night is ${sh.inn} gil. Stay?`, () => {
      if (G.gil < sh.inn) { say("INNKEEPER: You don't have enough gil.", close); return; }
      G.gil -= sh.inn; for (const c of G.party) if (c.hp > 0) { c.hp = c.mhp; refill(c); for (const k of ['sleep', 'para', 'silence']) delete c.st[k]; }
      R.flash = 30; stopMusic(); sfx('heal'); setTimeout(() => playMusic('town'), 900); save(true);
      say('INNKEEPER: Good morning! Your game has been saved.', close);
    }, close);
    return;
  }
  push(gilBox);
  if (kind === 'wm' || kind === 'bm') {
    const list = sh[kind];
    const who = { update() {}, draw() { win(4, 140, 248, 96); G.party.forEach((c, i) => { txt(g, c.name, 14, 148 + i * 22); const S = who.sp && SPELLS[who.sp]; const ok = S && canLearn(c, who.sp); txt(g, !S ? '' : c.spells.includes(who.sp) ? 'KNOWS' : ok ? 'CAN LEARN' : '-', 80, 148 + i * 22, ok ? '#f8d838' : '#8890b8'); txt(g, clsName(c), 160, 148 + i * 22, '#a8b8f8'); }); } };
    push(who);
    const m = menu({ x: 4, y: 4, w: 170, h: 134, title: kind === 'wm' ? 'WHITE MAGIC' : 'BLACK MAGIC', items: list.map(s => ({ t: `L${SPELLS[s].lv} ${SPELLS[s].n}`, r: SPELL_PRICE[SPELLS[s].lv], id: s })),
      onCancel: () => { pop(who); close(); }, onSel: (i) => {
        const sp = m.items[i].id, price = SPELL_PRICE[SPELLS[sp].lv];
        if (G.gil < price) { say('You cannot afford that.'); return; }
        const cands = G.party.filter(c => canLearn(c, sp));
        if (!cands.length) { say('Nobody in your party can learn that spell.'); return; }
        menu({ x: 120, y: 60, w: 110, h: 16 + cands.length * 10, items: cands.map(c => ({ t: c.name })), onSel: (j, mm) => { pop(mm); const c = cands[j]; G.gil -= price; c.spells.push(sp); sfx('coin'); toast(`${c.name} LEARNED ${SPELLS[sp].n.toUpperCase()}`); } });
      } });
    const up = m.update; m.update = () => { up(); who.sp = m.items[m.sel] && m.items[m.sel].id; };
    return;
  }
  const list = sh[kind] || [], price = id => sh.price ? sh.price(id) : ITEMS[id].p;
  const who = { update() {}, draw() { if (!who.id || !'wash'.includes(ITEMS[who.id].t)) return; win(4, 168, 248, 68); G.party.forEach((c, i) => { const ok = canEquip(c, who.id); txt(g, c.name, 14 + (i % 2) * 120, 176 + Math.floor(i / 2) * 12, ok ? '#fff' : '#8890b8'); txt(g, ok ? 'OK' : '--', 80 + (i % 2) * 120, 176 + Math.floor(i / 2) * 12, ok ? '#f8d838' : '#8890b8'); });
    const it = ITEMS[who.id]; txt(g, it.t === 'w' ? `ATTACK ${it.atk}  ACC ${it.acc}` : `DEFENSE ${it.def}`, 14, 204); txt(g, it.res ? 'RESISTS ' + it.res.toUpperCase() : it.slay ? 'STRONG VS ' + it.slay.toUpperCase() : it.immune ? 'BLOCKS ALL STATUS' : '', 14, 216, '#a8b8f8'); } };
  push(who);
  const top = menu({ x: 4, y: 4, w: 96, h: 52, items: [{ t: 'BUY' }, { t: 'SELL' }, { t: 'EXIT' }], onCancel: () => { pop(who); close(); }, onSel: (i, tm) => {
    if (i === 2) { pop(tm); pop(who); close(); return; }
    if (i === 0) {
      const bm = menu({ x: 4, y: 58, w: 248, h: 108, title: 'BUY', items: list.map(k => ({ t: ITEMS[k].n, r: price(k), id: k })), onSel: (j) => {
        const id = bm.items[j].id, it = ITEMS[id];
        if (it.t === 'key') { if (G.keys[it.key] || G.flags.spriteBought) { say('MERCHANT: Only one to a customer!'); return; } if (G.gil < it.p) { say('MERCHANT: Come back with more gil, friend.'); return; } G.gil -= it.p; G.keys[it.key] = 1; G.flags.spriteBought = 1; sfx('coin'); say('Received the Jarred Sprite! It glows and buzzes inside the glass.'); return; }
        const pr = price(id); qtyPick(pr, n => { G.gil -= pr * n; G.inv[id] = (G.inv[id] || 0) + n; sfx('coin'); });
      }, onCancel: () => { who.id = null; } });
      const up = bm.update; bm.update = () => { up(); who.id = bm.items[bm.sel] && bm.items[bm.sel].id; };
    }
    if (i === 1) {
      const build = () => Object.keys(G.inv).filter(k => G.inv[k] > 0).map(k => ({ t: ITEMS[k].n, r: Math.floor(ITEMS[k].p / 2), id: k, dis: ITEMS[k].p <= 0 }));
      const sm = menu({ x: 4, y: 58, w: 248, h: 108, title: 'SELL', items: build(), onSel: (j) => {
        const id = sm.items[j].id; G.inv[id]--; if (G.inv[id] <= 0) delete G.inv[id]; G.gil += Math.floor(ITEMS[id].p / 2); sfx('coin');
        sm.items = build(); sm.sel = Math.max(0, Math.min(sm.sel, sm.items.length - 1));
      } });
      void sm;
    }
  } });
  void top;
}
function qtyPick(price, cb) {
  const max = Math.max(0, Math.min(99, Math.floor(G.gil / price)));
  if (max < 1) { say('You cannot afford that.'); return; }
  const q = { n: 1, update() {
    if (nav('up') || nav('right')) { q.n = Math.min(max, q.n + 1); sfx('cur'); } if (nav('down') || nav('left')) { q.n = Math.max(1, q.n - 1); sfx('cur'); }
    if (A()) { pop(q); cb(q.n); } if (B()) { pop(q); sfx('cur'); }
  }, draw() { win(130, 100, 122, 40); txt(g, `HOW MANY? ${q.n}`, 140, 108); txt(g, `TOTAL ${price * q.n}`, 140, 122, '#f8d838'); } };
  push(q);
}
function clinic() {
  const dead = G.party.filter(c => c.hp <= 0 || c.st.stone);
  if (!dead.length) { say('HEALER: Everyone looks healthy. Come back if a friend falls.'); return; }
  const c = dead[0], price = c.lv * 20;
  confirm(`HEALER: I can restore ${c.name} for ${price} gil. Shall I?`, () => {
    if (G.gil < price) { say('HEALER: You need more gil.'); return; }
    G.gil -= price; c.hp = Math.max(1, c.hp); if (c.hp <= 0) c.hp = 1; delete c.st.stone; c.hp = Math.max(1, Math.round(c.mhp * .1)); sfx('heal'); say(`${c.name} is back on their feet!`);
  });
}

/* =============================== BATTLE =============================== */
let BT = null;
function startRandomBattle(table) {
  const forms = TABLES[table]; if (!forms) return;
  startBattle(pick(forms).map(([m, a, b]) => [m, ri(a, b)]), {});
}
function startBattle(groups, opt) {
  const enemies = [];
  for (const [id, n] of groups) for (let i = 0; i < n && enemies.length < 6; i++) { const m = MONSTERS[id]; enemies.push({ m, id, name: m.name, hp: m.hp, mhp: m.hp, st: {}, buf: {}, flash: 0, dead: 0, fade: 0 }); }
  // layout
  const bosses = enemies.filter(e => e.m.boss);
  let col = 0, row = 0, colW = 0;
  enemies.forEach((e, i) => {
    const s = 16 * e.m.scale;
    if (e.m.boss && bosses.length === 1 && enemies.length === 1) { e.x = 72 - s / 2; e.y = 70 - s / 2; return; }
    if (row >= 3 || (row > 0 && 12 + (row) * 44 + s > 140)) { row = 0; col += colW + 8; colW = 0; }
    e.x = 12 + col; e.y = 10 + row * 44 + Math.max(0, 40 - s) / 2; colW = Math.max(colW, s); row++;
  });
  BT = { enemies, opt, phase: 'intro', t: 0, ci: 0, cmds: [], queue: [], msg: [], fx: [], prev: { mode: MODE }, partyX: G.party.map(() => 0), runFailed: 0 };
  for (const c of G.party) c.buf = {};
  MODE = 'battle'; R.encFlash = 20; sfx('enc');
  playMusic(opt.music || (enemies.some(e => e.m.boss) ? 'boss' : 'battle'));
  BT.phase = 'intro';
}
function bAliveE() { return BT.enemies.filter(e => !e.dead); }
function battleUpdate() {
  R.anim++;
  if (R.encFlash > 0) { R.encFlash--; return; }
  for (const f of BT.fx) f.t++; BT.fx = BT.fx.filter(f => f.t < f.n);
  for (const e of BT.enemies) { if (e.flash > 0) e.flash--; if (e.poseT > 0) e.poseT--; if (e.dead && e.fade < 20) e.fade++; }
  if (BT.ppose) for (const p of BT.ppose) if (p && p.t > 0) p.t--;
  if (UI.length) return;
  BT.t++;
  if (BT.phase === 'intro') { BT.msg = [bAliveE().length > 1 ? 'Monsters appear!' : BT.enemies[0].name + ' appears!']; if (BT.t > 40 || A()) { BT.msg = []; beginRound(); } return; }
  if (BT.phase === 'cmd') return cmdPhase();
  if (BT.phase === 'exec') return execPhase();
  if (BT.phase === 'end') { if (BT.t > 30 && (A() || BT.t > 600)) BT.endCb(); }
}
// command phase with no menu open (should not happen): reopen the current fighter's menu
function cmdPhase() { if (!UI.length && BT.ci >= 0 && BT.ci < 4) openCmd(); }
function beginRound() {
  BT.phase = 'cmd'; BT.cmds = []; BT.ci = -1; nextChar(1);
}
function nextChar(dir) {
  const P = G.party, n = P.length, needs = j => able(P[j]) && !autoCmd(j);   // berserk heroes and colosseum fighters pick their own action
  let i = BT.ci + dir;
  while (i >= 0 && i < n && !needs(i)) i += dir;
  if (i >= n) { buildQueue(); return; }
  if (i < 0) { i = BT.ci; if (i < 0 || !needs(i)) { i = 0; while (i < n && !needs(i)) i++; if (i >= n) { buildQueue(); return; } } }
  BT.ci = i; BT.cmds[i] = null; openCmd();
}
function autoCmd(j) {
  const c = G.party[j];
  if (BT.opt.colo) { BT.cmds[j] = coloAI(c); return true; }
  if (berserk(c)) { BT.cmds[j] = { k: 'fight', t: pick(bAliveE()) }; return true; }
  return false;
}
function openCmd() {
  const c = G.party[BT.ci];
  BT.cmdMenu = menu({ x: 4, y: 150, w: 100, h: 86, cols: 1, noCancel: false, items: [{ t: 'FIGHT' }, { t: 'MAGIC', dis: !c.spells.length || c.st.silence }, { t: 'ITEM' }, { t: 'RUN', dis: BT.opt.boss || BT.enemies.some(e => e.m.boss) }],
    onCancel: () => { if (BT.ci > 0) { let j = BT.ci - 1; while (j >= 0 && !able(G.party[j])) j--; if (j >= 0) { BT.ci = j; BT.cmds[j] = null; openCmd(); return; } } openCmd(); },
    onSel: (i, m) => {
      if (i === 0) chooseEnemy(t => { pop(m); BT.cmds[BT.ci] = { k: 'fight', t }; nextChar(1); });
      if (i === 1) chooseSpell(c, (sp, t) => { pop(m); BT.cmds[BT.ci] = { k: 'magic', sp, t }; nextChar(1); });
      if (i === 2) chooseItem((id, t) => { pop(m); BT.cmds[BT.ci] = { k: 'item', id, t }; nextChar(1); });
      if (i === 3) { pop(m); BT.cmds[BT.ci] = { k: 'run' }; nextChar(1); }
    } });
}
function chooseEnemy(cb, all) {
  const list = bAliveE(); let i = 0;
  const s = { update() {
    if (nav('down') || nav('right')) { i = (i + 1) % list.length; sfx('cur'); } if (nav('up') || nav('left')) { i = (i - 1 + list.length) % list.length; sfx('cur'); }
    if (A()) { sfx('ok'); pop(s); cb(all ? 'allE' : list[i]); } if (B()) { sfx('cur'); pop(s); }
  }, draw() { if (all) { for (const e of list) hand(e.x - 10, e.y + 6); } else { const e = list[i]; hand(e.x - 10, e.y + 6); } } };
  push(s);
}
function chooseAlly(cb, all, allowDead) {
  let i = BT.ci >= 0 ? BT.ci : 0;
  const s = { update() {
    if (nav('down')) { i = (i + 1) % 4; sfx('cur'); } if (nav('up')) { i = (i + 3) % 4; sfx('cur'); }
    if (A()) { sfx('ok'); pop(s); cb(all ? 'allA' : G.party[i]); } if (B()) { sfx('cur'); pop(s); }
  }, draw() { if (all) G.party.forEach((c, k) => hand(184, 40 + k * 27)); else hand(184, 40 + i * 27); } };
  push(s);
}
function chooseSpell(c, cb) {
  const items = c.spells.slice().sort((a, b) => SPELLS[a].lv - SPELLS[b].lv).map(s => ({ t: `L${SPELLS[s].lv} ${SPELLS[s].n}`, r: c.ch[SPELLS[s].lv], dis: c.ch[SPELLS[s].lv] <= 0 || SPELLS[s].eff === 'exit', id: s }));
  const m = menu({ x: 4, y: 150, w: 248, h: 86, cols: 2, items, title: null, onSel: (i) => {
    const sp = m.items[i].id, S = SPELLS[sp];
    const done = t => { pop(m); cb(sp, t); };
    if (S.tgt === 'e1') chooseEnemy(done); else if (S.tgt === 'eA') chooseEnemy(done, true);
    else if (S.tgt === 'a1') chooseAlly(done, false); else chooseAlly(done, true);
  } });
}
function chooseItem(cb) {
  const items = Object.keys(G.inv).filter(k => G.inv[k] > 0 && ITEMS[k].t === 'use').map(k => ({ t: ITEMS[k].n, r: G.inv[k] - BT.cmds.filter(x => x && x.k === 'item' && x.id === k).length, id: k }));
  if (!items.length) { sfx('no'); return; }
  const m = menu({ x: 4, y: 150, w: 248, h: 86, cols: 2, items, onSel: (i) => { const id = m.items[i].id; if (m.items[i].r <= 0) { sfx('no'); return; } chooseAlly(t => { pop(m); cb(id, t); }); } });
}
function buildQueue() {
  const q = [];
  G.party.forEach((c, i) => { if (BT.cmds[i]) q.push({ who: c, side: 'p', cmd: BT.cmds[i], ini: c.agi + ri(0, c.agi + 10) }); });
  for (const e of bAliveE()) q.push({ who: e, side: 'e', ini: e.m.agi + ri(0, e.m.agi + 10) });
  q.sort((a, b) => b.ini - a.ini);
  BT.queue = q; BT.phase = 'exec'; BT.step = null; BT.t = 0;
}
// each action produces a list of message lines + effects, shown one by one
function execPhase() {
  if (BT.step) {
    BT.step.t++;
    const need = BT.step.wait;
    if (BT.step.t >= need || (A() && BT.step.t > 8)) { BT.step.i++; BT.step.t = 0; if (BT.step.i >= BT.step.lines.length) { finishStep(); } else showLine(); }
    return;
  }
  if (checkEnd()) return;
  const a = BT.queue.shift();
  if (!a) { endRoundTick(); if (checkEnd()) return; beginRound(); return; }
  const lines = doAction(a);
  if (!lines || !lines.length) return;
  BT.step = { lines, i: 0, t: 0, wait: 34, actor: a };
  showLine();
}
function showLine() { const ln = BT.step.lines[BT.step.i]; BT.msg = [ln.s]; if (ln.fx) ln.fx(); if (ln.sfx) sfx(ln.sfx); BT.step.wait = ln.wait || 34; }
function finishStep() { BT.step = null; BT.msg = []; BT.partyX = G.party.map(() => 0); }
function endRoundTick() {
  for (const c of G.party) if (alive(c) && c.st.poison) { c.hp = Math.max(0, c.hp - Math.max(1, Math.floor(c.mhp / 16))); }
  for (const c of G.party) { if (c.st.sleep && rnd() < .3) delete c.st.sleep; if (c.st.para && rnd() < .25) delete c.st.para; }
  for (const e of bAliveE()) { if (e.st.sleep && rnd() < .3) delete e.st.sleep; if (e.st.para && rnd() < .25) delete e.st.para; if (e.st.poison) e.hp = Math.max(1, e.hp - Math.max(1, Math.floor(e.mhp / 16))); }
}
function checkEnd() {
  if (BT.phase === 'end') return true;
  if (BT.fled) { BT.phase = 'end'; BT.t = 0; BT.msg = ['Escaped!']; BT.endCb = endBattle; for (const c of G.party) { for (const k of ['sleep', 'para', 'silence']) delete c.st[k]; c.buf = {}; } return true; }
  if (BT.opt.colo) { if (!bAliveE().length) { coloEnd(true); return true; } if (!G.party.some(alive)) { coloEnd(false); return true; } return false; }
  if (!bAliveE().length) { victory(); return true; }
  if (!G.party.some(alive)) { defeat(); return true; }
  return false;
}
function dmgFx(target, n, col = '#fff') { BT.fx.push({ k: 'num', target, n: String(n), col, t: 0, n2: 0, n: 40 }); }
function spark(target, col) { BT.fx.push({ k: 'spark', target, col, t: 0, n: 18 }); }
function targetPos(t) { if (t.m) return [t.x + 8 * t.m.scale, t.y + 4]; const i = G.party.indexOf(t); return [208, 36 + i * 27]; }
// a target that died before this turn: hit the next living monster in line (wrapping), never a wasted swing
function retargetE(t) {
  if (t && t !== 'allE' && !t.dead && t.hp > 0) return t;
  const E = BT.enemies, start = t && t !== 'allE' ? E.indexOf(t) : -1;
  for (let k = 1; k <= E.length; k++) { const e = E[(start + k + E.length) % E.length]; if (!e.dead && e.hp > 0) return e; }
  return null;
}
function partyWeights() { const w = [4, 3, 2, 2]; const list = []; G.party.forEach((c, i) => { if (alive(c)) for (let k = 0; k < w[i]; k++) list.push(c); }); return list; }
function doAction(a) {
  const L = [];
  if (a.side === 'p') {
    const c = a.who, cmd = a.cmd, idx = G.party.indexOf(c);
    if (!able(c)) return L;
    const step = (pose = 'attack') => { BT.partyX[idx] = -16; (BT.ppose || (BT.ppose = []))[idx] = { p: pose, t: 24 }; };
    if (cmd.k === 'run') {
      const lvl = Math.max(...bAliveE().map(e => e.m.lv)), chance = clamp(45 + (c.agi + c.lck) / 2 - lvl + (CLASSES[c.cls].run || 0), 10, 95);
      if (rnd() * 100 < chance) { L.push({ s: c.name + ' runs away!', sfx: 'run', fx: () => { step(); BT.fled = 1; } }); BT.queue = []; BT.phase = 'exec'; BT.after = 'fled'; }
      else L.push({ s: c.name + " couldn't get away!", sfx: 'no', fx: step });
      return L;
    }
    if (cmd.k === 'fight') {
      const t = retargetE(cmd.t); if (!t) return L;
      const r = physPvE(c, t);
      L.push({ s: `${c.name} attacks ${cmd.again ? 'again' : t.name}`, fx: step, wait: 18 });
      L.push(r.miss ? { s: 'Miss!', sfx: 'miss', wait: 22 } : { s: `${r.hits > 1 ? r.hits + ' hits! ' : ''}${r.crit ? 'Critical! ' : ''}${r.dmg} damage`, sfx: r.crit ? 'crit' : 'hit', fx: () => { t.flash = 10; dmgFx(t, r.dmg); applyEDmg(t, r.dmg); } });
      if (r.status) L.push({ s: `${t.name} is ${STNAME[r.status]}!` });
      const steal = r.miss ? 0 : Math.floor(r.dmg * setBonus(c, 'steal', 0));
      if (steal > 0) L.push({ s: `${c.name} drains ${steal} HP`, sfx: 'heal', fx: () => { c.hp = Math.min(c.mhp, c.hp + steal); spark(c, '#e83030'); }, wait: 22 });
      // follow-ups run as their own actions so each one sees the result of the last: gear procs, then the next swing
      const more = [];
      if (!r.miss) for (const [sp, ch, src] of procList(c)) if (rnd() < ch) more.push({ who: c, side: 'p', cmd: { k: 'proc', sp, src, t } });
      const left = cmd.left !== undefined ? cmd.left : attackReps(c) - 1;
      if (left > 0) more.push({ who: c, side: 'p', cmd: { k: 'fight', t, again: 1, left: left - 1 } });
      BT.queue.unshift(...more);
      return L.concat(killLines(t, r.dmg));
    }
    if (cmd.k === 'proc') {
      const S = SPELLS[cmd.sp]; let t;
      if (S.tgt === 'eA') t = 'allE'; else if (S.tgt === 'aA') t = 'allA';
      else if (S.tgt === 'e1') { t = retargetE(cmd.t); if (!t) return L; }
      else if (S.eff === 'revive') { t = G.party.find(x => x.hp <= 0); if (!t) return L; }
      else if (S.eff === 'cure') { t = G.party.find(x => alive(x) && S.st.some(k => x.st[k])); if (!t) return L; }
      else { const live = G.party.filter(alive); if (!live.length) return L; t = live.reduce((a, b) => b.hp / b.mhp < a.hp / a.mhp ? b : a); }
      L.push({ s: `${cmd.src} casts ${S.n}!`, sfx: 'magic', fx: () => step('cast'), wait: 22 });
      return L.concat(castSpell(S, c, t));
    }
    if (cmd.k === 'item') {
      const it = ITEMS[cmd.id], t = cmd.t;
      if (!G.inv[cmd.id]) return [{ s: `${c.name} has nothing to use.` }];
      L.push({ s: `${c.name} uses ${it.n}`, fx: () => step('cast'), wait: 20 });
      const ok = useItemOn(cmd.id, t);
      L.push({ s: ok ? (it.heal ? `${t.name} recovers HP` : it.revive ? `${t.name} revives!` : `${t.name} is cured`) : 'No effect.', sfx: ok ? 'heal' : 'no', fx: () => ok && spark(t, '#78f8a8') });
      return L;
    }
    if (cmd.k === 'magic') {
      const S = SPELLS[cmd.sp];
      if (!cmd.free && c.ch[S.lv] <= 0) return [{ s: `${c.name} is out of L${S.lv} magic.` }];
      if (c.st.silence) return [{ s: `${c.name} is silenced!` }];
      if (!cmd.free) {
        c.ch[S.lv]--;
        // double cast / haste: extra casts of the same spell for the same single charge
        const extra = []; for (let k = 1; k < castReps(c); k++) extra.push({ who: c, side: 'p', cmd: { k: 'magic', sp: cmd.sp, t: cmd.t, free: 1 } });
        BT.queue.unshift(...extra);
      }
      L.push({ s: `${c.name} casts ${S.n}${cmd.free ? ' again' : ''}`, sfx: 'magic', fx: () => step('cast'), wait: 22 });
      return L.concat(castSpell(S, c, cmd.t));
    }
  } else {
    const e = a.who; if (e.dead) return L;
    if (e.st.sleep || e.st.para) return L;
    if (e.st.stone) return L;
    const tryCast = e.m.cast && rnd() < e.m.cast;
    const pool = [].concat(e.st.silence ? [] : e.m.spells.map(s => ['s', s]), e.m.skills.map(s => ['k', s]));
    if (tryCast && pool.length) {
      const [k, id] = pick(pool);
      if (k === 's') { const S = SPELLS[id]; L.push({ s: `${e.name} casts ${S.n}`, sfx: 'magic', fx: () => { e.flash = 12; setPose(e, 'cast'); }, wait: 24 }); return L.concat(monSpell(S, e)); }
      const K = MSKILL[id]; L.push({ s: `${e.name}: ${K.n}`, sfx: 'magic', fx: () => { e.flash = 12; setPose(e, 'cast'); }, wait: 24 }); return L.concat(monSkill(K, e));
    }
    const pool2 = partyWeights(); if (!pool2.length) return L;
    const t = pick(pool2), hits = e.m.boss && e.m.lv > 15 ? 2 : 1;
    let total = 0, miss = 0, status = null;
    for (let h = 0; h < hits; h++) {
      const chance = clamp(68 + e.m.lv - evaOf(t) - (t.buf.eva || 0) + (t.st.sleep || t.st.para ? 40 : 0), 20, 98);
      if (rnd() * 100 >= chance) { miss++; continue; }
      let d = Math.round(e.m.atk * (1 + rnd() * .5) - (defOf(t) + (t.buf.def || 0)) / 2 - (e.buf.weak || 0)); d = Math.max(1, Math.round(d * guardOf(t)));
      total += d;
      if (e.m.status && !immune(t) && rnd() < .22) status = e.m.status;
    }
    L.push({ s: `${e.name} attacks ${t.name}`, fx: () => { e.flash = 12; setPose(e, 'attack'); }, wait: 16 });
    if (miss === hits) L.push({ s: 'Miss!', sfx: 'miss', wait: 22 });
    else {
      L.push({ s: `${total} damage`, sfx: 'hit', fx: () => { R.shake = 6; hitPose(t); dmgFx(t, total); t.hp = Math.max(0, t.hp - total); if (t.hp > 0 && (t.st.sleep) && rnd() < .5) delete t.st.sleep; if (status && t.hp > 0) t.st[status] = 1; } });
      if (status) L.push({ s: `${t.name} is ${STNAME[status]}!`, wait: 26 });
      L.push({ s: '', wait: 1, fx: () => { if (t.hp <= 0) { sfx('die'); } } });
      if (t.hp - total <= 0) L.push({ s: `${t.name} falls!`, wait: 30 });
    }
    return L;
  }
  return L;
}
const STNAME = { poison: 'poisoned', stone: 'turned to stone', sleep: 'asleep', para: 'paralyzed', silence: 'silenced' };
function physPvE(c, t) {
  const hits = hitsOf(c) * (hasted(c) ? 2 : 1), it = c.eq.w ? ITEMS[c.eq.w] : null;
  let dmg = 0, landed = 0, crit = false, status = null;
  for (let h = 0; h < hits; h++) {
    const chance = clamp(70 + accOf(c) - Math.floor(t.m.agi / 2) + (t.st.sleep || t.st.para ? 40 : 0), 20, 99);
    if (rnd() * 100 >= chance) continue;
    landed++;
    let atk = atkOf(c) + (c.buf.atk || 0);
    let mult = 1;
    if (it && it.slay && (it.slay === 'all' || (it.slay === 'undead' && t.m.undead) || (it.slay === 'dragon' && t.m.dragon) || (it.slay === 'magic' && t.m.spells.length))) mult *= 1.6;
    if (it && it.el && t.m.weak === it.el) mult *= 1.6;
    if (it && it.el && t.m.res === it.el) mult *= .5;
    const isCrit = rnd() * 100 < 4 + c.lck / 8;
    let d = isCrit ? atk * 2 * mult : atk * (1 + rnd() * .5) * mult - (t.m.def - (t.buf.def || 0)) / 2;
    d = Math.max(1, Math.round(d)); dmg += d; if (isCrit) crit = true;
  }
  return { miss: landed === 0, hits: landed, dmg, crit, status };
}
function applyEDmg(t, d) { setPose(t, 'hit'); t.hp = Math.max(0, t.hp - d); if (t.st.sleep && rnd() < .5) delete t.st.sleep; }
function killLines(t, d) {
  return [{ s: '', wait: 1, fx: () => { if (t.hp <= 0 && !t.dead) { t.dead = 1; sfx('die'); } } }].concat(t.hp - d <= 0 || t.hp <= 0 ? [{ s: `${t.name} is defeated!`, wait: 22 }] : []);
}
function elemMult(el, t, isParty) {
  if (!el) return 1;
  if (isParty) { const r = resOf(t); if (r.has(el) || (t.buf['r' + el]) || t.buf.rall) return .5; return 1; }
  if (t.m.weak === el) return 2; if (t.m.res === el) return .5; return 1;
}
function castSpell(S, c, tsel) {
  const L = [];
  const ens = tsel === 'allE' ? bAliveE() : [retargetE(tsel)].filter(Boolean);
  const als = tsel === 'allA' ? G.party.slice() : [tsel];
  if (S.eff === 'dmg' || S.eff === 'undead') {
    for (const t of ens) {
      if (S.eff === 'undead' && !t.m.undead) { L.push({ s: `${t.name}: no effect`, wait: 18 }); continue; }
      let d = Math.round((S.pow * (1 + rnd() * .6) + c.int * .6) * elemMult(S.el, t) * spellMult(c));
      L.push({ s: `${t.name} takes ${d}`, sfx: 'hit', fx: () => { t.flash = 10; spark(t, S.el === 'fire' ? '#f86818' : S.el === 'ice' ? '#a8e8f8' : S.el === 'bolt' ? '#f8f858' : '#f8f8f8'); dmgFx(t, d); applyEDmg(t, d); }, wait: 26 });
      L.push(...killLines(t, d).map(l => Object.assign(l, { s: l.s })));
      fixKill(L, t, d);
    }
  } else if (S.eff === 'stat' || S.eff === 'kill' || S.eff === 'debuff') {
    for (const t of ens) {
      const resist = t.m.boss || (S.eff === 'kill' && t.m.lv > c.lv + 8);
      const ch = S.eff === 'debuff' ? 100 : S.pow - t.m.lv / 2 + c.int / 4;
      if (resist && S.eff !== 'debuff') { L.push({ s: `${t.name} resists!`, wait: 20 }); continue; }
      if (rnd() * 100 < ch) {
        if (S.eff === 'kill') { L.push({ s: `${t.name} is erased!`, fx: () => { t.hp = 0; t.dead = 1; sfx('die'); }, wait: 26 }); }
        else if (S.eff === 'debuff') { L.push({ s: `${t.name} is weakened`, fx: () => { t.buf.weak = (t.buf.weak || 0) + S.pow; spark(t, '#a858c8'); } }); }
        else if (S.st === 'stone') L.push({ s: `${t.name} turns to stone!`, fx: () => { t.hp = 0; t.dead = 1; sfx('die'); }, wait: 26 });
        else L.push({ s: `${t.name} is ${STNAME[S.st]}!`, fx: () => { t.st[S.st] = 1; spark(t, '#a858c8'); } });
      } else L.push({ s: `${t.name}: missed`, wait: 18 });
    }
  } else if (S.eff === 'heal') {
    for (const t of als) { if (t.hp <= 0 || t.st.stone) continue; const h = Math.round((S.pow * (1 + rnd() * .5) + c.int / 2) * spellMult(c)); L.push({ s: `${t.name} recovers ${Math.min(h, t.mhp - t.hp)} HP`, sfx: 'heal', fx: () => { t.hp = Math.min(t.mhp, t.hp + h); spark(t, '#78f8a8'); }, wait: 22 }); }
  } else if (S.eff === 'cure') {
    for (const t of als) L.push({ s: `${t.name} is cured`, sfx: 'heal', fx: () => { for (const s of S.st) delete t.st[s]; spark(t, '#78f8a8'); } });
  } else if (S.eff === 'revive') {
    for (const t of als) L.push(t.hp <= 0 ? { s: `${t.name} revives!`, sfx: 'heal', fx: () => { t.hp = Math.max(1, Math.round(t.mhp * S.pow)); spark(t, '#f8f8a8'); } } : { s: 'No effect.' });
  } else if (S.eff === 'buff') {
    for (const t of als) {
      if (!alive(t)) continue;
      if (S.st === 'haste') L.push({ s: `${t.name} speeds up!`, fx: () => { t.buf.haste = 1; spark(t, '#f8f858'); } });
      else if (S.st.startsWith('r')) L.push({ s: `${t.name} is warded`, fx: () => { t.buf[S.st] = 1; spark(t, '#a8e8f8'); }, wait: 18 });
      else L.push({ s: `${t.name}: ${S.st.toUpperCase()} up`, fx: () => { t.buf[S.st] = (t.buf[S.st] || 0) + S.pow; spark(t, '#a8e8f8'); }, wait: 18 });
    }
  }
  return L;
}
function fixKill() {}
function monSpell(S, e) {
  const L = [];
  if (S.eff === 'dmg') {
    const ts = S.tgt === 'eA' ? G.party.filter(alive) : [pick(partyWeights())].filter(Boolean);
    for (const t of ts) { const d = Math.max(1, Math.round(S.pow * (.7 + rnd() * .4) * elemMult(S.el, t, true) * guardOf(t))); L.push(partyHit(t, d, S.el)); }
  } else if (S.eff === 'stat' || S.eff === 'kill') {
    const ts = S.tgt === 'eA' ? G.party.filter(alive) : [pick(partyWeights())].filter(Boolean);
    for (const t of ts) {
      if (immune(t) || rnd() * 100 > S.pow - t.lv / 3) { L.push({ s: `${t.name} resists`, wait: 18 }); continue; }
      if (S.eff === 'kill') L.push({ s: `${t.name} is struck down!`, fx: () => { t.hp = 0; sfx('die'); }, wait: 26 });
      else L.push({ s: `${t.name} is ${STNAME[S.st]}!`, fx: () => { t.st[S.st] = 1; } });
    }
  } else if (S.eff === 'debuff') { const t = pick(partyWeights()); if (t) L.push({ s: `${t.name} is weakened`, fx: () => { t.buf.atk = (t.buf.atk || 0) - S.pow; } }); }
  else L.push({ s: 'Nothing happens.' });
  return L;
}
function monSkill(K, e) {
  const L = [];
  const ts = K.tgt === 'aA' ? G.party.filter(alive) : [pick(partyWeights())].filter(Boolean);
  for (const t of ts) {
    if (K.st) { if (immune(t) || rnd() * 100 > K.ch) { L.push({ s: `${t.name} resists`, wait: 18 }); continue; } L.push({ s: `${t.name} is ${STNAME[K.st]}!`, fx: () => { t.st[K.st] = 1; } }); continue; }
    const d = Math.max(1, Math.round((e.m.atk * K.pow * (.6 + rnd() * .3) * elemMult(K.el, t, true) - (K.el ? 0 : defOf(t) / 4)) * guardOf(t)));
    L.push(partyHit(t, d, K.el));
    if (K.drain) L.push({ s: `${e.name} drinks the life`, fx: () => { e.hp = Math.min(e.mhp, e.hp + d); } });
  }
  return L;
}
function hitPose(t) { const i = G.party.indexOf(t); if (i >= 0) (BT.ppose || (BT.ppose = []))[i] = { p: 'hit', t: 20 }; }
function partyHit(t, d, el) {
  return { s: `${t.name} takes ${d}`, sfx: 'hit', fx: () => { R.shake = 6; hitPose(t); dmgFx(t, d); spark(t, el === 'fire' ? '#f86818' : el === 'ice' ? '#a8e8f8' : el === 'bolt' ? '#f8f858' : '#f8f8f8'); t.hp = Math.max(0, t.hp - d); if (t.hp <= 0) sfx('die'); }, wait: 24 };
}
function victory() {
  BT.phase = 'end'; BT.t = 0;
  const xp = BT.enemies.reduce((s, e) => s + e.m.xp, 0), gil = BT.enemies.reduce((s, e) => s + e.m.gil, 0);
  const winners = G.party.filter(alive), each = Math.ceil(xp / Math.max(1, winners.length));
  G.gil += gil;
  const lines = [`Victory! ${xp} EXP, ${gil} GIL`];
  for (const c of winners) {
    c.xp += each;
    while (c.lv < MAX_LV && c.xp >= xpFor(c.lv + 1)) {
      const r = gainLevel(c), slot = c.uid !== undefined ? c.uid : G.party.indexOf(c);
      lines.push(`${c.name} reached level ${c.lv}! HP +${r.hp}${r.up.length ? ', ' + r.up.map(s => s.toUpperCase()).join(' ') + ' up' : ''}`);
      reward(`lv:${slot}:${c.lv}`, 'level', `${c.name} reached level ${c.lv}`);
    }
  }
  for (const id of rollDrops(BT.enemies.length)) { G.inv[id] = (G.inv[id] || 0) + 1; lines.push(`Found ${ITEMS[id].n}!`); }
  for (const c of G.party) { for (const k of ['sleep', 'para', 'silence']) delete c.st[k]; c.buf = {}; }
  stopMusic(); playMusic('victory', true);
  const bossId = BT.opt.boss;
  BT.msg = []; R.lastMon = BT.enemies[0].id;
  const after = () => { endBattle(); if (bossId) bossWon(bossId); };
  BT.endCb = () => {};
  sayAll(lines, after);
  for (const l of lines) if (/reached level/.test(l)) { sfx('level'); break; }
}
/* ---- loot: each monster has a DROP_CHANCE roll. The table is the closest town's shop:
   75% consumables / 25% weapons+armor, and inside each group cheaper items are more likely (weight = 1/price). ---- */
const DROP_CHANCE = .10;
function hereXY() {
  const m = G.pos.m;
  if (m === 'world') return [G.pos.x, G.pos.y];
  if (LOCS[m]) return [LOCS[m].x, LOCS[m].y];
  const L = LOCS[DUN_EXIT[m]]; return L ? [L.x, L.y] : [LOCS.aldenmoor.x, LOCS.aldenmoor.y];
}
function closestShop() {
  const [x, y] = hereXY(); let best = null, bd = 1e9;
  for (const k in LOCS) { const L = LOCS[k]; if (L.kind !== 'town' || !SHOPS[L.shop]) continue; const d = (L.x - x) ** 2 + (L.y - y) ** 2; if (d < bd) { bd = d; best = SHOPS[L.shop]; } }
  return best;
}
function weighted(ids) { let tot = 0; for (const id of ids) tot += 1 / ITEMS[id].p; let r = rnd() * tot; for (const id of ids) { r -= 1 / ITEMS[id].p; if (r <= 0) return id; } return ids[ids.length - 1]; }
function rollDrops(n) {
  const sh = closestShop(), out = []; if (!sh) return out;
  const use = sh.i.filter(id => ITEMS[id] && ITEMS[id].t !== 'key' && ITEMS[id].p > 0), gear = sh.w.concat(sh.a).filter(id => ITEMS[id] && ITEMS[id].p > 0);
  for (let i = 0; i < n; i++) {
    if (rnd() >= DROP_CHANCE) continue;
    const pool = (rnd() < .75 && use.length) || !gear.length ? use : gear;
    if (pool.length) out.push(weighted(pool));
  }
  return out;
}
function defeat() {
  BT.phase = 'end'; BT.t = 0; BT.msg = ['The party has fallen...']; stopMusic(); sfx('die');
  BT.endCb = () => { BT = null; UI.length = 0; const s = loadLocal(); if (s) { G = s; migrate(); MODE = 'map'; loadMap(G.pos.m, G.pos.f, true); say('You wake at your last save point...'); } else { MODE = 'title'; titleMenu = null; } };
}
function endBattle() {
  const fromBoss = BT.opt.boss;
  BT = null; MODE = 'map'; UI.length = 0;
  if (!G.party.some(alive)) return;
  if (G.pos.m === 'world') playMusic('world'); else if (DUNGEONS[G.pos.m]) playMusic('dungeon'); else playMusic('town');
  if (fromBoss === 'brisk') { G.flags.ship = 1; G.ship = { x: R.docks.halyard[0], y: R.docks.halyard[1] }; reward('q:ship', 'quest', QUESTS.ship); reward('b:brisk', 'boss', 'Captain Brisk'); save(true); sayAll(['BRISK: Alright, alright! You win! Take the ship, it\'s at the east dock. Just let us go!', 'You got a SHIP! Walk onto it at the dock to set sail.']); return true; }
}
function battleDraw() {
  // background
  const th = R.map && R.map.kind === 'dungeon' ? THEMES[R.map.theme] : null;
  g.fillStyle = '#000'; g.fillRect(0, 0, SW, SH);
  const bg = th ? th.f2 : (G.veh === 'ship' ? '#2050d8' : '#38a838');
  g.fillStyle = bg; g.fillRect(0, 30, SW, 112);
  g.fillStyle = th ? th.w2 : (G.veh === 'ship' ? '#80a8f8' : '#88c8f8'); g.fillRect(0, 0, SW, 30);
  if (!th) { g.fillStyle = G.veh === 'ship' ? '#1838a8' : '#288828'; for (let x = 0; x < SW; x += 16) g.fillRect(x, 30 + ((x / 16) % 2) * 2, 10, 2); }
  const bd = hd(BT.bd || (BT.bd = backdropId())); if (bd) { g.save(); g.beginPath(); g.rect(0, 0, SW, 144); g.clip(); drawFit(g, bd, 0, 0, SW, 144, false, true); g.restore(); }
  const sh = R.shake > 0 ? (R.shake--, (R.anim % 2 ? 2 : -2)) : 0;
  // enemies
  for (const e of BT.enemies) {
    if (e.dead && e.fade >= 20) continue;
    const img = monSprite(e.m.tpl, e.m.pal, e.m.scale);
    if (e.dead) { g.globalAlpha = 1 - e.fade / 20; }
    const pose = e.poseT > 0 ? e.pose : 'idle', him = hd('RPG_M_' + e.id + '_' + pose) || hd('RPG_M_' + e.id + '_idle');
    if (him) { const s = 16 * e.m.scale, blink = e.flash > 0 && pose === 'hit' && (e.flash >> 1) % 2; if (!blink) drawFit(g, him, e.x - s * .15, e.y - s * .25, s * 1.3, s * 1.3, false); }
    else g.drawImage(e.flash > 0 && (e.flash >> 1) % 2 ? flashOf(img) : img, e.x, e.y);
    g.globalAlpha = 1;
    if (e.st.sleep || e.st.para) txt(g, e.st.sleep ? 'Z' : '*', e.x + 2, e.y - 2, '#f8d838');
  }
  // party
  G.party.forEach((c, i) => {
    const x = 200 + (BT.partyX[i] || 0) + (i === BT.ci && BT.phase === 'cmd' ? -12 : 0), y = 36 + i * 27 + sh;
    const pp = BT.ppose && BT.ppose[i] && BT.ppose[i].t > 0 ? BT.ppose[i].p : 'idle';
    if (c.hp <= 0) { if (drawHeroBattle(c, 'ko', x, y)) return; g.save(); g.translate(x + 8, y + 12); g.rotate(Math.PI / 2); g.drawImage(heroSprite(c.cls, c.promo, 2, 0), -8, -8); g.restore(); return; }
    if (!c.st.stone && drawHeroBattle(c, pp, x, y + (c.hp < c.mhp / 4 && pp === 'idle' ? 2 : 0))) { if (c.st.sleep) txt(g, 'Z', x + 12, y - 4, '#f8d838'); return; }
    let img = heroSprite(c.cls, c.promo, 2, BT.phase === 'cmd' && i === BT.ci ? (R.anim >> 3) & 1 : 0);
    if (c.st.stone) { img = mk(16, 16, gg => { gg.drawImage(img, 0, 0); gg.globalCompositeOperation = 'source-in'; gg.fillStyle = '#909090'; gg.fillRect(0, 0, 16, 16); }); }
    const low = c.hp < c.mhp / 4;
    g.drawImage(img, x, y + (low ? 3 : 0));
    if (c.st.sleep) txt(g, 'Z', x + 12, y - 4, '#f8d838');
  });
  // fx
  for (const f of BT.fx) {
    const [x, y] = targetPos(f.target);
    if (f.k === 'num') txt(g, f.n, x - f.n.length * 3, y - Math.min(10, f.t), f.col);
    if (f.k === 'spark') { g.fillStyle = f.col; for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28 + f.t / 5, r = f.t; g.fillRect(x + Math.cos(a) * r, y + 8 + Math.sin(a) * r, 2, 2); } }
  }
  // bottom windows
  win(0, 144, 104, 96);
  const groups = {}; for (const e of bAliveE()) groups[e.name] = (groups[e.name] || 0) + 1;
  Object.entries(groups).slice(0, 7).forEach(([n, k], i) => { txt(g, n.length > 11 ? n.slice(0, 11) : n, 8, 152 + i * 12); txt(g, String(k), 92, 152 + i * 12, '#f8d838'); });
  win(104, 144, 152, 96);
  G.party.forEach((c, i) => {
    const y = 152 + i * 21; txt(g, c.name, 112, y, i === BT.ci && BT.phase === 'cmd' ? '#f8d838' : '#fff');
    const tag = statusTag(c); txt(g, tag, 210, y, '#f88');
    txt(g, `HP ${c.hp}/${c.mhp}`, 112, y + 9, c.hp < c.mhp / 4 ? '#f8a838' : '#fff');
  });
  if (BT.msg.length && BT.msg[0]) { win(0, 0, SW, 26); txt(g, BT.msg[0].slice(0, 41), 8, 9); }
  if (R.encFlash > 0) { g.fillStyle = R.encFlash % 4 < 2 ? '#fff' : '#000'; g.globalAlpha = R.encFlash / 20; g.fillRect(0, 0, SW, SH); g.globalAlpha = 1; }
}

/* =============================== ENDING =============================== */
let END = null;
function startEnding() {
  MODE = 'ending'; END = { t: 0 }; playMusic('title'); G.flags.done = 1;
  // after the credits the party stands beside the airship on the world map, with the colosseum risen
  G.pos = { m: 'world', x: G.air ? G.air.x : LOCS.aldenmoor.x, y: G.air ? G.air.y : LOCS.aldenmoor.y + 1, f: 0 }; G.veh = 'foot';
  save(true);
}
const CREDITS = ['THE FOUR CRYSTALS SHINE', '', 'THE LOOP IS BROKEN.', 'THE FIENDS WILL NOT RETURN.', '', 'NO ONE IN ALDENMOOR', 'REMEMBERS THE WARRIORS', 'WHO SAVED THEM...', '', '...BUT THE VILLAGE OF GSD', 'GAINED A LOT OF NEW WORKERS.', '', '', 'LEGEND OF THE FOUR CRYSTALS', 'A GSD CONSULTANTS GAME', '', 'THANK YOU FOR PLAYING', '', '', 'A LETTER SEALED IN GOLD', 'FINDS THE PARTY...', '', 'THE COLOSSEUM HAS RISEN', 'FROM THE SEA, SOUTHEAST', 'OF ALDENMOOR.', '', 'CHAMPIONS, BRING YOUR', 'TREASURES. THE ARENA AWAITS.', '', '', 'THE END?'];
function endingUpdate() {
  END.t++;
  if (END.t > 2100 && (A() || B())) {
    MODE = 'map'; loadMap('world', 0, true);
    sayAll(['A gold-sealed letter: "Champions of the Four Crystals! The COLOSSEUM has risen from the sea southeast of Aldenmoor."', '"Wager your treasures, win legendary gear, and meet new fighters who want to join you. Sail or fly in. -- The Arena Master"']);
  }
}
function endingDraw() {
  g.fillStyle = '#000'; g.fillRect(0, 0, SW, SH); drawStars();
  CREDITS.forEach((l, i) => { const y = 250 + i * 16 - END.t * .35; const yy = i === CREDITS.length - 1 ? Math.max(112, y) : y; if (yy > -10 && yy < 250) txt(g, l, 128 - l.length * 3, yy, i === CREDITS.length - 1 ? '#f8d838' : '#fff'); });
  G.party.forEach((c, i) => drawHeroWalk(c.cls, c.promo, 0, (R.anim >> 4) & 1, 88 + i * 20, 200));
}

/* =============================== LOOP =============================== */
function frame() {
  g.setTransform(Q, 0, 0, Q, 0, 0); g.imageSmoothingEnabled = false;
  if (MODE === 'title') { titleUpdate(); }
  else if (MODE === 'create') { createUpdate(); }
  else if (MODE === 'map') { mapUpdate(); }
  else if (MODE === 'battle') { battleUpdate(); }
  else if (MODE === 'scene') { R.anim++; }
  else if (MODE === 'ending') { endingUpdate(); R.anim++; }
  if (MODE === 'title' || MODE === 'create') R.anim++;
  const top = UI[UI.length - 1]; if (top && MODE !== 'battle' || (top && MODE === 'battle' && R.encFlash <= 0)) top.update();
  if (G && (MODE === 'map' || MODE === 'battle' || MODE === 'scene')) G.time += 1 / 60;
  // draw
  if (MODE === 'title') titleDraw();
  else if (MODE === 'create') createDraw();
  else if (MODE === 'map') drawMap();
  else if (MODE === 'battle' && BT) battleDraw();
  else if (MODE === 'scene') sceneDraw();
  else if (MODE === 'ending') endingDraw();
  for (const u of UI) u.draw();
  if (R.flash > 0) { g.fillStyle = `rgba(255,255,255,${R.flash / 30 * .8})`; g.fillRect(0, 0, SW, SH); R.flash--; }
  if (TOASTS.length) { const t = TOASTS[0]; const w = t.s.length * 6 + 16; win(128 - w / 2, 28, w, 20); txt(g, t.s, 128 - w / 2 + 8, 34, '#f8d838'); if (--t.t <= 0) TOASTS.shift(); }
  for (const k in pressed) pressed[k] = false;
  for (const k in held) if (held[k]) holdT[k] = (holdT[k] || 0) + 1;
}
let last = 0, acc = 0;
function loop(ts) {
  if (!last) last = ts; acc += Math.min(100, ts - last); last = ts;
  let n = 0; while (acc >= 1000 / 60 && n < 4) { frame(); acc -= 1000 / 60; n++; }
  requestAnimationFrame(loop);
}
function fit() {
  const touch = matchMedia('(pointer:coarse)').matches, pad = document.getElementById('pad');
  const portrait = innerHeight > innerWidth;
  document.body.classList.toggle('touch', touch); document.body.classList.toggle('portrait', touch && portrait);
  const availH = touch && portrait ? innerHeight - 200 : innerHeight, availW = touch && !portrait ? innerWidth - 300 : innerWidth;
  let s = Math.min(availW / SW, availH / SH); if (s >= 2) s = Math.floor(s * 2) / 2;
  cv.style.width = Math.floor(SW * s) + 'px'; cv.style.height = Math.floor(SH * s) + 'px';
  void pad;
}
addEventListener('resize', fit); fit();
(function boot() {
  const W0 = buildWorld(); R.world = W0.G; R.docks = W0.docks;
  if (EMBED) document.getElementById('back').style.display = 'none';
  tell({ t: 'rpgHello' });
  requestAnimationFrame(loop);
})();
