import {
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
} from 'firebase/firestore';
import { db } from '../firebase';
import { COLLECTION_TASK_DEFINITIONS } from './collections';
import type { TaskDefinition } from '../types';

const taskDefRef = () => collection(db, COLLECTION_TASK_DEFINITIONS);

function docToTaskDefinition(id: string, data: Record<string, unknown>): TaskDefinition {
  return {
    id,
    name: (data.name as string) ?? '',
    description: (data.description as string) ?? '',
    limitDays: (data.limitDays as number) ?? null,
    limitFlightHours: (data.limitFlightHours as number) ?? null,
    limitFlightCycles: (data.limitFlightCycles as number) ?? null,
    recurring: (data.recurring as boolean) ?? true,
  };
}

export async function listTaskDefinitions(): Promise<TaskDefinition[]> {
  const q = query(taskDefRef(), orderBy('name'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => docToTaskDefinition(d.id, d.data()));
}

export async function getTaskDefinition(id: string): Promise<TaskDefinition | null> {
  const d = await getDoc(doc(db, COLLECTION_TASK_DEFINITIONS, id));
  if (!d.exists()) return null;
  return docToTaskDefinition(d.id, d.data());
}

export type CreateTaskDefinitionInput = {
  name: string;
  description: string;
  limitDays: number | null;
  limitFlightHours: number | null;
  limitFlightCycles: number | null;
  recurring: boolean;
};

export async function createTaskDefinition(input: CreateTaskDefinitionInput): Promise<string> {
  const ref = await addDoc(taskDefRef(), {
    name: input.name,
    description: input.description,
    limitDays: input.limitDays,
    limitFlightHours: input.limitFlightHours,
    limitFlightCycles: input.limitFlightCycles,
    recurring: input.recurring,
  });
  return ref.id;
}

export type UpdateTaskDefinitionInput = Partial<CreateTaskDefinitionInput>;

export async function updateTaskDefinition(
  id: string,
  input: UpdateTaskDefinitionInput
): Promise<void> {
  await updateDoc(doc(db, COLLECTION_TASK_DEFINITIONS, id), input as Record<string, unknown>);
}

export async function deleteTaskDefinition(id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION_TASK_DEFINITIONS, id));
}
