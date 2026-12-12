// Foes of the flooded clocktower, relics, potions and story events.
// Enemy intents are data: {kind:'atk'|'def'|'buf'|'debuf'|'summon', ...}.

export const FOES = {
  moth: {
    name: 'Gloam Moth', hp: [24, 30], shape: 'moth', hue: '#8a7bd8',
    moves: [
      { kind: 'atk', dmg: 7, label: 'Wing Buffet' },
      { kind: 'debuf', dim: 1, label: 'Dust Veil' },
      { kind: 'atk', dmg: 5, hits: 2, label: 'Flutter Bites' },
    ],
  },
  hound: {
    name: 'Rust Hound', hp: [34, 42], shape: 'hound', hue: '#d97b4f',
    moves: [
      { kind: 'atk', dmg: 9, label: 'Iron Jaws' },
      { kind: 'buf', might: 2, label: 'Growl' },
      { kind: 'atk', dmg: 12, label: 'Lunge' },
    ],
  },
  wraith: {
    name: 'Tide Wraith', hp: [30, 38], shape: 'wraith', hue: '#4fd8c8',
    moves: [
      { kind: 'atk', dmg: 8, label: 'Cold Grasp' },
      { kind: 'def', block: 10, label: 'Mist Veil' },
      { kind: 'debuf', exposed: 1, label: 'Drowning Gaze' },
      { kind: 'atk', dmg: 6, hits: 2, label: 'Twin Currents' },
    ],
  },
  acolyte: {
    name: 'Candle Acolyte', hp: [36, 44], shape: 'acolyte', hue: '#f2b84b',
    moves: [
      { kind: 'atk', dmg: 8, label: 'Wax Spear' },
      { kind: 'buf', might: 1, block: 6, label: 'Chant' },
      { kind: 'atk', dmg: 11, label: 'Snuff Out' },
    ],
  },
  gargoyle: {
    name: 'Sluice Gargoyle', hp: [48, 58], shape: 'gargoyle', hue: '#7fa6c9',
    moves: [
      { kind: 'def', block: 12, label: 'Stone Skin' },
      { kind: 'atk', dmg: 13, label: 'Flood Slam' },
      { kind: 'atk', dmg: 7, hits: 2, label: 'Wing Rakes' },
    ],
  },
  // --- elites ---
  bellkeeper: {
    name: 'The Hollow Bellkeeper', hp: [92, 104], shape: 'bellkeeper', hue: '#e8c87a', elite: true,
    moves: [
      { kind: 'atk', dmg: 14, label: 'Tolling Blow' },
      { kind: 'debuf', dim: 2, label: 'Muffled Peal' },
      { kind: 'atk', dmg: 8, hits: 3, label: 'Triple Toll' },
      { kind: 'buf', might: 2, block: 10, label: 'Raise the Rope' },
    ],
  },
  duchess: {
    name: 'Duchess of the Deep Stair', hp: [84, 96], shape: 'duchess', hue: '#c86bd8', elite: true,
    moves: [
      { kind: 'atk', dmg: 12, label: 'Pearl Dagger' },
      { kind: 'summon', foe: 'moth', label: 'Call the Gloam' },
      { kind: 'atk', dmg: 17, label: 'Execution Waltz' },
      { kind: 'def', block: 14, label: 'Silk Shroud' },
    ],
  },
  // --- boss ---
  leviathan: {
    name: 'MOTHER OF FLOODS', hp: [210, 210], shape: 'leviathan', hue: '#39d0c4', boss: true,
    moves: [
      { kind: 'atk', dmg: 15, label: 'Tidal Maw' },
      { kind: 'debuf', exposed: 2, label: 'Undertow' },
      { kind: 'atk', dmg: 9, hits: 3, label: 'Three Waves' },
      { kind: 'def', block: 18, label: 'Coral Carapace' },
    ],
    phaseMoves: [
      { kind: 'atk', dmg: 19, label: 'DROWN THE LIGHT' },
      { kind: 'buf', might: 3, label: 'The Flood Rises' },
      { kind: 'atk', dmg: 11, hits: 3, label: 'Breaking Surf' },
      { kind: 'summon', foe: 'wraith', label: 'Spit the Drowned' },
    ],
  },
};

export const ENCOUNTERS = {
  early: [['moth', 'moth'], ['hound'], ['wraith'], ['moth', 'hound'], ['acolyte']],
  mid: [['wraith', 'moth'], ['gargoyle'], ['hound', 'hound'], ['acolyte', 'moth'], ['wraith', 'acolyte']],
  late: [['gargoyle', 'wraith'], ['hound', 'acolyte', 'moth'], ['gargoyle', 'hound'], ['wraith', 'wraith', 'moth']],
  elite: [['bellkeeper'], ['duchess']],
  boss: [['leviathan']],
};

