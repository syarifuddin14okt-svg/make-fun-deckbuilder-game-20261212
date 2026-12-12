// Emberwick — The Drowned Bell. Core game: run state, turn-based card combat,
// branching map travel, rewards, shop, rest sites, events and end screens.
// Rendering is DOM/CSS with SVG sprites (art.js); data lives in cards.js/foes.js.

import { makeRng } from './rng.js';
import { CARDS, CARD_BY_ID, CARD_PRICE, cardStats, cardText, makeCard, rollRewardCards, starterDeck } from './cards.js';
import { ENCOUNTERS, EVENTS, FOES, POTIONS, POTION_BY_ID, RELICS, RELIC_BY_ID } from './foes.js';
import { NODE_META, generateMap, nodeById } from './mapgen.js';
import { foeSvg, keeperSvg } from './art.js';
import { isMuted, sfx, toggleMute } from './audio.js';

const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let S = null; // whole session state

// ---------------------------------------------------------------- run setup
export function newRun(seed) {
  const rng = makeRng(seed);
  return {
    seed, rng,
    hp: 72, maxHp: 72, gold: 99,
    deck: starterDeck(),
    relics: [], potions: [null, null, null],
    map: generateMap(rng),
    currentId: null, floor: 0,
    removeCost: 75,
    stats: { battles: 0, cardsPlayed: 0, goldEarned: 0, elites: 0, startedAt: Date.now() },
  };
}

function hasRelic(id) { return S.run.relics.includes(id); }

function gainRelic(specificId = null) {
  const unowned = RELICS.filter((r) => !S.run.relics.includes(r.id));
  const relic = specificId ? RELIC_BY_ID[specificId] : (unowned.length ? S.run.rng.pick(unowned) : null);
  if (!relic || S.run.relics.includes(relic.id)) return null;
  S.run.relics.push(relic.id);
  if (relic.id === 'ironlungs') { S.run.maxHp += 12; healPlayer(12, true); }
  return relic;
}

function gainPotion(specificId = null) {
  const slot = S.run.potions.indexOf(null);
  if (slot === -1) return null;
  const potion = specificId ? POTION_BY_ID[specificId] : S.run.rng.pick(POTIONS);
  S.run.potions[slot] = potion.id;
  return potion;
}

function healPlayer(amount, silent = false) {
  const before = S.run.hp;
  S.run.hp = Math.min(S.run.maxHp, S.run.hp + amount);
  if (!silent && S.run.hp > before) floatText(200, 300, `+${S.run.hp - before}`, 'heal');
  return S.run.hp - before;
}

function gainGold(amount) {
  S.run.gold += amount;
  S.run.stats.goldEarned += Math.max(0, amount);
}

// ---------------------------------------------------------------- combat
function makeFoe(key, floorScale = 0) {
  const def = FOES[key];
  const rng = S.run.rng;
  const hp = rng.range(def.hp[0], def.hp[1]) + (def.boss || def.elite ? 0 : floorScale * 2);
  const foe = {
    id: `${key}-${Math.floor(rng.next() * 1e9)}`, key, def, name: def.name,
    hp, maxHp: hp, block: 0, scorch: 0, exposed: 0, dim: 0, might: 0,
    moveIdx: rng.range(0, def.moves.length - 1), intent: null, phase: 1,
  };
  chooseIntent(foe);
  return foe;
}

function chooseIntent(foe) {
  const moves = foe.phase === 2 && foe.def.phaseMoves ? foe.def.phaseMoves : foe.def.moves;
  foe.intent = moves[foe.moveIdx % moves.length];
  foe.moveIdx += 1;
}

function intentText(foe) {
  const m = foe.intent;
  if (!m) return '';
  if (m.kind === 'atk') {
    let dmg = m.dmg + foe.might;
    if (foe.dim > 0) dmg = Math.floor(dmg * 0.75);
    return { cls: 'atk', text: `⚔ ${dmg}${m.hits ? ` × ${m.hits}` : ''}`, label: m.label };
  }
  if (m.kind === 'def') return { cls: 'def', text: `⛨ ${m.block}`, label: m.label };
  if (m.kind === 'buf') {
    const bits = [];
    if (m.might) bits.push(`Might +${m.might}`);
    if (m.block) bits.push(`⛨ ${m.block}`);
    return { cls: 'buf', text: `✦ ${bits.join(' · ') || m.label}`, label: m.label };
  }
  if (m.kind === 'summon') return { cls: 'buf', text: `✚ Summon`, label: m.label };
  const debuff = m.dim ? `Dimmed ${m.dim}` : `Exposed ${m.exposed}`;
  return { cls: 'debuf', text: `☠ ${debuff}`, label: m.label };
}

function startCombat(kind, foeKeys) {
  const run = S.run;
  const floorScale = Math.max(0, run.floor - 2);
  S.combat = {
    kind,
    foes: foeKeys.map((k) => makeFoe(k, floorScale)),
    drawPile: run.rng.shuffle(run.deck.map((c) => ({ ...c }))),
    hand: [], discard: [], exhaust: [],
    energy: 3, turn: 1, selectedUid: null, busy: false,
    player: { block: 0, might: 0, dim: 0, exposed: 0, powers: { slowburn: 0, everflame: 0, heartflame: 0 } },
    log: [],
  };
  const c = S.combat;
  if (hasRelic('brassheart')) c.player.block += 8;
  if (hasRelic('embercore')) c.player.might += 1;
  if (hasRelic('gildedwick')) c.energy += 1;
  drawCards(5 + (hasRelic('pocketwatch') ? 1 : 0));
  log(kind === 'boss' ? 'The water itself rises to meet you.' :
      kind === 'elite' ? 'A guardian of the tower bars the stair!' : 'Foes emerge from the flooded dark.');
  S.screen = 'combat';
  sfx.bell();
  render();
  banner(kind === 'boss' ? 'THE MOTHER OF FLOODS' : kind === 'elite' ? 'ELITE' : `FLOOR ${run.floor}`);
}

function livingFoes() { return S.combat.foes.filter((f) => f.hp > 0); }
function log(msg) { S.combat.log.unshift(msg); S.combat.log = S.combat.log.slice(0, 5); }

function drawCards(n) {
  const c = S.combat;
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) {
      if (!c.discard.length) return;
      c.drawPile = S.run.rng.shuffle(c.discard);
      c.discard = [];
      log('Discard shuffled back into the deck.');
    }
    if (c.hand.length < 10) c.hand.push(c.drawPile.pop());
  }
}

function cardNeedsTarget(inst) {
  const { fx } = cardStats(inst);
  return !fx.all && !fx.random && Boolean(fx.dmg || fx.scorch || fx.exposed || fx.dim);
}

