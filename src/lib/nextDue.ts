import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  type Timestamp,
} from 'firebase/firestore';
import { db } from '../firebase';
import { COLLECTION_NEXT_DUE, COLLECTION_SETTINGS } from './collections';
import type { NextDue, DueStatus } from '../types';
import type { PlanningThresholds } from '../types';
import { computeNextDue, DEFAULT_THRESHOLDS } from './dueLogic';
import { getAircraft } from './aircraft';
import { getTaskDefinition } from './taskDefinitions';
import { getLastCompliance } from './compliance';
import { listAircraft } from './aircraft';
import { listTaskDefinitions } from './taskDefinitions';

const nextDueRef = () => collection(db, COLLECTION_NEXT_DUE);

function docToNextDue(id: string, data: Record<string, unknown>): NextDue {
  return {
    id,
    aircraftId: (data.aircraftId as string) ?? '',
    taskDefinitionId: (data.taskDefinitionId as string) ?? '',
    nextDueDate: (data.nextDueDate as Timestamp) ?? null,
    nextDueFlightHours: (data.nextDueFlightHours as number) ?? null,
    nextDueFlightCycles: (data.nextDueFlightCycles as number) ?? null,
    daysRemaining: (data.daysRemaining as number) ?? null,
    hoursRemaining: (data.hoursRemaining as number) ?? null,
    cyclesRemaining: (data.cyclesRemaining as number) ?? null,
    status: (data.status as DueStatus) ?? 'ok',
    updatedAt: (data.updatedAt as Timestamp) ?? (serverTimestamp() as Timestamp),
  };
}

export async function getNextDue(
  aircraftId: string,
  taskDefinitionId: string
): Promise<NextDue | null> {
  const id = `${aircraftId}_${taskDefinitionId}`;
  const d = await getDoc(doc(db, COLLECTION_NEXT_DUE, id));
  if (!d.exists()) return null;
  return docToNextDue(d.id, d.data());
}

export async function listNextDueByAircraft(aircraftId: string): Promise<NextDue[]> {
  const q = query(
    nextDueRef(),
    where('aircraftId', '==', aircraftId),
    orderBy('updatedAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => docToNextDue(d.id, d.data()));
}

export async function listNextDueByStatus(status: DueStatus): Promise<NextDue[]> {
  const q = query(
    nextDueRef(),
    where('status', '==', status),
    orderBy('updatedAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => docToNextDue(d.id, d.data()));
}

export async function listNextDueDueSoonOrOverdue(): Promise<NextDue[]> {
  const [overdue, dueSoon] = await Promise.all([
    listNextDueByStatus('overdue'),
    listNextDueByStatus('due_soon'),
  ]);
  return [...overdue, ...dueSoon];
}

export async function getThresholds(): Promise<PlanningThresholds> {
  const d = await getDoc(doc(db, COLLECTION_SETTINGS, 'planning'));
  if (!d.exists()) return DEFAULT_THRESHOLDS;
  const data = d.data();
  return {
    dueSoonDays: (data?.dueSoonDays as number) ?? DEFAULT_THRESHOLDS.dueSoonDays,
    dueSoonHours: (data?.dueSoonHours as number) ?? DEFAULT_THRESHOLDS.dueSoonHours,
    dueSoonCycles: (data?.dueSoonCycles as number) ?? DEFAULT_THRESHOLDS.dueSoonCycles,
  };
}

export async function saveThresholds(thresholds: PlanningThresholds): Promise<void> {
  await setDoc(doc(db, COLLECTION_SETTINGS, 'planning'), thresholds);
}

export async function saveNextDue(
  aircraftId: string,
  taskDefinitionId: string,
  nextDue: Omit<NextDue, 'id' | 'aircraftId' | 'taskDefinitionId' | 'updatedAt'>
): Promise<void> {
  const id = `${aircraftId}_${taskDefinitionId}`;
  await setDoc(doc(db, COLLECTION_NEXT_DUE, id), {
    aircraftId,
    taskDefinitionId,
    ...nextDue,
    updatedAt: serverTimestamp(),
  });
}

export async function computeAndSaveNextDueForPair(
  aircraftId: string,
  taskDefinitionId: string,
  thresholds: PlanningThresholds = DEFAULT_THRESHOLDS
): Promise<void> {
  const [aircraft, taskDef, lastCompliance] = await Promise.all([
    getAircraft(aircraftId),
    getTaskDefinition(taskDefinitionId),
    getLastCompliance(aircraftId, taskDefinitionId),
  ]);
  if (!aircraft || !taskDef) return;
  const computed = computeNextDue(
    aircraft,
    taskDef,
    lastCompliance,
    thresholds
  );
  await saveNextDue(aircraftId, taskDefinitionId, computed);
}

export async function computeAndSaveNextDueForAircraft(
  aircraftId: string,
  thresholds: PlanningThresholds = DEFAULT_THRESHOLDS
): Promise<void> {
  const aircraft = await getAircraft(aircraftId);
  if (!aircraft) return;
  const taskDefs = await listTaskDefinitions();
  for (const taskDef of taskDefs) {
    const lastCompliance = await getLastCompliance(aircraftId, taskDef.id);
    const computed = computeNextDue(aircraft, taskDef, lastCompliance, thresholds);
    await saveNextDue(aircraftId, taskDef.id, computed);
  }
}

export async function computeAndSaveNextDueForFleet(
  thresholds: PlanningThresholds = DEFAULT_THRESHOLDS
): Promise<void> {
  const [aircraftList, taskDefs] = await Promise.all([
    listAircraft(),
    listTaskDefinitions(),
  ]);
  for (const aircraft of aircraftList) {
    for (const taskDef of taskDefs) {
      const lastCompliance = await getLastCompliance(aircraft.id, taskDef.id);
      const computed = computeNextDue(aircraft, taskDef, lastCompliance, thresholds);
      await saveNextDue(aircraft.id, taskDef.id, computed);
    }
  }
}
