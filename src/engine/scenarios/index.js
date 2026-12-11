// Scenario registry. Add new scenarios here.
import { registerScenarios } from '../game.js';
import s01 from './s01.js';
import s02 from './s02.js';
import s03 from './s03.js';
import s04 from './s04.js';
import s05 from './s05.js';
import s06 from './s06.js';
import s07 from './s07.js';
import s08 from './s08.js';
import s09 from './s09.js';
import s10 from './s10.js';
import s11 from './s11.js';
import s12 from './s12.js';
import practice from './tutorial.js';

export const SCENARIO_LIST = [s01, s02, s03, s04, s05, s06, s07, s08, s09, s10, s11, s12];
export const SCENARIOS = Object.fromEntries(SCENARIO_LIST.map(s => [s.id, s]));
// the practice game plays on the same rules but stays out of the campaign lists
export const PRACTICE_GAME = practice;
registerScenarios({ ...SCENARIOS, [practice.id]: practice });
