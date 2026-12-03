// Scenario registry. Add new scenarios here.
import { registerScenarios } from '../game.js';
import s01 from './s01.js';

export const SCENARIO_LIST = [s01];
export const SCENARIOS = Object.fromEntries(SCENARIO_LIST.map(s => [s.id, s]));
registerScenarios(SCENARIOS);
