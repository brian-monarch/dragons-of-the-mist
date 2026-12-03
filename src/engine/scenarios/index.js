// Scenario registry. Add new scenarios here.
import { registerScenarios } from '../game.js';
import s01 from './s01.js';
import s02 from './s02.js';
import s03 from './s03.js';
import s04 from './s04.js';

export const SCENARIO_LIST = [s01, s02, s03, s04];
export const SCENARIOS = Object.fromEntries(SCENARIO_LIST.map(s => [s.id, s]));
registerScenarios(SCENARIOS);
