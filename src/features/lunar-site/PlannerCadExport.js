/**
 * @module lunar-site/PlannerCadExport
 * @description Wires CAD import and exports into the planner.
 */
import { attachCad, segmentDistance } from './PlannerCad.js';
import { attachExport } from './PlannerExport.js';

export { segmentDistance };

export function attachCadExport(P) {
  attachCad(P);
  attachExport(P);
}

import { scheduleFileLocation } from '../../ui/fileLocation.js';

// This module loads during app startup, before init finishes. The timer
// runs after the map and the Map Options section exist.
scheduleFileLocation();
