import { useEffect, useState } from 'react';
import {
  listAircraft,
  createAircraft,
  updateAircraft,
  softDeleteAircraft,
  type CreateAircraftInput,
  type UpdateAircraftInput,
} from '../lib/aircraft';
import type { Aircraft } from '../types';
import AircraftForm from '../components/AircraftForm';
import './AircraftList.css';

export default function AircraftList() {
  const [aircraft, setAircraft] = useState<Aircraft[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Aircraft | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const list = await listAircraft();
      setAircraft(list);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load aircraft');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(input: CreateAircraftInput) {
    setError('');
    try {
      await createAircraft(input);
      setShowAdd(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to add aircraft');
    }
  }

  async function handleUpdate(id: string, input: UpdateAircraftInput) {
    setError('');
    try {
      await updateAircraft(id, input);
      setEditing(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to update aircraft');
    }
  }

  async function handleDelete(a: Aircraft) {
    if (!confirm(`Remove aircraft ${a.registration}? This will soft-delete it.`)) return;
    setError('');
    try {
      await softDeleteAircraft(a.id);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to delete aircraft');
    }
  }

  if (loading) return <div className="page-loading">Loading aircraft…</div>;

  return (
    <div className="aircraft-list">
      <div className="page-header">
        <h1>Aircraft</h1>
        <button type="button" className="btn-primary" onClick={() => setShowAdd(true)}>
          Add aircraft
        </button>
      </div>
      {error && <div className="page-error">{error}</div>}
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Registration</th>
              <th>Type</th>
              <th>Serial</th>
              <th>Flight hours</th>
              <th>Flight cycles</th>
              <th>Last FH update</th>
              <th>Last FC update</th>
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {aircraft.length === 0 ? (
              <tr>
                <td colSpan={8}>No aircraft. Add one to get started.</td>
              </tr>
            ) : (
              aircraft.map((a) => (
                <tr key={a.id}>
                  <td>{a.registration}</td>
                  <td>{a.type}</td>
                  <td>{a.serialNumber}</td>
                  <td>{a.currentFlightHours}</td>
                  <td>{a.currentFlightCycles}</td>
                  <td>
                    {a.lastFlightHoursUpdate
                      ? new Date(a.lastFlightHoursUpdate.toMillis()).toLocaleDateString()
                      : '—'}
                  </td>
                  <td>
                    {a.lastFlightCyclesUpdate
                      ? new Date(a.lastFlightCyclesUpdate.toMillis()).toLocaleDateString()
                      : '—'}
                  </td>
                  <td className="actions">
                    <button
                      type="button"
                      className="btn-sm"
                      onClick={() => setEditing(a)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn-sm btn-danger"
                      onClick={() => handleDelete(a)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showAdd && (
        <AircraftForm
          title="Add aircraft"
          submitLabel="Add"
          onClose={() => setShowAdd(false)}
          onSubmit={handleCreate}
        />
      )}
      {editing && (
        <AircraftForm
          title="Edit aircraft"
          submitLabel="Save"
          initial={editing}
          onClose={() => setEditing(null)}
          onSubmit={(input) => handleUpdate(editing.id, input)}
        />
      )}
    </div>
  );
}
