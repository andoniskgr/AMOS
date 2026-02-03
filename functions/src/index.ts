import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

admin.initializeApp();

const db = admin.firestore();
const COLLECTION_AIRCRAFT = 'aircraft';
const COLLECTION_TASK_DEFINITIONS = 'taskDefinitions';
const COLLECTION_COMPLIANCE = 'compliance';
const COLLECTION_NEXT_DUE = 'nextDue';
const COLLECTION_SETTINGS = 'settings';

type DueStatus = 'ok' | 'due_soon' | 'overdue';

interface PlanningThresholds {
  dueSoonDays: number;
  dueSoonHours: number;
  dueSoonCycles: number;
}

const DEFAULT_THRESHOLDS: PlanningThresholds = {
  dueSoonDays: 30,
  dueSoonHours: 50,
  dueSoonCycles: 25,
};

interface AircraftDoc {
  registration: string;
  type: string;
  serialNumber: string;
  currentFlightHours: number;
  currentFlightCycles: number;
  deleted?: boolean;
}

interface TaskDefDoc {
  name: string;
  limitDays: number | null;
  limitFlightHours: number | null;
  limitFlightCycles: number | null;
}

interface ComplianceDoc {
  aircraftId: string;
  taskDefinitionId: string;
  completedAt: admin.firestore.Timestamp;
  flightHoursAtCompletion: number;
  flightCyclesAtCompletion: number;
}

function computeStatus(
  daysRemaining: number | null,
  hoursRemaining: number | null,
  cyclesRemaining: number | null,
  taskDef: TaskDefDoc,
  thresholds: PlanningThresholds
): DueStatus {
  const values: number[] = [];
  if (taskDef.limitDays != null && daysRemaining != null) values.push(daysRemaining);
  if (taskDef.limitFlightHours != null && hoursRemaining != null) values.push(hoursRemaining);
  if (taskDef.limitFlightCycles != null && cyclesRemaining != null) values.push(cyclesRemaining);
  if (values.length === 0) return 'ok';
  if (values.some((v) => v < 0)) return 'overdue';
  const dueSoonDays = taskDef.limitDays != null && daysRemaining != null && daysRemaining <= thresholds.dueSoonDays;
  const dueSoonHours = taskDef.limitFlightHours != null && hoursRemaining != null && hoursRemaining <= thresholds.dueSoonHours;
  const dueSoonCycles = taskDef.limitFlightCycles != null && cyclesRemaining != null && cyclesRemaining <= thresholds.dueSoonCycles;
  if (dueSoonDays || dueSoonHours || dueSoonCycles) return 'due_soon';
  return 'ok';
}

export const refreshDueStatus = functions.pubsub
  .schedule('0 6 * * *')
  .timeZone('UTC')
  .onRun(async () => {
    const settingsSnap = await db.collection(COLLECTION_SETTINGS).doc('planning').get();
    const thresholds: PlanningThresholds = settingsSnap.exists
      ? {
          dueSoonDays: (settingsSnap.data()?.dueSoonDays as number) ?? DEFAULT_THRESHOLDS.dueSoonDays,
          dueSoonHours: (settingsSnap.data()?.dueSoonHours as number) ?? DEFAULT_THRESHOLDS.dueSoonHours,
          dueSoonCycles: (settingsSnap.data()?.dueSoonCycles as number) ?? DEFAULT_THRESHOLDS.dueSoonCycles,
        }
      : DEFAULT_THRESHOLDS;

    const aircraftSnap = await db.collection(COLLECTION_AIRCRAFT).orderBy('registration').get();
    const taskDefSnap = await db.collection(COLLECTION_TASK_DEFINITIONS).orderBy('name').get();
    const aircraftList = aircraftSnap.docs.filter((d) => !(d.data() as AircraftDoc).deleted);
    const taskDefList = taskDefSnap.docs;

    const batch = db.batch();
    let count = 0;

    for (const acDoc of aircraftList) {
      const aircraft = acDoc.data() as AircraftDoc;
      const aircraftId = acDoc.id;

      for (const taskDoc of taskDefList) {
        const taskDef = taskDoc.data() as TaskDefDoc;
        const taskDefinitionId = taskDoc.id;

        const complianceSnap = await db
          .collection(COLLECTION_COMPLIANCE)
          .where('aircraftId', '==', aircraftId)
          .where('taskDefinitionId', '==', taskDefinitionId)
          .orderBy('completedAt', 'desc')
          .limit(1)
          .get();

        let nextDueDate: admin.firestore.Timestamp | null = null;
        let nextDueFlightHours: number | null = null;
        let nextDueFlightCycles: number | null = null;
        let lastCompliance: ComplianceDoc | null = null;

        if (!complianceSnap.empty) {
          lastCompliance = complianceSnap.docs[0].data() as ComplianceDoc;
          const c = lastCompliance;
          if (taskDef.limitDays != null) {
            const completedMs = c.completedAt.toMillis();
            nextDueDate = admin.firestore.Timestamp.fromMillis(
              completedMs + taskDef.limitDays * 24 * 60 * 60 * 1000
            );
          }
          if (taskDef.limitFlightHours != null) {
            nextDueFlightHours = c.flightHoursAtCompletion + taskDef.limitFlightHours;
          }
          if (taskDef.limitFlightCycles != null) {
            nextDueFlightCycles = c.flightCyclesAtCompletion + taskDef.limitFlightCycles;
          }
        }

        const now = new Date();
        const todayMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const daysRemaining =
          nextDueDate != null
            ? Math.floor((nextDueDate.toMillis() - todayMs) / (24 * 60 * 60 * 1000))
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

        const nextDueId = `${aircraftId}_${taskDefinitionId}`;
        const ref = db.collection(COLLECTION_NEXT_DUE).doc(nextDueId);
        batch.set(ref, {
          aircraftId,
          taskDefinitionId,
          nextDueDate,
          nextDueFlightHours,
          nextDueFlightCycles,
          daysRemaining,
          hoursRemaining,
          cyclesRemaining,
          status,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        count++;
      }
    }

    await batch.commit();
    functions.logger.info(`refreshDueStatus: wrote ${count} nextDue documents`);
  });
