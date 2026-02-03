import type { Timestamp } from 'firebase/firestore';

export type Aircraft = {
  id: string;
  registration: string;
  type: string;
  serialNumber: string;
  currentFlightHours: number;
  currentFlightCycles: number;
  lastFlightHoursUpdate: Timestamp | null;
  lastFlightCyclesUpdate: Timestamp | null;
  introductionDate: Timestamp | null;
  deleted?: boolean;
};

export type TaskDefinition = {
  id: string;
  name: string;
  description: string;
  limitDays: number | null;
  limitFlightHours: number | null;
  limitFlightCycles: number | null;
  recurring: boolean;
};

export type Compliance = {
  id: string;
  aircraftId: string;
  taskDefinitionId: string;
  completedAt: Timestamp;
  flightHoursAtCompletion: number;
  flightCyclesAtCompletion: number;
};

export type DueStatus = 'ok' | 'due_soon' | 'overdue';

export type NextDue = {
  id: string;
  aircraftId: string;
  taskDefinitionId: string;
  nextDueDate: Timestamp | null;
  nextDueFlightHours: number | null;
  nextDueFlightCycles: number | null;
  daysRemaining: number | null;
  hoursRemaining: number | null;
  cyclesRemaining: number | null;
  status: DueStatus;
  updatedAt: Timestamp;
};

export type PlanningThresholds = {
  dueSoonDays: number;
  dueSoonHours: number;
  dueSoonCycles: number;
};