export const RELICS = [
  { id: 'brassheart', name: 'Brass Heart', glyph: '♥', text: 'At combat start, gain 8 Ward.', price: 150 },
  { id: 'oilskin', name: 'Oilskin Flask', glyph: '◍', text: 'Heal 6 HP after every battle.', price: 140 },
  { id: 'tinderbox', name: 'Tinderbox', glyph: '♨', text: 'Scorched burns for +1 extra damage.', price: 160 },
  { id: 'pocketwatch', name: 'Drowned Pocketwatch', glyph: '◷', text: 'Draw +1 card on the first turn.', price: 170 },
  { id: 'gildedwick', name: 'Gilded Wick', glyph: '✦', text: '+1 Energy on the first turn of combat.', price: 180 },
  { id: 'ironlungs', name: 'Iron Lungs', glyph: '≋', text: '+12 Max HP. Heal 12 now.', price: 150 },
  { id: 'merchantscale', name: "Merchant's Scale", glyph: '⚖', text: 'Shop prices are 25% lower.', price: 130 },
  { id: 'stormglass', name: 'Storm Glass', glyph: '☂', text: 'Gain 25% more gold from battles.', price: 140 },
  { id: 'embercore', name: 'Ember Core', glyph: '✹', text: 'Start each combat with 1 Might.', price: 175 },
  { id: 'anchorchain', name: 'Anchor Chain', glyph: '⚓', text: 'Keep up to 6 Ward between turns.', price: 165 },
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

export const POTIONS = [
  { id: 'emberdraught', name: 'Ember Draught', glyph: '♨', text: 'Deal 14 damage to ALL foes.', price: 52 },
  { id: 'tidewater', name: 'Tidewater Tonic', glyph: '≋', text: 'Heal 14 HP.', price: 48 },
  { id: 'quickoil', name: 'Quickening Oil', glyph: '⚡', text: 'Gain 2 Energy and draw 2.', price: 55 },
  { id: 'glassskin', name: 'Glassskin Salve', glyph: '◇', text: 'Gain 14 Ward.', price: 46 },
];
export const POTION_BY_ID = Object.fromEntries(POTIONS.map((p) => [p.id, p]));

export const EVENTS = [
  {
    id: 'shrine', glyph: '♱', title: 'Shrine of the First Keeper',
    body: 'A stone lantern, still warm. Someone tended this flame for a hundred years, then simply stopped. An offering bowl waits, green with verdigris.',
    choices: [
      { label: 'Leave 30 gold', sub: 'The flame flares. Heal 18 HP.', need: (r) => r.gold >= 30, apply: (r) => { r.gold -= 30; r.hp = Math.min(r.maxHp, r.hp + 18); return 'Warmth floods your coat. +18 HP.'; } },
      { label: 'Take the offering', sub: 'Gain 65 gold. The dark notices you (−6 HP).', apply: (r) => { r.gold += 65; r.hp -= 6; return 'Coins, cold as river stones. +65 gold, −6 HP.'; } },
      { label: 'Walk on', sub: 'Some flames are not yours to touch.', apply: () => 'You climb on, lantern high.' },
    ],
  },
  {
    id: 'ferryman', glyph: '⚓', title: 'The Ferryman of Stair Nine',
    body: '"One coin for the dry steps, keeper. Or…" He grins with too many teeth. "…one memory. I keep the good ones."',
    choices: [
      { label: 'Pay 40 gold', sub: 'Dry steps. Heal 12 HP and gain a potion.', need: (r) => r.gold >= 40, apply: (r, api) => { r.gold -= 40; r.hp = Math.min(r.maxHp, r.hp + 12); api.gainPotion(); return 'The steps are, impossibly, dry. +12 HP.'; } },
      { label: 'Trade a memory', sub: 'Remove a random card from your deck, gain 55 gold.', apply: (r, api) => { api.removeRandomCard(); r.gold += 55; return 'You cannot recall your mother\'s laugh. +55 gold.'; } },
      { label: 'Wade through', sub: 'Lose 7 HP to the black water.', apply: (r) => { r.hp -= 7; return 'Something brushes your ankle. −7 HP.'; } },
    ],
  },
  {
    id: 'workshop', glyph: '⚙', title: 'The Clockwright\'s Bench',
    body: 'Tools laid out mid-repair, a century ago. A half-built brass songbird watches you with one ruby eye. Your lantern could finish the job — or strip it for parts.',
    choices: [
      { label: 'Finish the songbird', sub: 'Gain a random relic. Lose 8 HP to the fiddly gears.', apply: (r, api) => { r.hp -= 8; const relic = api.gainRelic(); return relic ? `It sings, once, perfectly. Gained ${relic.name}. −8 HP.` : 'It sings, once, perfectly. −8 HP.'; } },
      { label: 'Strip it for parts', sub: 'Gain 70 gold.', apply: (r) => { r.gold += 70; return 'Ruby eye, brass heart, good springs. +70 gold.'; } },
      { label: 'Leave it be', sub: 'Rest a moment. Heal 8 HP.', apply: (r) => { r.hp = Math.min(r.maxHp, r.hp + 8); return 'You doze to ticking that is not there. +8 HP.'; } },
    ],
  },
  {
    id: 'mirror', glyph: '◇', title: 'The Flooded Mirror',
    body: 'Your reflection is older, and holding a brighter lantern. It mouths three words: "Trade. Trade. Trade."',
    choices: [
      { label: 'Trade strength', sub: '+6 Max HP, lose 10 HP now.', apply: (r) => { r.maxHp += 6; r.hp -= 10; return 'Your coat fits differently. +6 Max HP, −10 HP.'; } },
      { label: 'Trade luck', sub: 'Gain a rare card.', apply: (r, api) => { const c = api.gainRareCard(); return `The reflection hands you ${c}.`; } },
      { label: 'Smash the mirror', sub: 'Gain 45 gold in silver shards. −5 HP.', apply: (r) => { r.gold += 45; r.hp -= 5; return 'Seven years, probably. +45 gold, −5 HP.'; } },
    ],
  },
];
