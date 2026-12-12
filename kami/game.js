import { startGame } from '../src/main.js';
import { KamiTheme } from '../src/games/kami/theme.js';

startGame(KamiTheme, { storageKey: "kami.progress.v1", title: "Kami's Curtain Call" });
