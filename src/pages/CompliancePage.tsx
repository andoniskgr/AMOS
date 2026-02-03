import { useEffect, useState } from 'react';
import { listAircraft } from '../lib/aircraft';
import { listTaskDefinitions } from '../lib/taskDefinitions';
import {
  createCompliance,
  listComplianceRecent,
  type CreateComplianceInput,
} from '../lib/compliance';
import { computeAndSaveNextDueForPair, getThresholds } from '../lib/nextDue';
import type { Aircraft } from '../types';
import type { TaskDefinition } from '../types';
import type { Compliance } from '../types';
import './CompliancePage.css';

export default function CompliancePage() {
  const [aircraft, setAircraft] = useState<Aircraft[]>([]);
  const [tasks, setTasks] = useState<TaskDefinition[]>([]);
  const [recent, setRecent] = useState<Compliance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    aircraftId: '',
    taskDefinitionId: '',
    completedAt: new Date().toISOString().slice(0, 10),
    flightHoursAtCompletion: '',
    flightCyclesAtCompletion: '',
  });

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [acList, taskList, recentList] = await Promise.all([
        listAircraft(),
        listTaskDefinitions(),
        listComplianceRecent(50),
      ]);
      setAircraft(acList);
      setTasks(taskList);
      setRecent(recentList);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function getAircraftName(id: string) {
    return aircraft.find((a) => a.id === id)?.registration ?? id;
  }
  function getTaskName(id: string) {
    return tasks.find((t) => t.id === id)?.name ?? id;
  }

  async function handleRecord(e: React.FormEvent) {
    e.preventDefault();
    if (!form.aircraftId || !form.taskDefinitionId) {
      setError('Select aircraft and task');
      return;
    }
    const ac = aircraft.find((a) => a.id === form.aircraftId);
    const fh = form.flightHoursAtCompletion.trim()
      ? parseFloat(form.flightHoursAtCompletion)
      : (ac?.currentFlightHours ?? 0);
    const fc = form.flightCyclesAtCompletion.trim()
      ? parseFloat(form.flightCyclesAtCompletion)
      : (ac?.currentFlightCycles ?? 0);
    const input: CreateComplianceInput = {
      aircraftId: form.aircraftId,
      taskDefinitionId: form.taskDefinitionId,
      completedAt: new Date(form.completedAt),
      flightHoursAtCompletion: fh,
      flightCyclesAtCompletion: fc,
    };
    setError('');
    try {
      await createCompliance(input);
      const thresholds = await getThresholds();
      await computeAndSaveNextDueForPair(
        form.aircraftId,
        form.taskDefinitionId,
        thresholds
      );
      setShowForm(false);
      setForm({
        aircraftId: '',
        taskDefinitionId: '',
        completedAt: new Date().toISOString().slice(0, 10),
        flightHoursAtCompletion: '',
        flightCyclesAtCompletion: '',
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to record compliance');
    }
  }

  if (loading) return <div className="page-loading">Loading…</div>;

  return (
    <div className="compliance-page">
      <div className="page-header">
        <h1>Compliance</h1>
        <button type="button" className="btn-primary" onClick={() => setShowForm(true)}>
          Record completion
        </button>
      </div>
      {error && <div className="page-error">{error}</div>}

      {showForm && (
        <div className="compliance-form-wrap">
          <h2>Record task completion</h2>
          <form onSubmit={handleRecord} className="compliance-form">
            <label>
              Aircraft
              <select
                value={form.aircraftId}
                onChange={(e) => setForm((f) => ({ ...f, aircraftId: e.target.value }))}
                required
              >
                <option value="">Select aircraft</option>
                {aircraft.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.registration} – {a.type}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Task
              <select
                value={form.taskDefinitionId}
                onChange={(e) => setForm((f) => ({ ...f, taskDefinitionId: e.target.value }))}
                required
              >
                <option value="">Select task</option>
                {tasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Completion date
              <input
                type="date"
                value={form.completedAt}
                onChange={(e) => setForm((f) => ({ ...f, completedAt: e.target.value }))}
                required
              />
            </label>
            <label>
              Flight hours at completion (leave blank to use current aircraft FH)
              <input
                type="number"
                min={0}
                step={0.1}
                placeholder={aircraft.find((a) => a.id === form.aircraftId)?.currentFlightHours?.toString() ?? '0'}
                value={form.flightHoursAtCompletion}
                onChange={(e) => setForm((f) => ({ ...f, flightHoursAtCompletion: e.target.value }))}
              />
            </label>
            <label>
              Flight cycles at completion (leave blank to use current aircraft FC)
              <input
                type="number"
                min={0}
                step={1}
                placeholder={aircraft.find((a) => a.id === form.aircraftId)?.currentFlightCycles?.toString() ?? '0'}
                value={form.flightCyclesAtCompletion}
                onChange={(e) => setForm((f) => ({ ...f, flightCyclesAtCompletion: e.target.value }))}
              />
            </label>
            <div className="form-actions">
              <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                Record
              </button>
            </div>
          </form>
        </div>
      )}

      <section className="recent-compliance">
        <h2>Recent completions</h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Aircraft</th>
                <th>Task</th>
                <th>Completed at</th>
                <th>FH at completion</th>
                <th>FC at completion</th>
              </tr>
            </thead>
            <tbody>
              {recent.length === 0 ? (
                <tr>
                  <td colSpan={5}>No compliance records yet. Record a task completion above.</td>
                </tr>
              ) : (
                recent.map((c) => (
                  <tr key={c.id}>
                    <td>{getAircraftName(c.aircraftId)}</td>
                    <td>{getTaskName(c.taskDefinitionId)}</td>
                    <td>{new Date(c.completedAt.toMillis()).toLocaleDateString()}</td>
                    <td>{c.flightHoursAtCompletion}</td>
                    <td>{c.flightCyclesAtCompletion}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
