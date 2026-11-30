# GSD: Get Stuff Done

Browser game for play.gsdconsultantsllc.com. Static files, no build step — Cloudflare Pages deploys `main` on every push.

## v0.1
- Match-3 puzzle with specials (4 = line clear, L/T = bomb, 5 = color bomb)
- 2 puzzle wins = 1 AI worker (workers only come from puzzles)
- Workers gather food / wood / stone on an isometric map that wraps east–west (the orb)
- Food upkeep: 1 food per worker per minute; no food = half speed
- Money: copper / silver / gold (1 / 3 / 10); every task costs coin + time
- Leftover puzzle moves bank as speedup time
- Tech tree tiers 1–2 (Hut, Hunting Post, Quarry, Lumber Camp, Farm Plot); tiers 3–5 shown as coming soon
- Guest save in localStorage, offline progress up to 3 days

## Legend tab (rpg/)
- Legend of the Four Crystals: 8-bit RPG (world map, random encounters by region, round-based battles, 6 classes + promotion, 4 fiends, ship/canoe/airship)
- Village rewards, each paid once: +1 AI worker per character level-up, boss and quest; each Fiend = +5 AI workers and +10 soldiers
- `node tools/rpg_check.js` validates world progression gating and dungeon reachability
- 3 save slots (slot 1 = the original save key)
- Post-game Colosseum (rpg/colo.js; data in rpg/data.js COLOSSEUM): rises SE of Aldenmoor after the credits. Wager an item, one hero fights alone (computer-controlled) a stronger copy of an existing monster; win = fixed prize (5% jackpot = random set piece) + 5x EXP. 38 new items wearable by all (6 four-piece sets with set bonuses: double attack, double cast, haste, berserk, spell procs). Shop sells every item (end-game ones 50,000). Recruits: roster of 12, swap via ROSTER in the menu, bench gets no EXP, each recruit reopens the Dragon King trial. Every level-up (recruits and colosseum too) pays +1 AI worker. Echo and Saint sets halve damage taken so Sorcerers and Clerics can win top fights

## Next
Magic-link accounts + server save · shared 100-player orb (async, Durable Objects) · teams/leaderboards · harvesting other players (33%) · civs (GSD, ANGM, client slots) · ANGM video / Google H5 ad speedups · Claude player under human-pace rules
