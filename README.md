# Emberwick — The Drowned Bell

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) [![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/syarifuddin14okt-svg/make-fun-deckbuilder-game-20261212/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard) [![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/syarifuddin14okt-svg/make-fun-deckbuilder-game-20261212/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

A complete roguelike deckbuilder in the browser. The flood took the lower city of
Emberwick, and something vast now nests in the clocktower, drinking the light.
You are **Wren**, last lantern-keeper: climb eleven drowned floors, draft a deck
of fire and brass, and ring the Dawn Bell before your flame goes out.

## How to play

- **Choose your road** on the branching map: battles, elites (relic rewards),
  rest sites, the Tide-Market shop, story events, treasure — and the Mother of
  Floods waiting on floor 11.
- Each combat turn you draw **5 cards** and gain **3 Energy**. Click a card to
  play it; targeted cards then ask you to click a foe.
- Read **enemy intents** above their heads (⚔ attack, ⛨ defend, ✦ buff, ☠
  debuff, ✚ summon) and spend Ward before the hit lands.
- Statuses: **Scorched** burns every turn, **Exposed** takes +50% damage,
  **Dimmed** deals −25%, **Might** adds damage to every hit.
- After each battle, **draft 1 of 3 cards** (or skip). Rest to heal or upgrade a
  card, buy cards/relics/potions at the shop, forget cards that no longer fit.
- Keyboard: `1`–`0` play/select cards, `E` or `Space` end turn, `Enter` confirm
  target, `D` deck, `H` help, `M` mute, `Esc` cancel.
- Add `?seed=12345` to the URL to replay a specific run.

## Features

- 30 distinct cards across starter/common/uncommon/rare, all upgradeable
- 10 relics, 4 potions, 4 story events with real choices
- 7 foe types, 2 elites, and a two-phase final boss that summons and enrages
- Deterministic seeded runs, synthesized WebAudio sound (no audio files),
  rain, lantern glow, damage numbers, screen shake and card juice
- Pure static files: no build step, no network requests, no libraries

## How to run

Serve the `game/` folder with any static HTTP server and open it in a desktop
browser, for example:

```sh
cd game && python3 -m http.server 8080
# then open http://localhost:8080
```

For the make.fun hand-in, `node main.ts` copies `game/` and `screenshots/` to
`/output` (or `MAKEFUN_OUTPUT_DIR`) and writes `dossier.json`.
