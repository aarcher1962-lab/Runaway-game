import { startGame } from '../src/main.js';
import { RunawayTheme } from '../src/games/runaway/theme.js';

startGame(RunawayTheme, { storageKey: "runaway.progress.v1", title: "Able's Alley" });
