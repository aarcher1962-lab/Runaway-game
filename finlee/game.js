import { startGame } from '../src/main.js';
import { FinnTheme } from '../src/games/finlee/theme.js';

startGame(FinnTheme, { storageKey: "finlee.progress.v1", title: "Indiana Finn" });
