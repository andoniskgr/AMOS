import {
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  query,
  orderBy,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { db } from '../firebase';
import { COLLECTION_AIRCRAFT } from './collections';
import type { Aircraft } from '../types';

const aircraftRef = () => collection(db, COLLECTION_AIRCRAFT);

function docToAircraft(id: string, data: Record<string, unknown>): Aircraft {
  return {
    id,
    registration: (data.registration as string) ?? '',
    type: (data.type as string) ?? '',
    serialNumber: (data.serialNumber as string) ?? '',
    currentFlightHours: (data.currentFlightHours as number) ?? 0,
    currentFlightCycles: (data.currentFlightCycles as number) ?? 0,
    lastFlightHoursUpdate: (data.lastFlightHoursUpdate as Timestamp) ?? null,
    lastFlightCyclesUpdate: (data.lastFlightCyclesUpdate as Timestamp) ?? null,
    introductionDate: (data.introductionDate as Timestamp) ?? null,
    deleted: (data.deleted as boolean) ?? false,
  };
}

export async function listAircraft(includeDeleted = false): Promise<Aircraft[]> {
  const q = query(aircraftRef(), orderBy('registration'));
  const snap = await getDocs(q);
  let list = snap.docs.map((d) => docToAircraft(d.id, d.data() as Record<string, unknown>));
  if (!includeDeleted) {
    list = list.filter((a) => !a.deleted);
  }
  return list;
}

export async function getAircraft(id: string): Promise<Aircraft | null> {
  const d = await getDoc(doc(db, COLLECTION_AIRCRAFT, id));
  if (!d.exists()) return null;
  return docToAircraft(d.id, d.data() as Record<string, unknown>);
}

export type CreateAircraftInput = {
  registration: string;
  type: string;
  serialNumber: string;
  currentFlightHours?: number;
  currentFlightCycles?: number;
  introductionDate?: Date | null;
};

export async function createAircraft(input: CreateAircraftInput): Promise<string> {
  const ref = await addDoc(aircraftRef(), {
    registration: input.registration,
    type: input.type,
    serialNumber: input.serialNumber,
    currentFlightHours: input.currentFlightHours ?? 0,
    currentFlightCycles: input.currentFlightCycles ?? 0,
    lastFlightHoursUpdate: null,
    lastFlightCyclesUpdate: null,
    introductionDate: input.introductionDate ? Timestamp.fromDate(input.introductionDate) : null,
    deleted: false,
  });
  return ref.id;
}

export type UpdateAircraftInput = Partial<{
  registration: string;
  type: string;
  serialNumber: string;
  currentFlightHours: number;
  currentFlightCycles: number;
  introductionDate: Date | null;
}>;

export async function updateAircraft(id: string, input: UpdateAircraftInput): Promise<void> {
  const ref = doc(db, COLLECTION_AIRCRAFT, id);
  const data: Record<string, unknown> = {};
  if (input.registration !== undefined) data.registration = input.registration;
  if (input.type !== undefined) data.type = input.type;
  if (input.serialNumber !== undefined) data.serialNumber = input.serialNumber;
  if (input.currentFlightHours !== undefined) {
    data.currentFlightHours = input.currentFlightHours;
    data.lastFlightHoursUpdate = serverTimestamp();
  }
  if (input.currentFlightCycles !== undefined) {
    data.currentFlightCycles = input.currentFlightCycles;
    data.lastFlightCyclesUpdate = serverTimestamp();
  }
  if (input.introductionDate !== undefined) {
    data.introductionDate = input.introductionDate
      ? Timestamp.fromDate(input.introductionDate)
      : null;
  }
  await updateDoc(ref, data);
}

export async function softDeleteAircraft(id: string): Promise<void> {
  await updateDoc(doc(db, COLLECTION_AIRCRAFT, id), { deleted: true });
}
