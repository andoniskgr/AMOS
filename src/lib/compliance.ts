import {
  collection,
  getDocs,
  addDoc,
  query,
  where,
  orderBy,
  limit,
  Timestamp,
} from 'firebase/firestore';
import { db } from '../firebase';
import { COLLECTION_COMPLIANCE } from './collections';
import type { Compliance } from '../types';

const complianceRef = () => collection(db, COLLECTION_COMPLIANCE);

function docToCompliance(id: string, data: Record<string, unknown>): Compliance {
  return {
    id,
    aircraftId: (data.aircraftId as string) ?? '',
    taskDefinitionId: (data.taskDefinitionId as string) ?? '',
    completedAt: (data.completedAt as Timestamp) ?? Timestamp.now(),
    flightHoursAtCompletion: (data.flightHoursAtCompletion as number) ?? 0,
    flightCyclesAtCompletion: (data.flightCyclesAtCompletion as number) ?? 0,
  };
}

export type CreateComplianceInput = {
  aircraftId: string;
  taskDefinitionId: string;
  completedAt: Date;
  flightHoursAtCompletion: number;
  flightCyclesAtCompletion: number;
};

export async function createCompliance(input: CreateComplianceInput): Promise<string> {
  const ref = await addDoc(complianceRef(), {
    aircraftId: input.aircraftId,
    taskDefinitionId: input.taskDefinitionId,
    completedAt: Timestamp.fromDate(input.completedAt),
    flightHoursAtCompletion: input.flightHoursAtCompletion,
    flightCyclesAtCompletion: input.flightCyclesAtCompletion,
  });
  return ref.id;
}

export async function getLastCompliance(
  aircraftId: string,
  taskDefinitionId: string
): Promise<Compliance | null> {
  const q = query(
    complianceRef(),
    where('aircraftId', '==', aircraftId),
    where('taskDefinitionId', '==', taskDefinitionId),
    orderBy('completedAt', 'desc'),
    limit(1)
  );
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const d = snap.docs[0];
  return docToCompliance(d.id, d.data() as Record<string, unknown>);
}

export async function listComplianceByAircraft(aircraftId: string): Promise<Compliance[]> {
  const q = query(
    complianceRef(),
    where('aircraftId', '==', aircraftId),
    orderBy('completedAt', 'desc'),
    limit(200)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => docToCompliance(d.id, d.data() as Record<string, unknown>));
}

export async function listComplianceRecent(limitCount = 50): Promise<Compliance[]> {
  const q = query(
    complianceRef(),
    orderBy('completedAt', 'desc'),
    limit(limitCount)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => docToCompliance(d.id, d.data() as Record<string, unknown>));
}
