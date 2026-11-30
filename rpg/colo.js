'use strict';
/* Legend of the Four Crystals — the COLOSSEUM (post-game).
   Opens after the credits on an island southeast of Aldenmoor.
   WAGER: bet an item, pick one hero, the hero fights a stronger copy of an existing monster on their own (computer-controlled).
          Win = the item's fixed prize (5% jackpot: a random set piece) + 5x the foe's EXP. Lose = the item is gone.
   SHOP: every existing item, the 7 end-game items at 50,000 gil.
   RECRUIT: new heroes (pick class + name, start Lv 1), roster of 12; benched heroes hang out here and get no EXP.
            Each recruit reopens the Trial of the Dragon King (the rotted drakes rise again in the Spire of Proof).
   Level-ups here pay the village like any other level-up.
   Data (items, sets, prize table, foes) lives in data.js under COLOSSEUM. */
const ROSTER_MAX = 12;
function roster() { return G.party.concat(G.bench || []); }

/* ---------------- arena scene ---------------- */
function coloSceneDraw() {
  for (let y = 0; y < 15; y++) for (let x = 0; x < 16; x++) g.drawImage(tileArt(y < 3 ? 'wall|keep' : 'desert'), x * 16, y * 16);
  for (let x = 0; x < 16; x++) { px(g, '#000', x * 16, 46, 16, 3); px(g, x % 2 ? '#c83020' : '#f8d838', x * 16 + 2, 36, 12, 8); }
  drawNPC('merchant', 0, (R.anim >> 4) & 1, 120, 60);
  // the bench hangs out around the arena; the party stands in front
  (G.bench || []).forEach((c, i) => {
    const x = 16 + (i % 4) * 26 + (i >= 4 ? 136 : 0), y = 96 + Math.floor((i % 4) / 2) * 0 + (i % 2) * 22, dir = (R.anim >> 6) % 3 === i % 3 ? 3 : 0;
    drawHeroWalk(c.cls, c.promo, dir, (R.anim >> 4) & 1, x, y);
  });
  G.party.forEach((c, i) => drawHeroWalk(c.cls, c.promo, 1, 0, 88 + i * 20, 140));
  win(4, 4, 80, 20); txt(g, 'COLOSSEUM', 14, 10, '#f8d838');
  win(176, 4, 76, 24); txt(g, 'GIL', 184, 12, '#f8d838'); const s = String(G.gil); txt(g, s, 244 - s.length * 6, 12);
}
function coloEnter(done) {
  playMusic('town');
  const first = !G.flags.coloVisited; G.flags.coloVisited = 1;
  const go = () => coloMenu(done);
  if (first) sayAll(['ARENA MASTER: Champions! Welcome to the Colosseum!', 'ARENA MASTER: Wager an item and pick one fighter. Win, and you take home the prize. Lose, and the house keeps your wager.', 'ARENA MASTER: Your fighter battles alone, by instinct. No orders from the stands! And fighters looking for a team hang out here too.'], go);
  else go();
}
function coloMenu(done) {
  const full = roster().length >= ROSTER_MAX;
  menu({ x: 4, y: 168, w: 120, h: 68, title: null, items: [{ t: 'WAGER' }, { t: 'SHOP' }, { t: 'RECRUIT', dis: full }, { t: 'SAVE' }, { t: 'LEAVE' }],
    onCancel: () => done(),
    onSel: (i, m) => {
      if (i === 0) wagerMenu(m);
      if (i === 1) coloShop(m);
      if (i === 2) recruitMenu(m);
      if (i === 3) { save(); }
      if (i === 4) { pop(m); done(); }
    } });
}

/* ---------------- shop ---------------- */
function coloShop() {
  menu({ x: 128, y: 168, w: 100, h: 46, items: [{ t: 'WEAPONS' }, { t: 'ARMOR' }, { t: 'ITEMS' }], onSel: (i, m) => { pop(m); openShopSpec('colosseum', ['w', 'a', 'i'][i]); } });
}

