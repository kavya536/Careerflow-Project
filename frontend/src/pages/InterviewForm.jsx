import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { applicationApi, interviewApi } from '../api/client.js';
import FieldError from '../components/FieldError.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import {
  INTERVIEW_MODES,
  INTERVIEW_OUTCOMES,
  INTERVIEW_ROUNDS,
  INTERVIEW_STATUSES,
  label,
} from '../constants.js';

const blank = {
  applicationId: '',
  round: 'phone',
  mode: 'video',
  status: 'scheduled',
  outcome: 'pending',
  scheduledAt: '',
  interviewer: '',
  locationOrLink: '',
  feedback: '',
};

function toLocalInput(value) {
  if (!value) return '';
  const date = new Date(value);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function InterviewForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const [params] = useSearchParams();
  const { token } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ ...blank, applicationId: params.get('applicationId') || '' });
  const [applications, setApplications] = useState([]);
  const [error, setError] = useState('');
  const [errors, setErrors] = useState([]);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(!editing);

  useEffect(() => {
    applicationApi
      .list(token, { limit: 50, sort: 'updatedAt', order: 'desc' })
      .then((data) => setApplications(data.items))
      .catch((err) => setError(err.message));
  }, [token]);

  useEffect(() => {
    if (!editing) return;
    interviewApi
      .get(token, id)
      .then(({ interview }) => {
        setForm({
          applicationId: interview.application?.id || interview.application,
          round: interview.round,
          mode: interview.mode,
          status: interview.status,
          outcome: interview.outcome,
          scheduledAt: toLocalInput(interview.scheduledAt),
          interviewer: interview.interviewer || '',
          locationOrLink: interview.locationOrLink || '',
          feedback: interview.feedback || '',
        });
      })
      .catch((err) => setError(err.message))
      .finally(() => setReady(true));
  }, [editing, id, token]);

  function set(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function onSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setErrors([]);
    const payload = {
      ...form,
      scheduledAt: form.scheduledAt ? new Date(form.scheduledAt).toISOString() : '',
    };
    try {
      if (editing) {
        await interviewApi.update(token, id, payload);
      } else {
        await interviewApi.create(token, payload);
      }
      navigate('/interviews');
    } catch (err) {
      setError(err.message);
      setErrors(err.errors || []);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm('Delete this interview?')) return;
    try {
      await interviewApi.remove(token, id);
      navigate('/interviews');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form className="panel form" onSubmit={onSubmit}>
      <header className="page-head">
        <div>
          <p className="eyebrow">{editing ? 'Edit' : 'New'}</p>
          <h1>{editing ? 'Update interview' : 'Schedule interview'}</h1>
        </div>
        <Link to="/interviews">Cancel</Link>
      </header>
      {error ? <p className="banner error">{error}</p> : null}
      {!ready ? <p className="muted">Loading interview…</p> : null}

      <label hidden={!ready}>
        Application
        <select value={form.applicationId} onChange={(e) => set('applicationId', e.target.value)} required>
          <option value="">Select an application</option>
          {applications.map((item) => (
            <option key={item.id} value={item.id}>
              {item.company} — {item.role}
            </option>
          ))}
        </select>
        <FieldError errors={errors} name="applicationId" />
      </label>

      <div className="grid-2">
        <label>
          Round
          <select value={form.round} onChange={(e) => set('round', e.target.value)}>
            {INTERVIEW_ROUNDS.map((round) => (
              <option key={round} value={round}>
                {label(round)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Mode
          <select value={form.mode} onChange={(e) => set('mode', e.target.value)}>
            {INTERVIEW_MODES.map((mode) => (
              <option key={mode} value={mode}>
                {label(mode)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Status
          <select value={form.status} onChange={(e) => set('status', e.target.value)}>
            {INTERVIEW_STATUSES.map((status) => (
              <option key={status} value={status}>
                {label(status)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Outcome
          <select value={form.outcome} onChange={(e) => set('outcome', e.target.value)}>
            {INTERVIEW_OUTCOMES.map((outcome) => (
              <option key={outcome} value={outcome}>
                {label(outcome)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Scheduled at
          <input
            type="datetime-local"
            value={form.scheduledAt}
            onChange={(e) => set('scheduledAt', e.target.value)}
            required
          />
          <FieldError errors={errors} name="scheduledAt" />
        </label>
        <label>
          Interviewer
          <input value={form.interviewer} onChange={(e) => set('interviewer', e.target.value)} />
        </label>
      </div>
      <label>
        Location or meeting link
        <input value={form.locationOrLink} onChange={(e) => set('locationOrLink', e.target.value)} />
      </label>
      <label>
        Feedback
        <textarea rows={4} value={form.feedback} onChange={(e) => set('feedback', e.target.value)} />
      </label>
      <div className="actions">
        <button className="primary" disabled={busy} type="submit">
          {busy ? 'Saving…' : editing ? 'Save interview' : 'Create interview'}
        </button>
        {editing ? (
          <button type="button" className="danger" onClick={remove}>
            Delete
          </button>
        ) : null}
      </div>
    </form>
  );
}
