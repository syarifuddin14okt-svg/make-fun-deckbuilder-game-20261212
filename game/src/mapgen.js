// Branching map of the clocktower: ten floors of rooms ending in the boss.
// Each node links upward to one or two nodes on the next floor.

export const NODE_META = {
  battle: { glyph: '⚔', label: 'Battle' },
  elite: { glyph: '♛', label: 'Elite — relic reward' },
  rest: { glyph: '☾', label: 'Rest — heal or upgrade' },
  shop: { glyph: '⚖', label: 'Shop' },
  event: { glyph: '?', label: 'Unknown — an event' },
  treasure: { glyph: '◆', label: 'Treasure' },
  boss: { glyph: '♜', label: 'THE MOTHER OF FLOODS' },
};

const ROW_TYPES = [
  ['battle'],
  ['battle', 'event', 'battle'],
  ['battle', 'shop', 'event'],
  ['elite', 'battle', 'rest'],
  ['battle', 'treasure', 'event'],
  ['rest', 'battle', 'elite'],
  ['shop', 'battle', 'event'],
  ['battle', 'elite', 'rest'],
  ['battle', 'event', 'battle'],
  ['rest'],
];

export function generateMap(rng) {
  const rows = [];
  ROW_TYPES.forEach((types, r) => {
    const shuffled = rng.shuffle(types);
    const count = shuffled.length;
    const row = shuffled.map((type, i) => ({
      id: `r${r}n${i}`,
      row: r,
      type,
      x: count === 1 ? 0.5 : 0.18 + (0.64 * i) / (count - 1) + (rng.next() - 0.5) * 0.05,
      next: [],
      done: false,
    }));
    rows.push(row);
  });
  rows.push([{ id: 'boss', row: ROW_TYPES.length, type: 'boss', x: 0.5, next: [], done: false }]);

  for (let r = 0; r < rows.length - 1; r++) {
    const here = rows[r];
    const above = rows[r + 1];
    for (const node of here) {
      const sorted = [...above].sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].id);
    }
    // Guarantee every node above is reachable from somewhere below.
    for (const up of above) {
      if (!here.some((n) => n.next.includes(up.id))) {
        const nearest = [...here].sort((a, b) => Math.abs(a.x - up.x) - Math.abs(b.x - up.x))[0];
        nearest.next.push(up.id);
      }
    }
  }
  return rows;
}

export function nodeById(rows, id) {
  for (const row of rows) for (const node of row) if (node.id === id) return node;
  return null;
}
