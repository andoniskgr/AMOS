"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.refreshDueStatus = void 0;
const functions = require("firebase-functions");
const admin = require("firebase-admin");
admin.initializeApp();
const db = admin.firestore();
const COLLECTION_AIRCRAFT = 'aircraft';
const COLLECTION_TASK_DEFINITIONS = 'taskDefinitions';
const COLLECTION_COMPLIANCE = 'compliance';
const COLLECTION_NEXT_DUE = 'nextDue';
const COLLECTION_SETTINGS = 'settings';
const DEFAULT_THRESHOLDS = {
    dueSoonDays: 30,
    dueSoonHours: 50,
    dueSoonCycles: 25,
};
function computeStatus(daysRemaining, hoursRemaining, cyclesRemaining, taskDef, thresholds) {
    const values = [];
    if (taskDef.limitDays != null && daysRemaining != null)
        values.push(daysRemaining);
    if (taskDef.limitFlightHours != null && hoursRemaining != null)
        values.push(hoursRemaining);
    if (taskDef.limitFlightCycles != null && cyclesRemaining != null)
        values.push(cyclesRemaining);
    if (values.length === 0)
        return 'ok';
    if (values.some((v) => v < 0))
        return 'overdue';
    const dueSoonDays = taskDef.limitDays != null && daysRemaining != null && daysRemaining <= thresholds.dueSoonDays;
    const dueSoonHours = taskDef.limitFlightHours != null && hoursRemaining != null && hoursRemaining <= thresholds.dueSoonHours;
    const dueSoonCycles = taskDef.limitFlightCycles != null && cyclesRemaining != null && cyclesRemaining <= thresholds.dueSoonCycles;
    if (dueSoonDays || dueSoonHours || dueSoonCycles)
        return 'due_soon';
    return 'ok';
}
exports.refreshDueStatus = functions.pubsub
    .schedule('0 6 * * *')
    .timeZone('UTC')
    .onRun(async () => {
    var _a, _b, _c, _d, _e, _f;
    const settingsSnap = await db.collection(COLLECTION_SETTINGS).doc('planning').get();
    const thresholds = settingsSnap.exists
        ? {
            dueSoonDays: (_b = (_a = settingsSnap.data()) === null || _a === void 0 ? void 0 : _a.dueSoonDays) !== null && _b !== void 0 ? _b : DEFAULT_THRESHOLDS.dueSoonDays,
            dueSoonHours: (_d = (_c = settingsSnap.data()) === null || _c === void 0 ? void 0 : _c.dueSoonHours) !== null && _d !== void 0 ? _d : DEFAULT_THRESHOLDS.dueSoonHours,
            dueSoonCycles: (_f = (_e = settingsSnap.data()) === null || _e === void 0 ? void 0 : _e.dueSoonCycles) !== null && _f !== void 0 ? _f : DEFAULT_THRESHOLDS.dueSoonCycles,
        }
        : DEFAULT_THRESHOLDS;
    const aircraftSnap = await db.collection(COLLECTION_AIRCRAFT).orderBy('registration').get();
    const taskDefSnap = await db.collection(COLLECTION_TASK_DEFINITIONS).orderBy('name').get();
    const aircraftList = aircraftSnap.docs.filter((d) => !d.data().deleted);
    const taskDefList = taskDefSnap.docs;
    const batch = db.batch();
    let count = 0;
    for (const acDoc of aircraftList) {
        const aircraft = acDoc.data();
        const aircraftId = acDoc.id;
        for (const taskDoc of taskDefList) {
            const taskDef = taskDoc.data();
            const taskDefinitionId = taskDoc.id;
            const complianceSnap = await db
                .collection(COLLECTION_COMPLIANCE)
                .where('aircraftId', '==', aircraftId)
                .where('taskDefinitionId', '==', taskDefinitionId)
                .orderBy('completedAt', 'desc')
                .limit(1)
                .get();
            let nextDueDate = null;
            let nextDueFlightHours = null;
            let nextDueFlightCycles = null;
            let lastCompliance = null;
            if (!complianceSnap.empty) {
                lastCompliance = complianceSnap.docs[0].data();
                const c = lastCompliance;
                if (taskDef.limitDays != null) {
                    const completedMs = c.completedAt.toMillis();
                    nextDueDate = admin.firestore.Timestamp.fromMillis(completedMs + taskDef.limitDays * 24 * 60 * 60 * 1000);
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
            const daysRemaining = nextDueDate != null
                ? Math.floor((nextDueDate.toMillis() - todayMs) / (24 * 60 * 60 * 1000))
                : null;
            const hoursRemaining = nextDueFlightHours != null ? nextDueFlightHours - aircraft.currentFlightHours : null;
            const cyclesRemaining = nextDueFlightCycles != null ? nextDueFlightCycles - aircraft.currentFlightCycles : null;
            const status = computeStatus(daysRemaining, hoursRemaining, cyclesRemaining, taskDef, thresholds);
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
//# sourceMappingURL=index.js.map