import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { applicationApi } from '../api/client.js';
import FieldError from '../components/FieldError.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { JOB_TYPES, SOURCES, STATUSES, WORK_MODES, label } from '../constants.js';

const blank = {
  company: '',
  role: '',
  location: '',
  jobType: 'full-time',
  status: 'applied',
  workMode: 'remote',
  source: 'other',
  salaryMin: '',
  salaryMax: '',
  jobUrl: '',
  notes: '',
  appliedDate: new Date().toISOString().slice(0, 10),
};

export default function ApplicationForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const { token } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(blank);
  const [error, setError] = useState('');
  const [errors, setErrors] = useState([]);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(!editing);

  useEffect(() => {
    if (!editing) return;
    applicationApi
      .get(token, id)
      .then(({ application }) => {
        setForm({
          ...blank,
          ...application,
          salaryMin: application.salaryMin ?? '',
          salaryMax: application.salaryMax ?? '',
          appliedDate: application.appliedDate ? application.appliedDate.slice(0, 10) : '',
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
      salaryMin: form.salaryMin === '' ? null : Number(form.salaryMin),
      salaryMax: form.salaryMax === '' ? null : Number(form.salaryMax),
      appliedDate: form.appliedDate ? new Date(`${form.appliedDate}T12:00:00`).toISOString() : undefined,
    };
    try {
      if (editing) {
        await applicationApi.update(token, id, payload);
        navigate(`/applications/${id}`);
      } else {
        const created = await applicationApi.create(token, payload);
        navigate(`/applications/${created.application.id}`);
      }
    } catch (err) {
      setError(err.message);
      setErrors(err.errors || []);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="panel form" onSubmit={onSubmit}>
      <header className="page-head">
        <div>
          <p className="eyebrow">{editing ? 'Edit' : 'New'}</p>
          <h1>{editing ? 'Update application' : 'Add application'}</h1>
        </div>
        {editing ? <Link to={`/applications/${id}`}>Cancel</Link> : <Link to="/applications">Cancel</Link>}
      </header>
      {error ? <p className="banner error">{error}</p> : null}
      {!ready ? <p className="muted">Loading application…</p> : null}

      <div className="grid-2" hidden={!ready}>
        <label>
          Company
          <input value={form.company} onChange={(e) => set('company', e.target.value)} required />
          <FieldError errors={errors} name="company" />
        </label>
        <label>
          Role
          <input value={form.role} onChange={(e) => set('role', e.target.value)} required />
          <FieldError errors={errors} name="role" />
        </label>
        <label>
          Location
          <input value={form.location} onChange={(e) => set('location', e.target.value)} />
        </label>
        <label>
          Applied date
          <input type="date" value={form.appliedDate} onChange={(e) => set('appliedDate', e.target.value)} />
        </label>
        <label>
          Status
          <select value={form.status} onChange={(e) => set('status', e.target.value)}>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {label(status)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Job type
          <select value={form.jobType} onChange={(e) => set('jobType', e.target.value)}>
            {JOB_TYPES.map((type) => (
              <option key={type} value={type}>
                {label(type)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Work mode
          <select value={form.workMode} onChange={(e) => set('workMode', e.target.value)}>
            {WORK_MODES.map((mode) => (
              <option key={mode} value={mode}>
                {label(mode)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Source
          <select value={form.source} onChange={(e) => set('source', e.target.value)}>
            {SOURCES.map((source) => (
              <option key={source} value={source}>
                {label(source)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Salary min
          <input type="number" min="0" value={form.salaryMin} onChange={(e) => set('salaryMin', e.target.value)} />
        </label>
        <label>
          Salary max
          <input type="number" min="0" value={form.salaryMax} onChange={(e) => set('salaryMax', e.target.value)} />
        </label>
      </div>
      <label>
        Job URL
        <input value={form.jobUrl} onChange={(e) => set('jobUrl', e.target.value)} placeholder="https://" />
        <FieldError errors={errors} name="jobUrl" />
      </label>
      <label>
        Notes
        <textarea rows={5} value={form.notes} onChange={(e) => set('notes', e.target.value)} />
      </label>
      <button className="primary" disabled={busy || !ready} type="submit">
        {busy ? 'Saving…' : editing ? 'Save changes' : 'Create application'}
      </button>
    </form>
  );
}
