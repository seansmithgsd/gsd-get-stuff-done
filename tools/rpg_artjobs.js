// node tools/rpg_artjobs.js <outdir> — writes the garage-box art job files for Legend of the Four Crystals (Nov 29 2026)
//   jobs_rpg_monsters.json  (make_objects_bulk.py, rpgsprite)  idle / attack / cast / hit per monster
//   jobs_rpg_heroes.json    (make_objects_bulk.py, rpgsprite)  6 classes x base/promoted: idle attack cast hit ko + map walk frames
//   jobs_rpg_props.json     (make_objects_bulk.py)             townspeople, vehicles, world landmarks, dungeon/town props
//   rpg_tiles.json          (murals.py, rpgtile)               seamless map tiles (Claude wraps the edges after)
//   rpg_backdrops.json      (murals.py, backdrop)              battle backgrounds, one per terrain type
// Same seed for every frame of one character so the frames stay close to each other.
const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = { console, Math }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'rpg', 'data.js'), 'utf8') + ';this.D={MONSTERS,CLASSES};', ctx);
const { MONSTERS, CLASSES } = ctx.D;
const out = process.argv[2] || '.';
let seed = 91000; const nextSeed = () => (seed += 37);

// monster look (original designs; FF2/FF3-era cues: painterly 16-bit detail, bold silhouettes)
const LOOK = {
  gob: 'a small green-skinned goblin with pointed ears, crude leather scraps and a wooden club',
  slm: 'a round translucent green slime blob monster with two beady eyes',
  pup: 'a scrappy brown wild dog pup with bared fangs',
  bat: 'a purple cave bat with wide leathery wings and glowing eyes',
  ggob: 'a grey-skinned goblin brute with a rusty iron helmet and a jagged knife',
  skel: 'a skeleton warrior in rotting rags holding a chipped sword',
  brig: 'a human brigand bandit with a red bandana, black vest and a cutlass',
  twolf: 'an olive-green wolf with thorny bramble spines along its back',
  hornet: 'a giant yellow and black hornet with a long stinger',
  viper: 'a coiled green viper snake with red eyes, ready to strike',
  crab: 'a giant orange reef crab with huge pincers',
  serp: 'a blue sea serpent rising out of water with a frilled head',
  brine: 'a teal fish-man warrior with webbed hands, gills and a coral spear',
  fin: 'a grey razor-finned sea serpent with saw-like fins',
  sap: 'a small walking thorn bush plant monster with a pink flower head',
  ogre: 'a hulking tan ogre with a wooden club and a loincloth',
  dusk: 'a shadowy violet hound wreathed in dusk mist',
  toad: 'a fat warty swamp toad monster with a dripping mouth',
  ghoul: 'a pale green ghoul undead with long claws and hollow eyes',
  lurk: 'a purple poisonous swamp slime lurking with bubbles',
  gghoul: 'a lilac grave ghoul in a tattered burial shroud',
  crawl: 'a pale giant centipede crawler with many legs and mandibles',
  wraith: 'a ghostly green marsh wraith with trailing wisps and a hood',
  bog: 'a towering swamp horror made of mud, reeds and roots, wearing a crown of reeds, glowing yellow-green eyes',
  archer: 'a hooded dark elf archer in midnight blue cloak with a longbow',
  garg: 'a grey stone gargoyle with bat wings and horns',
  vaelis: 'a regal dark elf sorcerer-king in violet robes and a thin gold circlet, crackling with magic',
  rlizard: 'a grey-brown rock lizard with a craggy stone hide',
  hogre: 'a reddish-brown hill ogre with a spiked club and fur pelts',
  rgolem: 'a lumbering golem made of rubble and boulders',
  petr: 'a green serpent-woman gorgon-like creature with a petrifying golden gaze (no nudity, armored scales)',
  mummy: 'a bandaged mummy shambling with outstretched arms',
  wyvern: 'a green two-legged wyvern dragon with leathery wings',
  eelem: 'an earth elemental made of brown rock and soil with glowing amber cracks',
  worm: 'a giant pink-brown cave worm with a ring of teeth',
  basil: 'an olive green basilisk lizard with a crest and red eyes',
  shade: 'a dark grey shade spirit with long ghostly arms',
  ogrem: 'a purple-skinned ogre mage in robes holding a staff topped with a skull',
  baron: 'an elegant vampire lord in a black and crimson high-collared cape, pale skin, red eyes',
  morthis: 'a lich sorcerer, a crowned skeleton in rotting green and gold robes holding a gnarled staff, Fiend of Earth, dark earthy aura',
  saber: 'a yellow sabertooth great cat with long fangs',
  troll: 'a green regenerating troll with long arms and tusks',
  mant: 'a manticore with a lion body, bat wings and a scorpion tail',
  snap: 'a teal giant snapping river crab',
  naga: 'a blue river naga serpent-woman warrior with a trident (armored, no nudity)',
  flizard: 'a red fire salamander lizard with flames along its back',
  hhound: 'a red hellhound with burning mane and smoking jaws',
  mgolem: 'a golem of cooling black rock with glowing orange magma seams',
  felem: 'a fire elemental, a living pillar of orange flame with a fierce face',
  rwyrm: 'a huge red dragon wyrm with curling horns breathing smoke',
  pyrrha: 'a six-armed serpent-bodied fire demoness wielding six blades, wreathed in flame, Fiend of Fire (armored, no nudity)',
  fwolf: 'a white and ice-blue frost wolf with frozen breath',
  igolem: 'a golem carved of pale blue ice crystals',
  fwraith: 'a pale icy wraith with a frost-covered cloak',
  geye: 'a giant floating eyeball encased in ice with frozen tendrils',
  sworm: 'a huge tan desert sandworm bursting out of the sand',
  scorp: 'a giant copper-red desert scorpion',
  sknight: 'a silver armored spectral knight with a tower shield',
  drake: 'a rotting undead dragon with exposed bones and tattered wings',
  rzomb: 'a grey-green zombie drake, decayed and skeletal',
  fogre: 'a white-furred frost ogre with an ice club',
  griff: 'a golden griffon with eagle head and lion body',
  bear: 'a huge dark brown dire bear rearing up',
  deep: 'a deep sea fish-man in blue scaled armor with a golden trident',
  welem: 'a water elemental, a swirling humanoid wave with glowing eyes',
  eel: 'a giant grey-green electric eel',
  aeye: 'a dark blue floating abyssal eye with tentacles',
  krovath: 'a colossal blue kraken-crab sea monster with giant tentacles and armored claws, Fiend of Water',
  sentry: 'an ancient clockwork guardian robot of brass and steel with a single glowing eye',
  meye: 'a purple floating brain-eye creature with psychic sparks',
  chim: 'a chimera with lion, goat and dragon heads',
  acol: 'a hooded undead lich acolyte with glowing green hands',
  bwyrm: 'a huge blue lightning dragon crackling with electricity',
  ssent: 'a white and silver sky sentinel automaton with cyan lights',
  selem: 'a storm elemental of swirling clouds and lightning',
  veye: 'a black-violet void eye with gold iris floating in darkness',
  warden: 'a massive dark iron war machine walker with red glowing eye and cannons',
  zephyrax: 'a multi-headed sky dragon of pale cyan scales with feathered wings, Fiend of Air, surrounded by wind',
  dknight: 'a demon knight in black spiked armor with a red glowing visor',
  nmare: 'a black nightmare horse-wolf with red eyes and smoke',
  vwraith: 'a violet void wraith with a hollow hood and red eyes',
  corvane: 'a fallen knight in dark grey plate armor with a red tattered cape and a greatsword',
  brisk: 'a swaggering pirate captain with a black tricorn hat, red coat and a cutlass',
  nullith: 'an otherworldly dark god, a tall robed figure of pure shadow and starlight with a pale mask and crimson eyes, final boss',
};
const MPOSE = {
  idle: 'facing right in a menacing battle-ready idle pose',
  attack: 'facing right, lunging forward mid-attack with claws, fangs or weapon striking',
  cast: 'facing right, casting a spell with glowing magical energy swirling around it',
  hit: 'facing right, recoiling backward from a hit, flinching in pain',
};
const monsters = [];
for (const id in MONSTERS) {
  const m = MONSTERS[id], s = nextSeed(), look = LOOK[id] || m.name;
  for (const f of ['idle', 'attack', 'cast', 'hit'])
    monsters.push({ id: `RPG_M_${id}_${f}`, mode: 'icon', style: 'rpgsprite', seed: s, title: `${m.name} ${f}`,
      prompt: `${look}, ${MPOSE[f]}${m.boss ? ', large imposing boss monster' : ''}` });
}

