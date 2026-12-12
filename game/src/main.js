// Emberwick entry point: read ?seed= and ?shot= from the URL and boot the game.
// Shot modes (cover/combat/map/reward) stage rich real game states for screenshots.

import { seedFromUrl } from './rng.js';
import { boot } from './game.js';

const params = new URLSearchParams(location.search);
boot(seedFromUrl(), params.get('shot'));
