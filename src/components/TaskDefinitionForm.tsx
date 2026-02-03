import { useState, useEffect } from 'react';
import type { TaskDefinition } from '../types';
import type { CreateTaskDefinitionInput } from '../lib/taskDefinitions';
import './TaskDefinitionForm.css';

type FormInput = {
  name: string;
  description: string;
  limitDays: string;
  limitFlightHours: string;
  limitFlightCycles: string;
  recurring: boolean;
};

const emptyForm: FormInput = {
  name: '',
  description: '',
  limitDays: '',
  limitFlightHours: '',
  limitFlightCycles: '',
  recurring: true,
};

type Props = {
  title: string;
  submitLabel: string;
  initial?: TaskDefinition | null;
  onClose: () => void;
  onSubmit: (input: CreateTaskDefinitionInput) => void;
};

export default function TaskDefinitionForm({
  title,
  submitLabel,
  initial,
  onClose,
  onSubmit,
}: Props) {
  const [form, setForm] = useState<FormInput>(emptyForm);

  useEffect(() => {
    if (initial) {
      setForm({
        name: initial.name,
        description: initial.description,
        limitDays: initial.limitDays != null ? String(initial.limitDays) : '',
        limitFlightHours: initial.limitFlightHours != null ? String(initial.limitFlightHours) : '',
        limitFlightCycles: initial.limitFlightCycles != null ? String(initial.limitFlightCycles) : '',
        recurring: initial.recurring,
      });
    } else {
      setForm(emptyForm);
    }
  }, [initial]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const limitDays = form.limitDays.trim() ? parseFloat(form.limitDays) : null;
    const limitFlightHours = form.limitFlightHours.trim() ? parseFloat(form.limitFlightHours) : null;
    const limitFlightCycles = form.limitFlightCycles.trim() ? parseFloat(form.limitFlightCycles) : null;
    onSubmit({
      name: form.name,
      description: form.description,
      limitDays: limitDays ?? null,
      limitFlightHours: limitFlightHours ?? null,
      limitFlightCycles: limitFlightCycles ?? null,
      recurring: form.recurring,
    });
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{title}</h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <form onSubmit={handleSubmit} className="modal-form">
          <label>
            Task name
            <input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
            />
          </label>
          <label>
            Description
            <textarea
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              rows={2}
            />
          </label>
          <p className="form-hint">Leave limit blank if not used for this task. Due when any limit is reached.</p>
          <div className="form-row">
            <label>
              Limit (days)
              <input
                type="number"
                min={0}
                step={1}
                placeholder="e.g. 365"
                value={form.limitDays}
                onChange={(e) => setForm((f) => ({ ...f, limitDays: e.target.value }))}
              />
            </label>
            <label>
              Limit (flight hours)
              <input
                type="number"
                min={0}
                step={1}
                placeholder="e.g. 500"
                value={form.limitFlightHours}
                onChange={(e) => setForm((f) => ({ ...f, limitFlightHours: e.target.value }))}
              />
            </label>
            <label>
              Limit (flight cycles)
              <input
                type="number"
                min={0}
                step={1}
                placeholder="e.g. 300"
                value={form.limitFlightCycles}
                onChange={(e) => setForm((f) => ({ ...f, limitFlightCycles: e.target.value }))}
              />
            </label>
          </div>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={form.recurring}
              onChange={(e) => setForm((f) => ({ ...f, recurring: e.target.checked }))}
            />
            Recurring task
          </label>
          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {submitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