// heroes: classic JRPG chibi proportions (big head, small body)
const HLOOK = {
  WAR: ['a young warrior in red tunic and steel plate pauldrons with a grey steel helmet and a broadsword', 'a noble paladin in shining white and blue full plate armor with a winged helm and a radiant longsword'],
  MNK: ['a martial artist brawler in a cream gi with a red belt, black hair, bare fists', 'a grandmaster martial artist in a white gi with a blue sash and headband, fists glowing with ki'],
  ROG: ['a nimble rogue in a green hood and leather tunic with a dagger', 'a shadow ninja-like assassin in dark grey garb with a red scarf and a curved blade'],
  SPB: ['a spellblade in a crimson coat and a wide-brimmed red hat with a white feather and a rapier', 'a battlemage in a flowing orange-red coat and plumed hat, rapier in one hand and fire magic in the other'],
  CLR: ['a cleric in a white hooded robe with red trim holding a mallet', 'a hierarch priest in gold-trimmed white robes with a golden hood and a holy staff'],
  SOR: ['a sorcerer in a tall pointed blue wizard hat and blue robes with a shadowed face and glowing eyes', 'an archsorcerer in a tall purple wizard hat and purple robes covered in stars, holding a crystal staff'],
};
const HPOSE = {
  idle: 'side view facing left, standing in a battle-ready idle pose',
  attack: 'side view facing left, swinging their weapon in a forward attack',
  cast: 'side view facing left, arms raised casting a spell with glowing magic',
  hit: 'side view facing left, recoiling backward from a hit',
  ko: 'lying collapsed on the ground knocked out, side view',
  walk_down: 'front view facing the viewer, mid-step walking pose',
  walk_down2: 'front view facing the viewer, the other foot forward mid-step',
  walk_up: 'back view walking away from the viewer, mid-step',
  walk_up2: 'back view walking away from the viewer, the other foot forward',
  walk_side: 'side view walking to the left, mid-step',
  walk_side2: 'side view walking to the left, legs together',
};
const heroes = [];
for (const c of Object.keys(HLOOK)) [0, 1].forEach(p => {
  const s = nextSeed(), name = p ? CLASSES[c].p : CLASSES[c].n;
  for (const f in HPOSE)
    heroes.push({ id: `RPG_H_${c}${p ? 'P' : ''}_${f}`, mode: 'icon', style: 'rpgsprite', seed: s, title: `${name} ${f}`,
      prompt: `${HLOOK[c][p]}, cute classic JRPG chibi proportions with a large head and small body, ${HPOSE[f]}` });
});