function damageFoe(foe, base, source = 'card') {
  if (foe.hp <= 0) return;
  let dmg = base;
  if (source === 'card') {
    dmg += S.combat.player.might;
    if (S.combat.player.dim > 0) dmg = Math.floor(dmg * 0.75);
  }
  if (foe.exposed > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(foe.block, dmg);
  foe.block -= blocked;
  const dealt = dmg - blocked;
  foe.hp -= dealt;
  const el = $(`[data-foe="${foe.id}"]`);
  if (el) {
    const r = stageRect(el);
    floatText(r.x + r.w / 2, r.y + 60, dealt > 0 ? `-${dealt}` : 'Blocked', dealt > 0 ? 'hurt' : 'block');
    sparks(r.x + r.w / 2, r.y + 110);
    el.classList.add('hitflash');
  }
  if (dealt > 0) sfx.hit(); else sfx.block();
  if (foe.def.boss && foe.phase === 1 && foe.hp <= foe.maxHp / 2 && foe.hp > 0) {
    foe.phase = 2;
    foe.might += 2;
    foe.moveIdx = 0;
    chooseIntent(foe);
    log('The Mother of Floods SCREAMS — the water rises faster!');
    banner('THE FLOOD RISES');
    sfx.bell();
  }
  if (foe.hp <= 0) log(`${foe.name} is extinguished.`);
}

function damagePlayer(base, attacker) {
  let dmg = base + (attacker ? attacker.might : 0);
  if (attacker && attacker.dim > 0) dmg = Math.floor(dmg * 0.75);
  if (S.combat.player.exposed > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(S.combat.player.block, dmg);
  S.combat.player.block -= blocked;
  const dealt = dmg - blocked;
  S.run.hp -= dealt;
  floatText(195, 270, dealt > 0 ? `-${dealt}` : 'Blocked', dealt > 0 ? 'hurt' : 'block');
  if (dealt > 0) { sfx.hurt(); shakeStage(); } else sfx.block();
  if (S.run.hp <= 0) { S.run.hp = 0; }
  return dealt;
}

function applyStatuses(fx, targets) {
  for (const foe of targets) {
    if (foe.hp <= 0) continue;
    if (fx.scorch) foe.scorch += fx.scorch;
    if (fx.exposed) foe.exposed += fx.exposed;
    if (fx.dim) foe.dim += fx.dim;
  }
}

function playCard(inst, target) {
  const c = S.combat;
  const { def, cost, fx } = cardStats(inst);
  if (c.busy || cost > c.energy) return;
  c.energy -= cost;
  c.hand = c.hand.filter((h) => h.uid !== inst.uid);
  c.selectedUid = null;
  S.run.stats.cardsPlayed += 1;
  sfx.card();
  log(`You play ${def.name}.`);

  if (fx.block) { c.player.block += fx.block; floatText(195, 240, `+${fx.block} ⛨`, 'block'); sfx.block(); }
  if (fx.might) c.player.might += fx.might;
  if (fx.power) { c.player.powers[fx.power] += fx.amount || 1; sfx.power(); banner(def.name.toUpperCase()); }
  if (fx.heal) { healPlayer(fx.heal); sfx.heal(); }
  if (fx.energy) c.energy += fx.energy;
  if (fx.draw) drawCards(fx.draw);

  const targets = fx.all ? livingFoes() : target ? [target] : [];
  if (fx.dmg) {
    const hits = fx.hits || 1;
    for (let h = 0; h < hits; h++) {
      if (fx.random) {
        const alive = livingFoes();
        if (alive.length) damageFoe(S.run.rng.pick(alive), fx.dmg);
      } else {
        for (const foe of [...targets]) damageFoe(foe, fx.dmg);
      }
    }
  }
  if (fx.scorch || fx.exposed || fx.dim) {
    applyStatuses(fx, fx.all ? livingFoes() : targets);
  }

  if (fx.exhaust || def.type === 'power') c.exhaust.push(inst);
  else c.discard.push(inst);
  render();
  checkCombatEnd();
}

function checkCombatEnd() {
  const c = S.combat;
  if (!c || c.busy) return false;
  if (S.run.hp <= 0) {
    c.busy = true;
    sfx.death();
    setTimeout(() => { S.screen = 'death'; render(); }, 900);
    return true;
  }
  if (livingFoes().length === 0) {
    c.busy = true;
    setTimeout(() => winCombat(), 750);
    return true;
  }
  return false;
}

function winCombat() {
  const c = S.combat;
  const run = S.run;
  run.stats.battles += 1;
  if (c.kind === 'elite') run.stats.elites += 1;
  if (hasRelic('oilskin')) healPlayer(6, true);
  if (c.kind === 'boss') {
    S.screen = 'victory';
    sfx.win();
    render();
    return;
  }
  let gold = c.kind === 'elite' ? run.rng.range(38, 55) : run.rng.range(14, 26) + run.floor;
  if (hasRelic('stormglass')) gold = Math.round(gold * 1.25);
  gainGold(gold);
  const relic = c.kind === 'elite' ? gainRelic() : null;
  const potion = run.rng.chance(0.35) ? gainPotion() : null;
  S.reward = { cards: rollRewardCards(run.rng, 3), gold, relic, potion, kind: c.kind };
  S.combat = null;
  S.screen = 'reward';
  sfx.coin();
  render();
}

function endTurn() {
  const c = S.combat;
  if (!c || c.busy) return;
  c.busy = true;
  c.selectedUid = null;
  c.discard.push(...c.hand);
  c.hand = [];
  if (c.player.dim > 0) c.player.dim -= 1;
  sfx.turn();
  render();
  const exposedAtPhaseStart = c.player.exposed;
  let delay = 420;
  for (const foe of [...c.foes]) {
    if (foe.hp <= 0) continue;
    setTimeout(() => foeActs(foe), delay);
    delay += 620;
  }
  setTimeout(() => {
    if (checkCombatEnd()) return;
    if (exposedAtPhaseStart > 0 && c.player.exposed > 0) c.player.exposed -= 1;
    startPlayerTurn();
  }, delay + 150);
}

function foeActs(foe) {
  const c = S.combat;
  if (!c || foe.hp <= 0 || S.run.hp <= 0) return;
  // Scorched burns at the start of the foe's turn.
  if (foe.scorch > 0) {
    const burn = foe.scorch + (hasRelic('tinderbox') ? 1 : 0);
    foe.scorch -= 1;
    log(`${foe.name} burns for ${burn}.`);
    damageFoe(foe, burn, 'scorch');
    render();
    if (foe.hp <= 0 || checkCombatEnd()) return;
  }
  foe.block = 0;
  const m = foe.intent;
  log(`${foe.name}: ${m.label}.`);
  if (m.kind === 'atk') {
    for (let h = 0; h < (m.hits || 1); h++) damagePlayer(m.dmg, foe);
  } else if (m.kind === 'def') {
    foe.block += m.block;
  } else if (m.kind === 'buf') {
    if (m.might) foe.might += m.might;
    if (m.block) foe.block += m.block;
  } else if (m.kind === 'debuf') {
    if (m.dim) c.player.dim += m.dim;
    if (m.exposed) c.player.exposed += m.exposed;
    floatText(195, 230, m.dim ? 'Dimmed!' : 'Exposed!', 'hurt');
  } else if (m.kind === 'summon') {
    if (livingFoes().length < 3) {
      const summoned = makeFoe(m.foe, Math.max(0, S.run.floor - 2));
      c.foes.push(summoned);
      log(`${summoned.name} crawls from the flood!`);
    } else {
      foe.block += 10;
    }
  }
  chooseIntent(foe);
  render();
  checkCombatEnd();
}

function startPlayerTurn() {
  const c = S.combat;
  c.turn += 1;
  c.busy = false;
  // Foe status durations tick down as your turn begins.
  for (const foe of c.foes) {
    if (foe.exposed > 0) foe.exposed -= 1;
    if (foe.dim > 0) foe.dim -= 1;
  }
  c.player.block = hasRelic('anchorchain') ? Math.min(c.player.block, 6) : 0;
  c.energy = 3 + c.player.powers.everflame;
  if (c.player.powers.heartflame) c.player.block += c.player.powers.heartflame;
  if (c.player.powers.slowburn) {
    for (const foe of livingFoes()) foe.scorch += c.player.powers.slowburn;
    log('Slow Burn feeds every flame.');
  }
  drawCards(5);
  banner(`TURN ${c.turn}`);
  render();
}

function usePotion(index) {
  const id = S.run.potions[index];
  if (!id) return;
  const c = S.combat;
  if (id === 'tidewater') {
    healPlayer(14);
    sfx.heal();
  } else if (!c || S.screen !== 'combat' || c.busy) {
    toast('That potion is for battle.');
    return;
  } else if (id === 'emberdraught') {
    for (const foe of [...livingFoes()]) damageFoe(foe, 14, 'potion');
    log('Ember Draught shatters across the foe line!');
  } else if (id === 'quickoil') {
    c.energy += 2;
    drawCards(2);
  } else if (id === 'glassskin') {
    c.player.block += 14;
    floatText(195, 240, '+14 ⛨', 'block');
  }
  S.run.potions[index] = null;
  sfx.card();
  render();
  if (c) checkCombatEnd();
}

// ---------------------------------------------------------------- map travel
function reachableIds() {
  const run = S.run;
  if (!run.currentId) return run.map[0].map((n) => n.id);
  const current = nodeById(run.map, run.currentId);
  return current ? current.next : [];
}

function enterNode(id) {
  const run = S.run;
  if (!reachableIds().includes(id)) return;
  const node = nodeById(run.map, id);
  run.currentId = id;
  run.floor = node.row + 1;
  node.done = true;
  sfx.click();
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    const tier = node.type === 'boss' ? 'boss' : node.type === 'elite' ? 'elite'
      : node.row < 3 ? 'early' : node.row < 6 ? 'mid' : 'late';
    startCombat(node.type, run.rng.pick(ENCOUNTERS[tier]));
  } else if (node.type === 'rest') {
    S.rest = { mode: 'choose' };
    S.screen = 'rest';
    render();
  } else if (node.type === 'shop') {
    openShop();
  } else if (node.type === 'event') {
    S.event = { def: run.rng.pick(EVENTS), result: null };
    S.screen = 'event';
    render();
  } else if (node.type === 'treasure') {
    const gold = run.rng.range(45, 80);
    gainGold(gold);
    const relic = run.rng.chance(0.6) ? gainRelic() : null;
    const potion = relic ? null : gainPotion();
    S.treasure = { gold, relic, potion };
    S.screen = 'treasure';
    sfx.coin();
    render();
  }
}

function backToMap() {
  S.screen = 'map';
  S.reward = null;
  render();
}

function shopPrice(base) {
  return hasRelic('merchantscale') ? Math.round(base * 0.75) : base;
}

function openShop() {
  const run = S.run;
  const unowned = RELICS.filter((r) => !run.relics.includes(r.id));
  S.shop = {
    cards: rollRewardCards(run.rng, 4),
    relic: unowned.length ? run.rng.pick(unowned) : null,
    potion: run.rng.pick(POTIONS),
    healed: false,
  };
  S.screen = 'shop';
  render();
}

// ---------------------------------------------------------------- fx helpers
function stageRect(el) {
  const stage = $('#stage').getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const scale = stage.width / 1280;
  return { x: (r.left - stage.left) / scale, y: (r.top - stage.top) / scale, w: r.width / scale, h: r.height / scale };
}

function floatText(x, y, text, cls = '') {
  const el = document.createElement('div');
  el.className = `floatnum ${cls}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  $('#fx').appendChild(el);
  setTimeout(() => el.remove(), 1050);
}

function sparks(x, y) {
  for (let i = 0; i < 10; i++) {
    const el = document.createElement('div');
    el.className = 'spark';
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.setProperty('--dx', `${(Math.random() - 0.5) * 170}px`);
    el.style.setProperty('--dy', `${(Math.random() - 0.7) * 150}px`);
    $('#fx').appendChild(el);
    setTimeout(() => el.remove(), 750);
  }
}

function shakeStage() {
  const stage = $('#stage');
  stage.classList.remove('shake');
  void stage.offsetWidth;
  stage.classList.add('shake');
}

let toastTimer = null;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

function banner(text) {
  const el = $('.turn-banner');
  if (!el) return;
  el.textContent = text;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 1100);
}

// ---------------------------------------------------------------- rendering
function scenery() {
  return `<div class="scenery">
    <div class="moon"></div>
    <div class="tower" style="left:36px;height:430px"><i style="left:62px;top:120px"></i><i style="left:62px;top:210px"></i><i style="left:62px;top:300px"></i></div>
    <div class="tower" style="right:44px;height:500px"><i style="left:62px;top:150px"></i><i style="left:62px;top:260px"></i></div>
    <div class="arches"></div>
    <div class="bell-rope" style="left:330px;height:120px"></div><div class="hang-bell" style="left:309px;top:118px"></div>
    <div class="bell-rope" style="right:300px;height:86px"></div><div class="hang-bell" style="right:279px;top:84px;transform:scale(.8)"></div>
    <div class="floor"></div>
  </div>`;
}

function hud() {
  const run = S.run;
  const hpPct = Math.max(0, (run.hp / run.maxHp) * 100);
  const relics = run.relics.map((id) => {
    const r = RELIC_BY_ID[id];
    return `<div class="relic" title="${esc(r.name)} — ${esc(r.text)}">${r.glyph}</div>`;
  }).join('');
  const potions = run.potions.map((id, i) => id
    ? `<button class="potion" data-action="potion" data-i="${i}" title="${esc(POTION_BY_ID[id].name)} — ${esc(POTION_BY_ID[id].text)}">${POTION_BY_ID[id].glyph}</button>`
    : '<div class="potion empty">·</div>').join('');
  return `<div class="hud">
    <div class="brand">EMBERWICK<small>THE DROWNED BELL</small></div>
    <div class="hpwrap"><div class="hpbar"><div class="hpfill" style="width:${hpPct}%"></div>
      <div class="hptext">♥ ${run.hp} / ${run.maxHp}</div></div></div>
    <div class="chip">◉ <b>${run.gold}</b> gold</div>
    <div class="chip">Floor <b>${run.floor || '—'} / 11</b></div>
    <div class="relics">${relics}</div>
    <div class="potions">${potions}</div>
    <button class="hudbtn" data-action="deck" title="View deck (D)">▦ Deck ${run.deck.length}</button>
    <button class="hudbtn" data-action="help" title="How to play (H)">?</button>
    <button class="hudbtn" data-action="mute" title="Mute (M)">${isMuted() ? '♪̸' : '♪'}</button>
  </div>`;
}

function cardHtml(inst, opts = {}) {
  const { def, cost } = cardStats(inst);
  const unplayable = opts.energy !== undefined && cost > opts.energy;
  return `<div class="card ${def.type} ${def.rarity} ${opts.mini ? 'mini' : ''} ${unplayable ? 'unplayable' : ''} ${opts.selected ? 'selected' : ''}"
      ${opts.attrs || ''} style="${opts.style || ''}" title="${esc(def.name)}">
    <div class="cost">${cost}</div>
    ${opts.key ? `<div class="key">${opts.key}</div>` : ''}
    <div class="cname">${esc(cardStats(inst).name)}</div>
    <div class="art">${def.glyph}</div>
    <div class="ctype">${def.type} · ${def.rarity}</div>
    <div class="ctext">${cardText(inst)}</div>
  </div>`;
}

function statusChips(f) {
  const chips = [];
  if (f.block > 0) chips.push(`<span class="status ward">⛨ ${f.block} Ward</span>`);
  if (f.might > 0) chips.push(`<span class="status might">▲ ${f.might} Might</span>`);
  if (f.scorch > 0) chips.push(`<span class="status scorch">♨ ${f.scorch} Scorched</span>`);
  if (f.exposed > 0) chips.push(`<span class="status exposed">◎ ${f.exposed} Exposed</span>`);
  if (f.dim > 0) chips.push(`<span class="status dim">☾ ${f.dim} Dimmed</span>`);
  return chips.join('');
}

function foePositions(count) {
  if (count <= 1) return [900];
  if (count === 2) return [745, 1035];
  return [645, 885, 1125];
}

function combatScreen(cover = false) {
  const c = S.combat;
  const run = S.run;
  const selected = c.hand.find((h) => h.uid === c.selectedUid);
  const targeting = selected && cardNeedsTarget(selected);
  const centers = foePositions(c.foes.length);
  const foes = c.foes.map((foe, i) => {
    const intent = intentText(foe);
    const hpPct = Math.max(0, (foe.hp / foe.maxHp) * 100);
    const size = foe.def.boss ? 252 : foe.def.elite ? 228 : 198;
    return `<div class="fighter ${foe.hp <= 0 ? 'dead' : ''} ${targeting && foe.hp > 0 ? 'targetable' : ''}"
        data-foe="${foe.id}" data-action="foe" data-i="${i}"
        style="left:${centers[i] - 105}px;top:${foe.def.boss ? 96 : 118}px">
      ${foe.hp > 0 ? `<div class="intent ${intent.cls}" title="${esc(intent.label)}">${intent.text}</div>` : ''}
      <div class="sprite bob" style="animation-delay:${i * 0.5}s">${foeSvg(foe.def.shape, foe.def.hue, size)}</div>
      <div class="fname">${esc(foe.name)}</div>
      <div class="fhp hpbar"><div class="hpfill" style="width:${hpPct}%"></div>
        <div class="hptext">${Math.max(0, foe.hp)} / ${foe.maxHp}</div></div>
      <div class="statuses">${statusChips(foe)}</div>
    </div>`;
  }).join('');

  const p = c.player;
  const playerStatuses = statusChips({ block: p.block, might: p.might, scorch: 0, exposed: p.exposed, dim: p.dim }) +
    (p.powers.slowburn ? `<span class="status scorch">♨ Slow Burn ${p.powers.slowburn}</span>` : '') +
    (p.powers.everflame ? `<span class="status might">✹ Everflame</span>` : '') +
    (p.powers.heartflame ? `<span class="status ward">♥ Heartflame ${p.powers.heartflame}</span>` : '');

  const hand = c.hand.map((inst, i) => {
    const mid = (c.hand.length - 1) / 2;
    const rot = (i - mid) * 3.3;
    const lift = Math.abs(i - mid) * 5;
    return cardHtml(inst, {
      energy: c.energy,
      selected: inst.uid === c.selectedUid,
      key: String((i + 1) % 10),
      attrs: `data-action="card" data-uid="${inst.uid}"`,
      style: `transform:rotate(${rot}deg) translateY(${lift}px);z-index:${10 + i}`,
    });
  }).join('');

  const maxEnergy = 3 + p.powers.everflame;
  const orbs = Array.from({ length: Math.max(maxEnergy, c.energy) }, (_, i) =>
    `<div class="orb ${i < c.energy ? '' : 'off'}"></div>`).join('');

  return `${scenery()}
  <div class="combat">
    ${cover ? `<div class="cover-ribbon"><div class="ct">EMBERWICK</div><div class="cs">The Drowned Bell</div></div>` : ''}
    <div class="log">${c.log.map((l) => `<div>${esc(l)}</div>`).join('')}</div>
    <div class="turn-banner"></div>
    ${targeting ? `<div class="target-banner">Choose a target for ${esc(cardStats(selected).name)} — click a foe (Esc to cancel)</div>` : ''}
    <div class="lantern-glow" style="left:40px;top:170px"></div>
    <div class="fighter" style="left:88px;top:132px">
      <div class="sprite bob">${keeperSvg(212)}</div>
      <div class="fname">Wren, Lantern-Keeper</div>
      <div class="fhp hpbar"><div class="hpfill" style="width:${(run.hp / run.maxHp) * 100}%"></div>
        <div class="hptext">${run.hp} / ${run.maxHp}</div></div>
      <div class="statuses">${playerStatuses}</div>
    </div>
    ${foes}
    <div class="hand-zone">
      <div class="energy"><div><div class="enum">${c.energy}/${maxEnergy}</div><div class="elab">ENERGY</div></div></div>
      <div class="orbs">${orbs}</div>
      <div class="pile draw" title="Draw pile"><div><span class="pnum">${c.drawPile.length}</span>DECK</div></div>
      <div class="hand">${hand}</div>
      <button class="endturn" data-action="endturn">End Turn ⏎</button>
      <div class="pile discard" title="Discard pile"><div><span class="pnum">${c.discard.length}</span>DISCARD</div></div>
      <div class="controls-hint">Click a card to play · 1–0 select card · E / Space end turn · Esc cancel · D deck · M mute</div>
    </div>
  </div>`;
}

function titleScreen() {
  return `${scenery()}
  <div class="title-screen">
    <div class="title-left">
      <div class="subtitle">A roguelike deckbuilder</div>
      <h1 class="title">EMBER<br>WICK</h1>
      <p class="story">The flood took the lower city, and something vast now nests in the
      clocktower, drinking the light. You are <b>Wren</b>, last lantern-keeper of Emberwick.
      Climb eleven drowned floors, build a deck of fire and brass, and ring the Dawn Bell
      before your flame goes out.</p>
      <button class="bigbtn" data-action="begin">Begin the Climb ⏎</button>
      <div class="seedline">Run seed ${S.run.seed} · every climb is different · death is permanent</div>
    </div>
    <div class="panel howto">
      <h2>HOW TO PLAY</h2>
      <ul>
        <li><b>Choose your road</b> on the map: battles, elites, rests, shops, events — the boss waits at the top.</li>
        <li>Each turn you draw <b>5 cards</b> and gain <b>3 Energy</b>. Click a card to play it; targeted cards then ask you to click a foe.</li>
        <li>Read <b>enemy intents</b> above their heads — <b>⚔</b> attack, <b>⛨</b> defend, <b>✦</b> buff, <b>☠</b> debuff — and spend Ward before the hit lands.</li>
        <li><b>Scorched</b> burns each turn, <b>Exposed</b> takes +50% damage, <b>Dimmed</b> deals −25%.</li>
        <li>After battles, <b>draft 1 of 3 cards</b>. Rest to heal or upgrade, shop for relics and potions.</li>
        <li>Keys: <kbd>1</kbd>–<kbd>0</kbd> cards · <kbd>E</kbd> end turn · <kbd>D</kbd> deck · <kbd>M</kbd> mute</li>
      </ul>
    </div>
  </div>`;
}

function mapScreen() {
  const run = S.run;
  const reachable = reachableIds();
  const rows = run.map;
  const pos = (node) => ({
    x: node.x * 100,
    y: 94.5 - (node.row / (rows.length - 1)) * 79,
  });
  let edges = '';
  for (const row of rows) for (const node of row) {
    const a = pos(node);
    for (const nextId of node.next) {
      const b = pos(nodeById(rows, nextId));
      const active = node.id === run.currentId && reachable.includes(nextId);
      edges += `<line x1="${a.x}%" y1="${a.y}%" x2="${b.x}%" y2="${b.y}%"
        stroke="${active ? '#f2b84b' : 'rgba(160,170,210,.4)'}" stroke-width="${active ? 3.4 : 2}"
        stroke-dasharray="${active ? '0' : '5 6'}"/>`;
    }
  }
  const nodes = rows.flat().map((node) => {
    const p = pos(node);
    const meta = NODE_META[node.type];
    const isReachable = reachable.includes(node.id);
    return `${node.id === run.currentId ? `<div class="you-marker" style="left:${p.x}%;top:${p.y}%">WREN</div>` : ''}
    <div class="node ${node.type} ${node.done && node.id !== run.currentId ? 'done' : ''}
        ${node.id === run.currentId ? 'current' : ''} ${isReachable ? 'reachable' : ''}"
      style="left:${p.x}%;top:${p.y}%" title="${meta.label}"
      ${isReachable ? `data-action="node" data-id="${node.id}"` : ''}>${meta.glyph}</div>`;
  }).join('');
  const legend = Object.entries(NODE_META).map(([, m]) =>
    `<div class="legend-row"><div class="lic">${m.glyph}</div>${m.label}</div>`).join('');
  const relicNames = run.relics.length
    ? run.relics.map((id) => RELIC_BY_ID[id].name).join(' · ') : 'none yet — elites carry relics';
  return `${scenery()}
  <div class="map-screen">
    <div class="map-board">
      <h2>THE DROWNED CLOCKTOWER</h2>
      <div class="mapsub">${run.currentId ? 'Choose your next room — the lit road is yours.' : 'The climb begins. Choose a first room.'}</div>
      <svg class="map-edges">${edges}</svg>
      ${nodes}
    </div>
    <div class="panel map-side">
      <h3>ROOMS OF THE TOWER</h3>
      ${legend}
      <div class="deckline">
        Deck: <b>${run.deck.length} cards</b> · Gold: <b>${run.gold}</b><br>
        Relics: ${esc(relicNames)}<br>
        Seed ${run.seed}
      </div>
    </div>
  </div>`;
}

function rewardScreen() {
  const r = S.reward;
  const extras = [
    r.relic ? `Relic claimed: <b>${r.relic.glyph} ${esc(r.relic.name)}</b> — ${esc(r.relic.text)}` : '',
    r.potion ? `Found a potion: <b>${r.potion.glyph} ${esc(r.potion.name)}</b>` : '',
  ].filter(Boolean).join('<br>');
  return `${scenery()}
  <div class="choice-screen">
    <h2>${r.kind === 'elite' ? 'ELITE FELLED!' : 'VICTORY'}</h2>
    <div class="sub">You salvage <b style="color:var(--gold)">◉ ${r.gold} gold</b> from the floodwater.
      ${extras ? `<br>${extras}` : ''}<br>Draft one card into your deck — or walk away leaner.</div>
    <div class="card-row">
      ${r.cards.map((inst, i) => cardHtml(inst, { attrs: `data-action="reward-pick" data-i="${i}"` })).join('')}
    </div>
    <div class="choice-btns"><button class="ghostbtn" data-action="reward-skip">Skip — keep the deck lean</button></div>
  </div>`;
}

function shopScreen() {
  const shop = S.shop;
  const run = S.run;
  const cards = shop.cards.map((inst, i) => {
    if (!inst) return '<div style="width:132px"></div>';
    const price = shopPrice(CARD_PRICE[cardStats(inst).def.rarity]);
    return `<div>${cardHtml(inst, { mini: true, attrs: `data-action="shop-card" data-i="${i}"` })}
      <div class="price-tag ${run.gold < price ? 'cant' : ''}">◉ ${price}</div></div>`;
  }).join('');
  const relicItem = shop.relic ? `
    <button class="panel shop-item" data-action="shop-relic">
      <div class="sic">${shop.relic.glyph}</div>
      <div><b>${esc(shop.relic.name)}</b><span>${esc(shop.relic.text)}</span></div>
      <div class="sprice">◉ ${shopPrice(shop.relic.price)}</div>
    </button>` : '';
  return `${scenery()}
  <div class="choice-screen">
    <h2>⚖ THE TIDE-MARKET</h2>
    <div class="sub">"Dry goods for a wet tower, keeper." You carry <b style="color:var(--gold)">◉ ${run.gold} gold</b>.</div>
    <div class="shop-grid">
      <div class="card-row" style="gap:20px">${cards}</div>
      <div class="shop-side">
        ${relicItem}
        ${shop.potion ? `<button class="panel shop-item" data-action="shop-potion">
          <div class="sic">${shop.potion.glyph}</div>
          <div><b>${esc(shop.potion.name)}</b><span>${esc(shop.potion.text)}</span></div>
          <div class="sprice">◉ ${shopPrice(shop.potion.price)}</div></button>` : ''}
        <button class="panel shop-item" data-action="shop-remove">
          <div class="sic">✂</div>
          <div><b>Forget a card</b><span>Remove one card from your deck forever.</span></div>
          <div class="sprice">◉ ${shopPrice(run.removeCost)}</div>
        </button>
        <button class="panel shop-item" data-action="shop-heal" ${shop.healed ? 'disabled style="opacity:.45"' : ''}>
          <div class="sic">✚</div>
          <div><b>Hot meal &amp; dry socks</b><span>Heal 20 HP.</span></div>
          <div class="sprice">◉ ${shopPrice(50)}</div>
        </button>
      </div>
    </div>
    <div class="choice-btns"><button class="bigbtn" data-action="leave">Back to the Stair</button></div>
  </div>`;
}

function restScreen() {
  if (S.rest.mode === 'upgrade') {
    const upgradable = S.run.deck.filter((c) => !c.upgraded);
    return `${scenery()}
    <div class="choice-screen">
      <h2>☾ TEND THE FLAME</h2>
      <div class="sub">Choose one card to upgrade forever.</div>
      <div class="upgrade-grid">
        ${upgradable.slice(0, 14).map((inst) => cardHtml(inst, {
          mini: true, attrs: `data-action="upgrade-pick" data-uid="${inst.uid}"`,
        })).join('') || '<div class="sub">Every card already burns bright.</div>'}
      </div>
      <div class="choice-btns"><button class="ghostbtn" data-action="leave">Leave the fire</button></div>
    </div>`;
  }
  const healAmt = Math.round(S.run.maxHp * 0.3);
  return `${scenery()}
  <div class="choice-screen">
    <h2>☾ A DRY LANDING</h2>
    <div class="event-art">♨</div>
    <div class="sub">For one floor, the water stops at the threshold. Your lantern steadies.
      HP ${S.run.hp} / ${S.run.maxHp}.</div>
    <div class="choice-btns">
      <button class="bigbtn" data-action="rest-heal">Rest — heal ${healAmt} HP</button>
      <button class="ghostbtn" data-action="rest-upgrade">Tend the Flame — upgrade a card</button>
    </div>
  </div>`;
}

function eventScreen() {
  const ev = S.event;
  if (ev.result) {
    return `${scenery()}
    <div class="choice-screen">
      <h2>${esc(ev.def.title)}</h2>
      <div class="event-art">${ev.def.glyph}</div>
      <div class="sub">${esc(ev.result)}</div>
      <div class="choice-btns"><button class="bigbtn" data-action="leave">Climb On</button></div>
    </div>`;
  }
  const choices = ev.def.choices.map((choice, i) => {
    const allowed = !choice.need || choice.need(S.run);
    return `<button class="panel shop-item" style="width:560px;${allowed ? '' : 'opacity:.45'}"
      data-action="event-choice" data-i="${i}" ${allowed ? '' : 'disabled'}>
      <div><b>${esc(choice.label)}</b><span>${esc(choice.sub)}</span></div></button>`;
  }).join('');
  return `${scenery()}
  <div class="choice-screen">
    <h2>${esc(ev.def.title)}</h2>
    <div class="event-art">${ev.def.glyph}</div>
    <div class="sub">${esc(ev.def.body)}</div>
    <div style="display:flex;flex-direction:column;gap:13px">${choices}</div>
  </div>`;
}

function treasureScreen() {
  const t = S.treasure;
  return `${scenery()}
  <div class="choice-screen">
    <h2>◆ A DROWNED STRONGBOX</h2>
    <div class="event-art">◆</div>
    <div class="sub">Inside, wrapped in oilcloth against a flood that came anyway:
      <b style="color:var(--gold)">◉ ${t.gold} gold</b>
      ${t.relic ? `<br>and the <b>${t.relic.glyph} ${esc(t.relic.name)}</b> — ${esc(t.relic.text)}` : ''}
      ${t.potion ? `<br>and a <b>${t.potion.glyph} ${esc(t.potion.name)}</b> potion.` : ''}</div>
    <div class="choice-btns"><button class="bigbtn" data-action="leave">Pocket It &amp; Climb</button></div>
  </div>`;
}

function endScreen(victory) {
  const run = S.run;
  const minutes = Math.max(1, Math.round((Date.now() - run.stats.startedAt) / 60000));
  const score = run.floor * 100 + run.stats.battles * 40 + run.stats.elites * 120 +
    run.deck.length * 5 + run.gold + (victory ? 1000 + run.hp * 10 : 0);
  return `${scenery()}
  <div class="end-screen ${victory ? '' : 'death'}">
    <div class="event-art">${victory ? '♛' : '☾'}</div>
    <h2>${victory ? 'THE DAWN BELL RINGS' : 'THE FLAME GOES OUT'}</h2>
    <div class="sub" style="color:#e8dcbd;font-size:19px;max-width:720px;line-height:1.5;margin-top:14px">
      ${victory
        ? 'Light rolls down the tower like a second sunrise. Below, in the flooded streets, people look up — and for the first time in a hundred years, the water is only water.'
        : `On floor ${run.floor} of the clocktower, the dark closes over Wren's lantern. Somewhere below, another keeper is already trimming a wick.`}
    </div>
    <div class="stat-row">
      <div class="panel stat"><div class="sv">${run.floor}/11</div><div class="sl">Floors</div></div>
      <div class="panel stat"><div class="sv">${run.stats.battles}</div><div class="sl">Battles won</div></div>
      <div class="panel stat"><div class="sv">${run.deck.length}</div><div class="sl">Cards drafted</div></div>
      <div class="panel stat"><div class="sv">${minutes}m</div><div class="sl">Run time</div></div>
      <div class="panel stat"><div class="sv">${score}</div><div class="sl">Score</div></div>
    </div>
    <button class="bigbtn" data-action="restart">New Climb (new seed) ⏎</button>
  </div>`;
}

function overlayHtml() {
  if (!S.overlay) return '';
  if (S.overlay === 'deck') {
    const sorted = [...S.run.deck].sort((a, b) =>
      CARD_BY_ID[a.id].name.localeCompare(CARD_BY_ID[b.id].name));
    return `<div class="overlay" data-action="close-overlay"><div class="panel">
      <h2>YOUR DECK — ${S.run.deck.length} CARDS</h2>
      <div class="deck-grid">${sorted.map((inst) => cardHtml(inst, { mini: true })).join('')}</div>
      <div class="choice-btns"><button class="ghostbtn" data-action="close-overlay">Close (Esc)</button></div>
    </div></div>`;
  }
  return `<div class="overlay" data-action="close-overlay"><div class="panel" style="max-width:640px">
    <h2>HOW TO PLAY</h2>
    <div style="font-size:17px;line-height:1.65;color:#eee2c6">
      Climb the map to the boss on floor 11. In combat you draw 5 cards and gain 3 Energy each turn.
      Click a card to play it; if it needs a target, click a foe. Enemy intents sit above their heads:
      ⚔ attack, ⛨ defend, ✦ buff, ☠ debuff, ✚ summon.<br><br>
      <b>Ward</b> blocks damage for one turn. <b>Scorched</b> burns at the foe's turn start.
      <b>Exposed</b> takes +50% damage. <b>Dimmed</b> deals −25%. <b>Might</b> adds damage to every hit.<br><br>
      Draft a card after each battle, rest to heal or upgrade, spend gold at the Tide-Market,
      and take relics from elites. Keys: 1–0 cards, E/Space end turn, D deck, M mute, Esc cancel.
    </div>
    <div class="choice-btns"><button class="ghostbtn" data-action="close-overlay">Close (Esc)</button></div>
  </div></div>`;
}

export function render() {
  const screens = {
    title: titleScreen,
    map: mapScreen,
    combat: () => combatScreen(S.coverShot),
    reward: rewardScreen,
    shop: shopScreen,
    rest: restScreen,
    event: eventScreen,
    treasure: treasureScreen,
    victory: () => endScreen(true),
    death: () => endScreen(false),
  };
  $('#app').innerHTML = hud() + (screens[S.screen] || titleScreen)() + overlayHtml();
}

// ---------------------------------------------------------------- actions
function removeCardFlow() {
  // Reuse the upgrade grid layout as a removal picker.
  S.rest = { mode: 'remove' };
  S.screen = 'rest';
  render();
  const grid = $('.upgrade-grid');
  if (grid) {
    $('.choice-screen h2').textContent = '✂ FORGET A CARD';
    $('.choice-screen .sub').textContent = 'The market-keeper burns it in a brazier. Choose wisely.';
    grid.innerHTML = S.run.deck.slice(0, 14).map((inst) => cardHtml(inst, {
      mini: true, attrs: `data-action="remove-pick" data-uid="${inst.uid}"`,
    })).join('');
    const btn = $('.choice-btns button');
    if (btn) { btn.textContent = 'Back to the market'; btn.dataset.action = 'back-shop'; }
  }
}

function handleAction(action, el) {
  const run = S.run;
  switch (action) {
    case 'begin': S.screen = 'map'; sfx.bell(); render(); break;
    case 'restart': {
      const seed = Math.floor(Math.random() * 900000) + 100000;
      S = freshSession(seed);
      render();
      break;
    }
    case 'mute': toggleMute(); render(); break;
    case 'deck': S.overlay = 'deck'; render(); break;
    case 'help': S.overlay = 'help'; render(); break;
    case 'close-overlay': S.overlay = null; render(); break;
    case 'potion': usePotion(Number(el.dataset.i)); break;
    case 'node': enterNode(el.dataset.id); break;
    case 'leave': backToMap(); break;
    case 'card': {
      const c = S.combat;
      if (!c || c.busy) break;
      const inst = c.hand.find((h) => h.uid === Number(el.dataset.uid));
      if (!inst) break;
      const { cost } = cardStats(inst);
      if (cost > c.energy) { toast('Not enough Energy.'); shakeStage(); break; }
      if (cardNeedsTarget(inst) && livingFoes().length > 1) {
        c.selectedUid = c.selectedUid === inst.uid ? null : inst.uid;
        sfx.click();
        render();
      } else {
        playCard(inst, livingFoes()[0] || null);
      }
      break;
    }
    case 'foe': {
      const c = S.combat;
      if (!c || c.busy || !c.selectedUid) break;
      const inst = c.hand.find((h) => h.uid === c.selectedUid);
      const foe = c.foes[Number(el.dataset.i)];
      if (inst && foe && foe.hp > 0) playCard(inst, foe);
      break;
    }
    case 'endturn': endTurn(); break;
    case 'reward-pick': {
      const inst = S.reward.cards[Number(el.dataset.i)];
      run.deck.push(makeCard(inst.id, inst.upgraded));
      toast(`${CARD_BY_ID[inst.id].name} added to your deck.`);
      sfx.card();
      backToMap();
      break;
    }
    case 'reward-skip': backToMap(); break;
    case 'shop-card': {
      const i = Number(el.dataset.i);
      const inst = S.shop.cards[i];
      if (!inst) break;
      const price = shopPrice(CARD_PRICE[cardStats(inst).def.rarity]);
      if (run.gold < price) { toast('Not enough gold.'); break; }
      run.gold -= price;
      run.deck.push(makeCard(inst.id));
      S.shop.cards[i] = null;
      sfx.coin();
      toast(`${CARD_BY_ID[inst.id].name} added to your deck.`);
      render();
      break;
    }
    case 'shop-relic': {
      const price = shopPrice(S.shop.relic.price);
      if (run.gold < price) { toast('Not enough gold.'); break; }
      run.gold -= price;
      gainRelic(S.shop.relic.id);
      toast(`${S.shop.relic.name} claimed.`);
      S.shop.relic = null;
      sfx.power();
      render();
      break;
    }
    case 'shop-potion': {
      const price = shopPrice(S.shop.potion.price);
      if (run.gold < price) { toast('Not enough gold.'); break; }
      if (!gainPotion(S.shop.potion.id)) { toast('Potion belt is full.'); break; }
      run.gold -= price;
      S.shop.potion = null;
      sfx.coin();
      render();
      break;
    }
    case 'shop-heal': {
      const price = shopPrice(50);
      if (S.shop.healed || run.gold < price) { toast(run.gold < price ? 'Not enough gold.' : 'Already fed.'); break; }
      run.gold -= price;
      S.shop.healed = true;
      healPlayer(20, true);
      sfx.heal();
      render();
      break;
    }
    case 'shop-remove': {
      const price = shopPrice(run.removeCost);
      if (run.gold < price) { toast('Not enough gold.'); break; }
      run.gold -= price;
      run.removeCost += 25;
      removeCardFlow();
      break;
    }
    case 'remove-pick': {
      const uid = Number(el.dataset.uid);
      run.deck = run.deck.filter((c) => c.uid !== uid);
      toast('The card curls into ash.');
      S.screen = 'shop';
      render();
      break;
    }
    case 'back-shop': S.screen = 'shop'; render(); break;
    case 'rest-heal':
      healPlayer(Math.round(run.maxHp * 0.3), true);
      sfx.heal();
      toast('You rest. The flame steadies.');
      backToMap();
      break;
    case 'rest-upgrade': S.rest.mode = 'upgrade'; render(); break;
    case 'upgrade-pick': {
      const card = run.deck.find((c) => c.uid === Number(el.dataset.uid));
      if (card) { card.upgraded = true; toast(`${CARD_BY_ID[card.id].name}+ — it burns brighter.`); }
      sfx.power();
      backToMap();
      break;
    }
    case 'event-choice': {
      const choice = S.event.def.choices[Number(el.dataset.i)];
      const api = {
        gainPotion: () => gainPotion(),
        gainRelic: () => gainRelic(),
        removeRandomCard: () => {
          const i = run.rng.range(0, run.deck.length - 1);
          run.deck.splice(i, 1);
        },
        gainRareCard: () => {
          const rares = CARDS.filter((c) => c.rarity === 'rare');
          const card = run.rng.pick(rares);
          run.deck.push(makeCard(card.id));
          return card.name;
        },
      };
      S.event.result = choice.apply(run, api);
      if (run.hp <= 0) { run.hp = 0; S.screen = 'death'; }
      sfx.bell();
      render();
      break;
    }
    default: break;
  }
}

function freshSession(seed) {
  return {
    run: newRun(seed), screen: 'title', combat: null, reward: null, shop: null,
    rest: null, event: null, treasure: null, overlay: null, coverShot: false,
  };
}

// ---------------------------------------------------------------- shot modes
function richRun(seed) {
  S = freshSession(seed);
  const run = S.run;
  run.hp = 58;
  run.gold = 164;
  run.floor = 8;
  run.deck.push(makeCard('bellstrike'), makeCard('slowburn'), makeCard('pyre', true),
    makeCard('glassward'), makeCard('secondwind'), makeCard('dawnbell'), makeCard('stoke'));
  gainRelic('brassheart');
  gainRelic('tinderbox');
  gainRelic('pocketwatch');
  gainRelic('embercore');
  gainPotion('emberdraught');
  gainPotion('quickoil');
  return run;
}

function setupShot(mode, seed) {
  const run = richRun(seed);
  if (mode === 'cover' || mode === 'combat') {
    const foes = mode === 'cover' ? ['bellkeeper', 'moth', 'wraith'] : ['hound', 'wraith'];
    startCombat(mode === 'cover' ? 'elite' : 'battle', foes);
    const c = S.combat;
    c.hand = mode === 'cover'
      ? [makeCard('dawnbell'), makeCard('pyre', true), makeCard('glassward'), makeCard('twinwick'), makeCard('stoke'), makeCard('sweep')]
      : [makeCard('flare'), makeCard('guard', true), makeCard('crack'), makeCard('secondwind'), makeCard('backdraft')];
    c.energy = 3;
    c.player.block = 9;
    c.player.might = 2;
    c.player.powers.slowburn = 2;
    if (c.foes[0]) { c.foes[0].scorch = 4; c.foes[0].exposed = 2; c.foes[0].hp -= 18; }
    if (c.foes[1]) { c.foes[1].block = 6; }
    if (c.foes[2]) { c.foes[2].dim = 1; }
    c.log = ['Slow Burn feeds every flame.', 'The Hollow Bellkeeper: Tolling Blow.', 'You play Kindling Flare.'];
    if (mode === 'combat') c.log = ['Tide Wraith: Drowning Gaze.', 'You play Brass Guard.', 'Rust Hound: Iron Jaws.'];
    S.coverShot = mode === 'cover';
    render();
  } else if (mode === 'map') {
    // Walk a plausible path so the map shows progress and a lit road ahead.
    let node = run.map[0][0];
    for (let r = 0; r < 5; r++) {
      node.done = true;
      run.currentId = node.id;
      run.floor = node.row + 1;
      const nextId = node.next[0];
      node = nodeById(run.map, nextId);
    }
    S.screen = 'map';
    render();
  } else if (mode === 'reward') {
    S.reward = {
      cards: [makeCard('everflame'), makeCard('chainlight'), makeCard('mend')],
      gold: 47, relic: RELIC_BY_ID.gildedwick, potion: POTION_BY_ID.tidewater, kind: 'elite',
    };
    if (!run.relics.includes('gildedwick')) run.relics.push('gildedwick');
    S.screen = 'reward';
    render();
  } else if (mode === 'shop') {
    openShop();
  } else {
    S.screen = 'title';
    render();
  }
}

// ---------------------------------------------------------------- boot
export function boot(seed, shotMode) {
  if (shotMode) setupShot(shotMode, seed);
  else { S = freshSession(seed); render(); }

  $('#app').addEventListener('click', (event) => {
    const el = event.target.closest('[data-action]');
    if (!el) return;
    if (el.dataset.action === 'close-overlay' && event.target !== el && !el.classList.contains('ghostbtn')) return;
    handleAction(el.dataset.action, el);
  });

  document.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key === 'm') { toggleMute(); render(); return; }
    if (key === 'escape') {
      if (S.overlay) { S.overlay = null; render(); }
      else if (S.combat?.selectedUid) { S.combat.selectedUid = null; render(); }
      return;
    }
    if (key === 'd') { S.overlay = S.overlay === 'deck' ? null : 'deck'; render(); return; }
    if (key === 'h') { S.overlay = S.overlay === 'help' ? null : 'help'; render(); return; }
    if (S.overlay) return;
    if (event.key === 'Enter') {
      if (S.screen === 'title') handleAction('begin', document.body);
      else if (S.screen === 'victory' || S.screen === 'death') handleAction('restart', document.body);
      else if (S.combat?.selectedUid) {
        const inst = S.combat.hand.find((h) => h.uid === S.combat.selectedUid);
        if (inst) playCard(inst, livingFoes()[0]);
      }
      return;
    }
    if (S.screen !== 'combat' || !S.combat || S.combat.busy) return;
    if (key === 'e' || event.key === ' ') { event.preventDefault(); endTurn(); return; }
    const digit = Number.parseInt(event.key, 10);
    if (Number.isInteger(digit)) {
      const index = digit === 0 ? 9 : digit - 1;
      const inst = S.combat.hand[index];
      if (inst) {
        const fake = document.createElement('div');
        fake.dataset.uid = String(inst.uid);
        handleAction('card', fake);
      }
    }
  });

  startRain();
  fitStage();
  window.addEventListener('resize', fitStage);
  requestAnimationFrame(() => { window.__shotReady = true; });
}

function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  $('#stage').style.transform = `scale(${scale})`;
}

function startRain() {
  const canvas = $('#rain');
  const ctx = canvas.getContext('2d');
  const drops = Array.from({ length: 130 }, () => ({
    x: Math.random() * 1280, y: Math.random() * 720,
    len: 10 + Math.random() * 16, speed: 7 + Math.random() * 9,
  }));
  const draw = () => {
    ctx.clearRect(0, 0, 1280, 720);
    ctx.strokeStyle = 'rgba(170,220,235,.4)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (const d of drops) {
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 3, d.y + d.len);
      d.y += d.speed;
      d.x -= 1.6;
      if (d.y > 720) { d.y = -20; d.x = Math.random() * 1320; }
    }
    ctx.stroke();
    requestAnimationFrame(draw);
  };
  draw();
}
