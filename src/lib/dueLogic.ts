import { Timestamp } from 'firebase/firestore';
import type { Aircraft } from '../types';
import type { TaskDefinition } from '../types';
import type { NextDue, DueStatus } from '../types';
import type { PlanningThresholds } from '../types';

type ComplianceLike = {
  completedAt: Timestamp;
  flightHoursAtCompletion: number;
  flightCyclesAtCompletion: number;
};

export function computeNextDue(
  aircraft: Aircraft,
  taskDef: TaskDefinition,
  lastCompliance: ComplianceLike | null,
  thresholds: PlanningThresholds
): Omit<NextDue, 'id' | 'aircraftId' | 'taskDefinitionId' | 'updatedAt'> {
  const now = new Date();
  const todayMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

  let nextDueDate: Date | null = null;
  let nextDueFlightHours: number | null = null;
  let nextDueFlightCycles: number | null = null;

  if (lastCompliance) {
    if (taskDef.limitDays != null) {
      const completedAt = lastCompliance.completedAt.toMillis();
      nextDueDate = new Date(completedAt + taskDef.limitDays * 24 * 60 * 60 * 1000);
    }
    if (taskDef.limitFlightHours != null) {
      nextDueFlightHours = lastCompliance.flightHoursAtCompletion + taskDef.limitFlightHours;
    }
    if (taskDef.limitFlightCycles != null) {
      nextDueFlightCycles = lastCompliance.flightCyclesAtCompletion + taskDef.limitFlightCycles;
    }
  }

  const daysRemaining =
    nextDueDate != null
      ? Math.floor((nextDueDate.getTime() - todayMs) / (24 * 60 * 60 * 1000))
      : null;
  const hoursRemaining =
    nextDueFlightHours != null ? nextDueFlightHours - aircraft.currentFlightHours : null;
  const cyclesRemaining =
    nextDueFlightCycles != null ? nextDueFlightCycles - aircraft.currentFlightCycles : null;

  const status = computeStatus(
    daysRemaining,
    hoursRemaining,
    cyclesRemaining,
    taskDef,
    thresholds
  );

  return {
    nextDueDate: nextDueDate ? Timestamp.fromDate(nextDueDate) : null,
    nextDueFlightHours,
    nextDueFlightCycles,
    daysRemaining,
    hoursRemaining,
    cyclesRemaining,
    status,
  };
}

function computeStatus(
  daysRemaining: number | null,
  hoursRemaining: number | null,
  cyclesRemaining: number | null,
  taskDef: TaskDefinition,
  thresholds: PlanningThresholds
): DueStatus {
  const values: number[] = [];
  if (taskDef.limitDays != null && daysRemaining != null) values.push(daysRemaining);
  if (taskDef.limitFlightHours != null && hoursRemaining != null) values.push(hoursRemaining);
  if (taskDef.limitFlightCycles != null && cyclesRemaining != null) values.push(cyclesRemaining);

  if (values.length === 0) return 'ok';
  const anyOverdue = values.some((v) => v < 0);
  if (anyOverdue) return 'overdue';

  const dueSoonDays = taskDef.limitDays != null && daysRemaining != null && daysRemaining <= thresholds.dueSoonDays;
  const dueSoonHours = taskDef.limitFlightHours != null && hoursRemaining != null && hoursRemaining <= thresholds.dueSoonHours;
  const dueSoonCycles = taskDef.limitFlightCycles != null && cyclesRemaining != null && cyclesRemaining <= thresholds.dueSoonCycles;
  if (dueSoonDays || dueSoonHours || dueSoonCycles) return 'due_soon';

  return 'ok';
}

export const DEFAULT_THRESHOLDS: PlanningThresholds = {
  dueSoonDays: 30,
  dueSoonHours: 50,
  dueSoonCycles: 25,
};
