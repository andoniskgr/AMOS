import { useEffect, useState } from 'react';
import { getThresholds, saveThresholds } from '../lib/nextDue';
import { DEFAULT_THRESHOLDS } from '../lib/dueLogic';
import './SettingsPage.css';

export default function SettingsPage() {
  const [dueSoonDays, setDueSoonDays] = useState(DEFAULT_THRESHOLDS.dueSoonDays);
  const [dueSoonHours, setDueSoonHours] = useState(DEFAULT_THRESHOLDS.dueSoonHours);
  const [dueSoonCycles, setDueSoonCycles] = useState(DEFAULT_THRESHOLDS.dueSoonCycles);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    getThresholds().then((t) => {
      setDueSoonDays(t.dueSoonDays);
      setDueSoonHours(t.dueSoonHours);
      setDueSoonCycles(t.dueSoonCycles);
      setLoading(false);
    });
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      await saveThresholds({
        dueSoonDays,
        dueSoonHours,
        dueSoonCycles,
      });
      setMessage('Settings saved.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="page-loading">Loading settings…</div>;

  return (
    <div className="settings-page">
      <h1>Settings</h1>
      <p className="settings-intro">
        Configure when a task is considered &quot;due soon&quot; for planning and alerts.
      </p>
      <form onSubmit={handleSubmit} className="settings-form">
        <label>
          Due soon – days remaining threshold
          <input
            type="number"
            min={0}
            step={1}
            value={dueSoonDays}
            onChange={(e) => setDueSoonDays(parseInt(e.target.value, 10) || 0)}
          />
          <span className="hint">Task is &quot;due soon&quot; when days remaining ≤ this value.</span>
        </label>
        <label>
          Due soon – flight hours remaining threshold
          <input
            type="number"
            min={0}
            step={1}
            value={dueSoonHours}
            onChange={(e) => setDueSoonHours(parseFloat(e.target.value) || 0)}
          />
          <span className="hint">Task is &quot;due soon&quot; when hours remaining ≤ this value.</span>
        </label>
        <label>
          Due soon – flight cycles remaining threshold
          <input
            type="number"
            min={0}
            step={1}
            value={dueSoonCycles}
            onChange={(e) => setDueSoonCycles(parseInt(e.target.value, 10) || 0)}
          />
          <span className="hint">Task is &quot;due soon&quot; when cycles remaining ≤ this value.</span>
        </label>
        {message && <div className="settings-message">{message}</div>}
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? 'Saving…' : 'Save'}
        </button>
      </form>
    </div>
  );
}