/* ---------------- wagers ---------------- */
function wagerMenu() {
  const build = () => Object.keys(G.inv).filter(k => G.inv[k] > 0 && COLO_PRIZE[k]).sort((a, b) => coloValue(a) - coloValue(b)).map(k => ({ t: ITEMS[k].n, r: G.inv[k], id: k }));
  const items = build();
  if (!items.length) { say('ARENA MASTER: You have nothing to wager! Unequipped items only.'); return; }
  const m = menu({ x: 4, y: 4, w: 248, h: 116, cols: 2, title: 'WAGER WHICH ITEM?', items,
    extra: mm => { const it = mm.items[mm.sel]; if (!it) return; const pz = COLO_PRIZE[it.id], foe = coloMonster(it.id), d = itemDesc(pz);
      descBox([`PRIZE: ${ITEMS[pz].n}`, `FOE: ${foe.name}  LV ${foe.lv}`, d[1] || '', d[2] || '']); },
    onSel: (i) => {
      const id = m.items[i].id;
      pickFighter(c => {
        const pz = COLO_PRIZE[id], foe = coloMonster(id);
        confirm(`Wager the ${ITEMS[id].n} for the ${ITEMS[pz].n}? ${c.name} (LV ${c.lv}) fights ${foe.name} (LV ${foe.lv}).`, () => {
          G.inv[id]--; if (G.inv[id] <= 0) delete G.inv[id];
          let prize = pz, jack = false;
          if (rnd() < COLO_JACKPOT) { prize = pick(COLO_SET_PIECES); jack = true; }
          UI.length = 0;
          const fight = () => startMatch(c, id, prize);
          if (jack) { sfx('level'); sayAll([`ARENA MASTER: JACKPOT! The prize is now the ${ITEMS[prize].n}!`], fight); } else fight();
        });
      });
    } });
}
function pickFighter(cb) {
  const list = roster();
  menu({ x: 60, y: 30, w: 190, h: 23 + list.length * 10, title: 'WHO FIGHTS?', items: list.map(c => ({ t: `${c.name} ${clsName(c).slice(0, 10)}`, r: 'LV' + c.lv })),
    onSel: (j, mm) => { pop(mm); cb(list[j]); } });
}
function startMatch(hero, wagerId, prize) {
  const party = G.party;
  G.party = [hero]; hero.hp = hero.mhp; hero.st = {};
  const foe = coloMonster(wagerId);
  startBattle([[foe.id, 1]], { colo: { party, hero, wager: wagerId, prize }, music: 'boss' });
  const e = BT.enemies[0], s = 16 * foe.scale;
  Object.assign(e, { m: foe, name: foe.name, hp: foe.hp, mhp: foe.hp, x: 72 - s / 2, y: 70 - s / 2 });
  BT.bd = 'RPG_B_desert';
}
// the fighter acts alone: heal when low, otherwise sometimes cast its best damage spell, otherwise attack
function coloAI(c) {
  const t = bAliveE()[0];
  if (berserk(c) || !t) return { k: 'fight', t };
  const can = sp => c.ch[SPELLS[sp].lv] > 0 && !c.st.silence;
  if (c.hp < c.mhp * .45) {
    const h = c.spells.filter(sp => SPELLS[sp].eff === 'heal' && can(sp)).sort((a, b) => SPELLS[b].pow - SPELLS[a].pow)[0];
    if (h) return { k: 'magic', sp: h, t: SPELLS[h].tgt === 'aA' ? 'allA' : c };
  }
  const d = c.spells.filter(sp => SPELLS[sp].eff === 'dmg' && can(sp) && t.m.res !== SPELLS[sp].el).sort((a, b) => SPELLS[b].pow * elemMult(SPELLS[b].el, t) - SPELLS[a].pow * elemMult(SPELLS[a].el, t))[0];
  if (d && rnd() < (c.int > c.str ? .95 : .3)) return { k: 'magic', sp: d, t: SPELLS[d].tgt === 'eA' ? 'allE' : t };
  return { k: 'fight', t };
}
function coloEnd(won) {
  BT.phase = 'end'; BT.t = 0; BT.msg = [];
  const o = BT.opt.colo, c = o.hero, foe = BT.enemies[0].m, lines = [];
  if (won) {
    const xp = foe.xp * 5;
    lines.push(`${c.name} wins! ${xp} EXP`, `Received the ${ITEMS[o.prize].n}!`);
    G.inv[o.prize] = (G.inv[o.prize] || 0) + 1;
    c.xp += xp;
    while (c.lv < MAX_LV && c.xp >= xpFor(c.lv + 1)) { const r = gainLevel(c); reward(`lv:${c.uid}:${c.lv}`, 'level', `${c.name} reached level ${c.lv}`); lines.push(`${c.name} reached level ${c.lv}! HP +${r.hp}${r.up.length ? ', ' + r.up.map(s => s.toUpperCase()).join(' ') + ' up' : ''}`); }
    stopMusic(); playMusic('victory', true);
    if (lines.some(l => /reached level/.test(l))) sfx('level');
  } else {
    lines.push(`${c.name} is defeated...`, `ARENA MASTER: The house keeps the ${ITEMS[o.wager].n}. Better luck next time!`);
    stopMusic(); sfx('die');
  }
  BT.endCb = () => {};
  sayAll(lines, () => {
    G.party = o.party; c.hp = c.mhp; c.st = {}; c.buf = {};
    BT = null; UI.length = 0; MODE = 'scene'; playMusic('town');
    coloMenu(() => { MODE = 'map'; SCENE = null; stepWorldOff(); playMusic('world'); });
  });
}