// townspeople, vehicles, world landmarks, dungeon and town props
const NPC = { king: 'an old king in purple royal robes with a gold crown and white beard', princess: 'a young princess with long golden hair in a pink gown and tiara',
  guard: 'a castle guard in blue tabard and steel helmet holding a spear', elf: 'an elf with pale blond hair, pointed ears and green clothes',
  dwarf: 'a stout dwarf with a big red beard, leather apron and a hammer', sage: 'an old sage with a long white beard, purple robes and a pointed hat',
  villager: 'a friendly villager man in a tan tunic and brown trousers', woman: 'a village woman in a blue dress with red hair in a bun',
  pirate: 'a scruffy pirate deckhand with a black bandana and striped shirt', witch: 'an old blind witch in a dark purple pointed hat and shawl',
  robot: 'a small friendly brass clockwork robot', merchant: 'a desert merchant in a white turban and gold vest', scholar: 'a bookish scholar in brown robes with spectacles' };
const NPOSE = { down: 'front view facing the viewer, standing', down2: 'front view facing the viewer, mid-step walking', up: 'back view facing away', side: 'side view facing left' };
const props = [];
for (const k in NPC) { const s = nextSeed(); for (const f in NPOSE) props.push({ id: `RPG_N_${k}_${f}`, mode: 'icon', style: 'rpgsprite', seed: s, title: `${k} ${f}`, prompt: `${NPC[k]}, cute classic JRPG chibi proportions with a large head and small body, ${NPOSE[f]}` }); }
const PROP = {
  V_ship: 'a wooden sailing ship with white sails and a red pennant, side view', V_canoe: 'a small wooden canoe with a paddle, side view',
  V_air: 'a fantasy airship with a grey balloon envelope, propellers and a red wooden gondola, side view',
  L_town: 'a small cluster of three cozy cottages with red roofs, a tiny town icon', L_castle: 'a white stone castle with towers and a red flag',
  L_keep: 'a dark gloomy stone keep with a single spire', L_cave: 'a rocky hill with a dark cave entrance', L_tower: 'a tall slender lavender stone tower',
  L_shrine: 'an ancient ruined temple shrine with white pillars', L_volcano: 'a small smoking volcano with glowing lava at the top',
  L_summon: 'a glowing magic summoning circle carved into desert sand', L_spring: 'a deep blue magical spring pool with a whirlpool',
  L_falls: 'a waterfall pouring down a cliff with a cave behind it', L_caravan: 'a merchant caravan wagon with a striped canopy',
  P_chest: 'a closed wooden treasure chest with gold trim', P_chestopen: 'an open empty wooden treasure chest with gold trim',
  P_up: 'a short stone staircase going up', P_down: 'a dark stone stairwell opening going down', P_seal: 'a round stone seal slab carved with earth runes',
  P_altar: 'an ancient stone altar with four empty crystal sockets', P_warp: 'a glowing blue teleport warp circle',
  P_tree: 'a round leafy green tree', P_door: 'a wooden house door with iron hinges', P_fence: 'a short wooden picket fence section',
  P_fountain: 'a stone town fountain with sparkling water', P_bed: 'a simple wooden bed with white pillow and blue blanket',
  P_locked: 'a heavy iron-banded vault door with a glowing arcane lock', P_counter: 'a wooden shop counter',
  P_forest: 'a cluster of dark green pine and oak trees', P_mountain: 'a rocky brown mountain peak with snow on top',
};
for (const k in PROP) props.push({ id: `RPG_${k}`, mode: 'icon', style: 'rpgprop', seed: nextSeed(), title: k, prompt: PROP[k] });

