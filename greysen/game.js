import { startGame } from '../src/main.js';
import { GreysenTheme } from '../src/games/greysen/theme.js';

startGame(GreysenTheme, { storageKey: "greysen.progress.v1", title: "Greysen's Gauntlet" });