/* ---------------- recruits ---------------- */
function recruitMenu() {
  if (roster().length >= ROSTER_MAX) { say(`ARENA MASTER: Your roster is full (${ROSTER_MAX}).`); return; }
  const m = menu({ x: 4, y: 4, w: 248, h: 86, title: 'RECRUIT WHICH CLASS?', items: CLASS_IDS.map(id => ({ t: CLASSES[id].n, id })),
    extra: mm => { const id = mm.items[mm.sel].id; descBox([CLASSES[id].n, ...wrap(CLASSES[id].d, 39)]); },
    onSel: (i) => {
      const cls = m.items[i].id, used = new Set(roster().map(c => c.name));
      let name = pick(NAMES.filter(n => !used.has(n))) || pick(NAMES);
      const ask = () => menu({ x: 48, y: 100, w: 176, h: 56, title: `${name} the ${CLASSES[cls].n}?`, items: [{ t: 'RECRUIT' }, { t: 'OTHER NAME' }, { t: 'CANCEL' }],
        onSel: (j, am) => {
          pop(am);
          if (j === 1) { const pool = NAMES.filter(n => !used.has(n) && n !== name); if (pool.length) name = pick(pool); ask(); return; }
          if (j === 2) return;
          const c = mkChar(name, cls); c.uid = G.nextUid++; c.recruit = 1;
          G.bench.push(c); delete G.beaten.drake;   // the Trial of the Dragon King reopens
          pop(m); sfx('level');
          sayAll([`${name} the ${CLASSES[cls].n} joins the roster!`, `Swap heroes in and out any time from the menu (ROSTER). Benched heroes get no EXP.`,
            'ARENA MASTER: Word is the rotted drakes have risen in the Spire of Proof again. Aurelion can raise your new blood once they bring him a sigil.']);
        } });
      ask();
    } });
}
// main menu ROSTER: swap a party member with a benched hero
function rosterSwap(panel) {
  choosePartner(panel, a => {
    const ia = G.party.indexOf(a);
    menu({ x: 4, y: 120, w: 248, h: 23 + Math.min(8, G.bench.length) * 10, title: `SWAP ${a.name} WITH`, items: G.bench.map(c => ({ t: `${c.name} ${clsName(c)}`, r: 'LV' + c.lv })),
      onSel: (j, mm) => { const b = G.bench[j]; G.party[ia] = b; G.bench[j] = a; pop(mm); sfx('ok'); } });
  });
}