// seamless tiles (murals.py)
const TILE = {
  ocean: 'deep blue ocean water with gentle waves', ocean2: 'deep blue ocean water with gentle waves, slightly shifted wave pattern', river: 'clear light blue flowing river water',
  grass: 'lush vibrant green grass meadow', desert: 'warm golden desert sand with ripples', swamp: 'murky green swamp mud with moss patches',
  bridge: 'wooden plank bridge deck', dock: 'wooden pier dock planks', canal: 'cracked brown rock rubble',
  tgrass: 'short trimmed town lawn grass', path: 'packed tan dirt road with small pebbles', roof: 'red clay roof shingles', hwall: 'cream plaster house wall with wooden beams',
  twater: 'clear blue pond water', cwall: 'grey castle stone brick wall', cfloor: 'polished beige castle stone floor tiles', carpet: 'royal red carpet with gold trim pattern',
  lava: 'glowing molten lava with dark crust', lava2: 'glowing molten lava with dark crust, shifted pattern',
};
const THEME = { crypt: 'grey crypt stone', marsh: 'mossy green swamp cave stone', keep: 'dark red keep brick', earth: 'brown earthen cave rock', fire: 'scorched red volcanic rock',
  ice: 'pale blue ice cave crystal', tower: 'violet enchanted tower stone', sunken: 'wet blue sunken temple stone with barnacles', sky: 'silver metal sky fortress plating',
  void: 'black-violet void stone with faint stars', cave: 'tan natural cave rock' };
for (const t in THEME) { TILE[`wall_${t}`] = `${THEME[t]} dungeon wall bricks`; TILE[`floor_${t}`] = `${THEME[t]} dungeon floor flagstones`; }
const tiles = Object.entries(TILE).map(([k, p]) => ({ id: `RPG_T_${k}`, style: 'rpgtile', w: 1024, h: 1024, seed: nextSeed(), title: k, prompt: p }));

// battle backdrops, one per terrain type (murals.py)
const BACK = {
  plains: 'rolling green grassland plains under a bright blue sky with white clouds', forest: 'a sunlit dense green forest clearing', sea: 'the deck view of open blue sea with waves and distant horizon',
  desert: 'golden sand dunes under a hot sky', swamp: 'a misty green swamp with twisted trees', river: 'a riverbank with reeds and flowing water', tundra: 'snowy northern tundra with pine trees and mountains',
  crypt: 'a dark stone crypt hall with candles and tombs', cave: 'a natural underground cave with stalactites', fire: 'a volcanic cavern with rivers of lava', ice: 'a glittering ice cavern with blue crystals',
  tower: 'inside an enchanted violet stone tower with arcane lights', sunken: 'a sunken underwater temple with shafts of light and bubbles', sky: 'a floating metal sky fortress above the clouds',
  void: 'a dark cosmic void temple with floating stone and stars', keep: 'a gloomy castle keep throne hall with banners',
};
const backs = Object.entries(BACK).map(([k, p]) => ({ id: `RPG_B_${k}`, style: 'backdrop', w: 1536, h: 768, seed: nextSeed(), title: k, prompt: p }));

const w = (f, batch, jobs, note) => fs.writeFileSync(path.join(out, f), JSON.stringify({ batch, note, jobs }, null, 2));
const note = 'Nov 29 2026 (Sean): Legend RPG HD-2D art. Monster frames idle/attack/cast/hit; heroes + KO + walk; same seed per character.';
w('jobs_rpg_monsters.json', 'rpg_monsters', monsters, note);
w('jobs_rpg_heroes.json', 'rpg_heroes', heroes, note);
w('jobs_rpg_props.json', 'rpg_props', props, note);
w('rpg_tiles.json', 'rpg_tiles', tiles, note);
w('rpg_backdrops.json', 'rpg_backdrops', backs, note);
console.log({ monsters: monsters.length, heroes: heroes.length, props: props.length, tiles: tiles.length, backdrops: backs.length, total: monsters.length + heroes.length + props.length + tiles.length + backs.length,
  missingLooks: Object.keys(MONSTERS).filter(k => !LOOK[k]) });
