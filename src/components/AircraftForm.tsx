import { useState, useEffect } from 'react';
import type { Aircraft } from '../types';
import type { CreateAircraftInput } from '../lib/aircraft';
import './AircraftForm.css';

type AircraftFormInput = {
  registration: string;
  type: string;
  serialNumber: string;
  currentFlightHours: string;
  currentFlightCycles: string;
  introductionDate: string;
};

const emptyForm: AircraftFormInput = {
  registration: '',
  type: '',
  serialNumber: '',
  currentFlightHours: '0',
  currentFlightCycles: '0',
  introductionDate: '',
};

type Props = {
  title: string;
  submitLabel: string;
  initial?: Aircraft | null;
  onClose: () => void;
  onSubmit: (input: CreateAircraftInput) => void;
};

export default function AircraftForm({
  title,
  submitLabel,
  initial,
  onClose,
  onSubmit,
}: Props) {
  const [form, setForm] = useState<AircraftFormInput>(emptyForm);

  useEffect(() => {
    if (initial) {
      setForm({
        registration: initial.registration,
        type: initial.type,
        serialNumber: initial.serialNumber,
        currentFlightHours: String(initial.currentFlightHours),
        currentFlightCycles: String(initial.currentFlightCycles),
        introductionDate: initial.introductionDate
          ? new Date(initial.introductionDate.toMillis()).toISOString().slice(0, 10)
          : '',
      });
    } else {
      setForm(emptyForm);
    }
  }, [initial]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const fh = parseFloat(form.currentFlightHours) || 0;
    const fc = parseFloat(form.currentFlightCycles) || 0;
    const intro = form.introductionDate
      ? new Date(form.introductionDate)
      : null;
    if (initial) {
      onSubmit({
        registration: form.registration,
        type: form.type,
        serialNumber: form.serialNumber,
        currentFlightHours: fh,
        currentFlightCycles: fc,
        introductionDate: intro || undefined,
      });
    } else {
      onSubmit({
        registration: form.registration,
        type: form.type,
        serialNumber: form.serialNumber,
        currentFlightHours: fh,
        currentFlightCycles: fc,
        introductionDate: intro ?? undefined,
      });
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{title}</h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <form onSubmit={handleSubmit} className="modal-form">
          <label>
            Registration
            <input
              value={form.registration}
              onChange={(e) => setForm((f) => ({ ...f, registration: e.target.value }))}
              required
            />
          </label>
          <label>
            Type
            <input
              value={form.type}
              onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
              required
            />
          </label>
          <label>
            Serial number
            <input
              value={form.serialNumber}
              onChange={(e) => setForm((f) => ({ ...f, serialNumber: e.target.value }))}
            />
          </label>
          <label>
            Current flight hours
            <input
              type="number"
              min={0}
              step={0.1}
              value={form.currentFlightHours}
              onChange={(e) => setForm((f) => ({ ...f, currentFlightHours: e.target.value }))}
            />
          </label>
          <label>
            Current flight cycles
            <input
              type="number"
              min={0}
              step={1}
              value={form.currentFlightCycles}
              onChange={(e) => setForm((f) => ({ ...f, currentFlightCycles: e.target.value }))}
            />
          </label>
          <label>
            Introduction date
            <input
              type="date"
              value={form.introductionDate}
              onChange={(e) => setForm((f) => ({ ...f, introductionDate: e.target.value }))}
            />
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
