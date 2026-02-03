import { useEffect, useState } from 'react';
import {
  listTaskDefinitions,
  createTaskDefinition,
  updateTaskDefinition,
  deleteTaskDefinition,
  type CreateTaskDefinitionInput,
} from '../lib/taskDefinitions';
import type { TaskDefinition } from '../types';
import TaskDefinitionForm from '../components/TaskDefinitionForm';
import './TaskList.css';

export default function TaskList() {
  const [tasks, setTasks] = useState<TaskDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<TaskDefinition | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const list = await listTaskDefinitions();
      setTasks(list);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(input: CreateTaskDefinitionInput) {
    setError('');
    try {
      await createTaskDefinition(input);
      setShowAdd(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to add task');
    }
  }

  async function handleUpdate(id: string, input: CreateTaskDefinitionInput) {
    setError('');
    try {
      await updateTaskDefinition(id, input);
      setEditing(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to update task');
    }
  }

  async function handleDelete(t: TaskDefinition) {
    if (!confirm(`Delete task "${t.name}"? This cannot be undone.`)) return;
    setError('');
    try {
      await deleteTaskDefinition(t.id);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to delete task');
    }
  }

  if (loading) return <div className="page-loading">Loading tasks…</div>;

  return (
    <div className="task-list">
      <div className="page-header">
        <h1>Task definitions</h1>
        <button type="button" className="btn-primary" onClick={() => setShowAdd(true)}>
          Add task
        </button>
      </div>
      {error && <div className="page-error">{error}</div>}
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Description</th>
              <th>Limit (days)</th>
              <th>Limit (FH)</th>
              <th>Limit (FC)</th>
              <th>Recurring</th>
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {tasks.length === 0 ? (
              <tr>
                <td colSpan={7}>No task definitions. Add one to get started.</td>
              </tr>
            ) : (
              tasks.map((t) => (
                <tr key={t.id}>
                  <td>{t.name}</td>
                  <td className="desc">{t.description || '—'}</td>
                  <td>{t.limitDays != null ? t.limitDays : '—'}</td>
                  <td>{t.limitFlightHours != null ? t.limitFlightHours : '—'}</td>
                  <td>{t.limitFlightCycles != null ? t.limitFlightCycles : '—'}</td>
                  <td>{t.recurring ? 'Yes' : 'No'}</td>
                  <td className="actions">
                    <button type="button" className="btn-sm" onClick={() => setEditing(t)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn-sm btn-danger"
                      onClick={() => handleDelete(t)}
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
        <TaskDefinitionForm
          title="Add task definition"
          submitLabel="Add"
          onClose={() => setShowAdd(false)}
          onSubmit={handleCreate}
        />
      )}
      {editing && (
        <TaskDefinitionForm
          title="Edit task definition"
          submitLabel="Save"
          initial={editing}
          onClose={() => setEditing(null)}
          onSubmit={(input) => handleUpdate(editing.id, input)}
        />
      )}
    </div>
  );
}
