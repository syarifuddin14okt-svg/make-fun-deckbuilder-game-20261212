// The card pool of Emberwick: lantern-fire attacks, brass-and-glass skills and
// slow-burning powers. Every card is plain data; game.js resolves the effects.
// Statuses: Scorched (burns each turn), Exposed (+50% damage taken),
// Dimmed (-25% damage dealt), Might (+damage), Ward (block).

const C = (id, name, cost, type, rarity, glyph, fx, up = {}) =>
  ({ id, name, cost, type, rarity, glyph, fx, up });

export const CARDS = [
  // --- starter deck ---
  C('jab', 'Lantern Jab', 1, 'attack', 'starter', '✦', { dmg: 6 }, { dmg: 9 }),
  C('guard', 'Brass Guard', 1, 'skill', 'starter', '⛨', { block: 5 }, { block: 8 }),
  C('flare', 'Kindling Flare', 1, 'attack', 'starter', '♨', { dmg: 7, scorch: 2 }, { dmg: 9, scorch: 3 }),
  C('breath', 'Deep Breath', 0, 'skill', 'starter', '≋', { draw: 2, exhaust: true }, { draw: 3 }),

  // --- common ---
  C('sweep', 'Ember Sweep', 1, 'attack', 'common', '☄', { dmg: 5, all: true }, { dmg: 8 }),
  C('twinwick', 'Twin Wicks', 1, 'attack', 'common', '⚔', { dmg: 4, hits: 2 }, { dmg: 6 }),
  C('shutter', 'Iron Shutter', 1, 'skill', 'common', '▣', { block: 8 }, { block: 11 }),
  C('oil', 'Spilled Oil', 0, 'skill', 'common', '◍', { scorch: 3, all: true, exhaust: true }, { scorch: 5 }),
  C('glare', 'Blinding Glare', 1, 'skill', 'common', '☀', { dim: 2, block: 4 }, { dim: 3, block: 6 }),
  C('crack', 'Crack the Glass', 1, 'attack', 'common', '✧', { dmg: 5, exposed: 2 }, { dmg: 7, exposed: 3 }),
  C('wicktrim', 'Trim the Wick', 0, 'skill', 'common', '✂', { energy: 1, draw: 1, exhaust: true }, { draw: 2 }),
  C('backdraft', 'Backdraft', 2, 'attack', 'common', '♜', { dmg: 13 }, { dmg: 18 }),
  C('sandbag', 'Flood Sandbags', 2, 'skill', 'common', '⬢', { block: 13 }, { block: 17 }),
  C('sparkshower', 'Spark Shower', 1, 'attack', 'common', '✺', { dmg: 3, hits: 3, random: true }, { dmg: 4 }),

  // --- uncommon ---
  C('bellstrike', 'Bell Strike', 2, 'attack', 'uncommon', '♪', { dmg: 10, exposed: 1, all: true }, { dmg: 14, exposed: 2 }),
  C('slowburn', 'Slow Burn', 1, 'power', 'uncommon', '♨', { power: 'slowburn', amount: 2 }, { amount: 3 }),
  C('stoke', 'Stoke the Flame', 1, 'power', 'uncommon', '▲', { might: 2 }, { might: 3 }),
  C('glassward', 'Glass Ward', 1, 'skill', 'uncommon', '◇', { block: 6, draw: 1 }, { block: 9, draw: 1 }),
  C('doused', 'Doused in Rain', 1, 'skill', 'uncommon', '☂', { dim: 2, all: true }, { dim: 3 }),
  C('pyre', 'Funeral Pyre', 2, 'attack', 'uncommon', '♱', { dmg: 8, scorch: 5 }, { dmg: 11, scorch: 7 }),
  C('secondwind', 'Second Wind', 1, 'skill', 'uncommon', '↻', { draw: 3 }, { draw: 4 }),
  C('counterweight', 'Counterweight', 2, 'skill', 'uncommon', '⚖', { block: 10, energy: 1 }, { block: 14 }),
  C('chainlight', 'Chain of Lanterns', 2, 'attack', 'uncommon', '☼', { dmg: 7, hits: 2, all: true }, { dmg: 9 }),
  C('mend', 'Mend the Coat', 1, 'skill', 'uncommon', '✚', { heal: 6, exhaust: true }, { heal: 10 }),

  // --- rare ---
  C('dawnbell', 'Voice of the Dawn Bell', 3, 'attack', 'rare', '♛', { dmg: 24, all: true, exposed: 2 }, { dmg: 32 }),
  C('everflame', 'The Everflame', 2, 'power', 'rare', '✹', { power: 'everflame', amount: 1 }, { cost: 1 }),
  C('phoenix', 'Phoenix Down', 2, 'skill', 'rare', '❦', { block: 12, heal: 8, draw: 2 }, { block: 16, heal: 12 }),
  C('inferno', 'Tower Inferno', 3, 'attack', 'rare', '♨', { dmg: 16, scorch: 8, all: true }, { dmg: 22, scorch: 10 }),
  C('clockstop', 'Stop the Clock', 2, 'skill', 'rare', '◷', { energy: 2, draw: 2, exhaust: true }, { draw: 3 }),
  C('heartflame', 'Heartflame', 1, 'power', 'rare', '♥', { power: 'heartflame', amount: 4 }, { amount: 6 }),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export function starterDeck() {
  return ['jab', 'jab', 'jab', 'jab', 'guard', 'guard', 'guard', 'guard', 'flare', 'breath']
    .map((id) => makeCard(id));
}

let uidCounter = 1;
export function makeCard(id, upgraded = false) {
  return { uid: uidCounter++, id, upgraded };
}

// Resolve a card instance into its effective numbers (base + upgrade deltas).
export function cardStats(inst) {
  const def = CARD_BY_ID[inst.id];
  const fx = { ...def.fx };
  let cost = def.cost;
  if (inst.upgraded) {
    for (const [k, v] of Object.entries(def.up)) {
      if (k === 'cost') cost = v;
      else fx[k] = v;
    }
  }
  return { def, cost, fx, name: def.name + (inst.upgraded ? '+' : '') };
}

export function cardText(inst) {
  const { fx } = cardStats(inst);
  const parts = [];
  if (fx.dmg) {
    const hits = fx.hits || 1;
    parts.push(`Deal <b>${fx.dmg}</b>${hits > 1 ? ` × ${hits}` : ''} damage${fx.all ? ' to ALL foes' : ''}${fx.random ? ' to random foes' : ''}.`);
  }
  if (fx.block) parts.push(`Gain <b>${fx.block}</b> Ward.`);
  if (fx.scorch) parts.push(`Apply <b>${fx.scorch} Scorched</b>${fx.all && !fx.dmg ? ' to ALL foes' : ''}.`);
  if (fx.exposed) parts.push(`Apply <b>${fx.exposed} Exposed</b>${fx.all ? ' to ALL foes' : ''}.`);
  if (fx.dim) parts.push(`Apply <b>${fx.dim} Dimmed</b>${fx.all ? ' to ALL foes' : ''}.`);
  if (fx.might) parts.push(`Gain <b>${fx.might} Might</b>.`);
  if (fx.draw) parts.push(`Draw <b>${fx.draw}</b> card${fx.draw > 1 ? 's' : ''}.`);
  if (fx.energy) parts.push(`Gain <b>${fx.energy}</b> Energy.`);
  if (fx.heal) parts.push(`Heal <b>${fx.heal}</b> HP.`);
  if (fx.power === 'slowburn') parts.push(`At turn start, ALL foes gain <b>${fx.amount} Scorched</b>.`);
  if (fx.power === 'everflame') parts.push(`Gain <b>+1 Energy</b> every turn.`);
  if (fx.power === 'heartflame') parts.push(`Gain <b>${fx.amount} Ward</b> at each turn start.`);
  if (fx.exhaust) parts.push('<i>Exhaust.</i>');
  return parts.join(' ');
}

export function rewardPool() {
  return CARDS.filter((c) => c.rarity !== 'starter');
}

export function rollRewardCards(rng, count = 3) {
  const pool = rewardPool();
  const chosen = [];
  const seen = new Set();
  let guard = 0;
  while (chosen.length < count && guard++ < 200) {
    const roll = rng.next();
    const rarity = roll < 0.08 ? 'rare' : roll < 0.42 ? 'uncommon' : 'common';
    const options = pool.filter((c) => c.rarity === rarity && !seen.has(c.id));
    if (!options.length) continue;
    const card = rng.pick(options);
    seen.add(card.id);
    chosen.push(makeCard(card.id));
  }
  return chosen;
}

export const CARD_PRICE = { common: 48, uncommon: 78, rare: 145, starter: 40 };
