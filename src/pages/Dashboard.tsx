import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  listNextDueDueSoonOrOverdue,
  listNextDueByAircraft,
  computeAndSaveNextDueForFleet,
  getThresholds,
} from '../lib/nextDue';
import { listAircraft } from '../lib/aircraft';
import { listTaskDefinitions } from '../lib/taskDefinitions';
import type { NextDue } from '../types';
import './Dashboard.css';

export default function Dashboard() {
  const [dueList, setDueList] = useState<NextDue[]>([]);
  const [aircraft, setAircraft] = useState<{ id: string; registration: string }[]>([]);
  const [tasks, setTasks] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'overdue' | 'due_soon'>('all');
  const [selectedAircraftId, setSelectedAircraftId] = useState<string>('');
  const [byAircraftDue, setByAircraftDue] = useState<NextDue[]>([]);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [due, acList, taskList] = await Promise.all([
        listNextDueDueSoonOrOverdue(),
        listAircraft(),
        listTaskDefinitions(),
      ]);
      setDueList(due);
      setAircraft(acList.map((a) => ({ id: a.id, registration: a.registration })));
      setTasks(taskList.map((t) => ({ id: t.id, name: t.name })));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }

  async function handleRefresh() {
    setRefreshing(true);
    setError('');
    try {
      const thresholds = await getThresholds();
      await computeAndSaveNextDueForFleet(thresholds);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to refresh due status');
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!selectedAircraftId) {
      setByAircraftDue([]);
      return;
    }
    listNextDueByAircraft(selectedAircraftId).then(setByAircraftDue);
  }, [selectedAircraftId]);

  function getAircraftReg(id: string) {
    return aircraft.find((a) => a.id === id)?.registration ?? id;
  }
  function getTaskName(id: string) {
    return tasks.find((t) => t.id === id)?.name ?? id;
  }

  const filtered =
    filterStatus === 'all'
      ? dueList
      : dueList.filter((d) => d.status === filterStatus);

  return (
    <div className="dashboard">
      <h1>Dashboard</h1>
      <p className="dashboard-intro">
        Overview of maintenance status. Tasks due soon or overdue are listed below.
        Run &quot;Refresh due status&quot; to recompute all aircraft × task due dates.
      </p>

      <div className="dashboard-cards">
        <Link to="/aircraft" className="dashboard-card">
          <h2>Aircraft</h2>
          <p>Manage fleet and update flight hours / cycles</p>
        </Link>
        <Link to="/tasks" className="dashboard-card">
          <h2>Task definitions</h2>
          <p>Define maintenance tasks and limits (days, FH, FC)</p>
        </Link>
        <Link to="/compliance" className="dashboard-card">
          <h2>Compliance</h2>
          <p>Record task completion and view due status</p>
        </Link>
      </div>

      <section className="dashboard-due">
        <div className="page-header">
          <h2>Due soon / Overdue</h2>
          <div className="dashboard-actions">
            <select
              value={filterStatus}
              onChange={(e) =>
                setFilterStatus(e.target.value as 'all' | 'overdue' | 'due_soon')
              }
              className="filter-select"
            >
              <option value="all">All (due soon + overdue)</option>
              <option value="overdue">Overdue only</option>
              <option value="due_soon">Due soon only</option>
            </select>
            <button
              type="button"
              className="btn-primary"
              onClick={handleRefresh}
              disabled={refreshing}
            >
              {refreshing ? 'Refreshing…' : 'Refresh due status'}
            </button>
          </div>
        </div>
        {error && <div className="page-error">{error}</div>}
        {loading ? (
          <p className="dashboard-loading">Loading…</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Aircraft</th>
                  <th>Task</th>
                  <th>Status</th>
                  <th>Days left</th>
                  <th>Hours left</th>
                  <th>Cycles left</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6}>
                      No tasks due soon or overdue. Record compliance and run
                      &quot;Refresh due status&quot; to see computed due dates.
                    </td>
                  </tr>
                ) : (
                  filtered.map((d) => (
                    <tr key={d.id} className={`status-${d.status}`}>
                      <td>{getAircraftReg(d.aircraftId)}</td>
                      <td>{getTaskName(d.taskDefinitionId)}</td>
                      <td>
                        <span className={`badge badge-${d.status}`}>{d.status}</span>
                      </td>
                      <td>{d.daysRemaining != null ? d.daysRemaining : '—'}</td>
                      <td>{d.hoursRemaining != null ? d.hoursRemaining.toFixed(1) : '—'}</td>
                      <td>{d.cyclesRemaining != null ? d.cyclesRemaining : '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="dashboard-by-aircraft">
        <h2>By aircraft</h2>
        <p className="dashboard-intro">
          View all task due status for a single aircraft.
        </p>
        <label className="select-aircraft-label">
          Aircraft
          <select
            value={selectedAircraftId}
            onChange={(e) => setSelectedAircraftId(e.target.value)}
            className="filter-select select-aircraft"
          >
            <option value="">Select aircraft</option>
            {aircraft.map((a) => (
              <option key={a.id} value={a.id}>
                {a.registration}
              </option>
            ))}
          </select>
        </label>
        {selectedAircraftId && (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Status</th>
                  <th>Days left</th>
                  <th>Hours left</th>
                  <th>Cycles left</th>
                </tr>
              </thead>
              <tbody>
                {byAircraftDue.length === 0 ? (
                  <tr>
                    <td colSpan={5}>
                      No due data for this aircraft. Run &quot;Refresh due status&quot; above.
                    </td>
                  </tr>
                ) : (
                  byAircraftDue.map((d) => (
                    <tr key={d.id} className={`status-${d.status}`}>
                      <td>{getTaskName(d.taskDefinitionId)}</td>
                      <td>
                        <span className={`badge badge-${d.status}`}>{d.status}</span>
                      </td>
                      <td>{d.daysRemaining != null ? d.daysRemaining : '—'}</td>
                      <td>{d.hoursRemaining != null ? d.hoursRemaining.toFixed(1) : '—'}</td>
                      <td>{d.cyclesRemaining != null ? d.cyclesRemaining : '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
