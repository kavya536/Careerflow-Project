import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../api/client.js';
import FieldError from '../components/FieldError.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Register() {
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [errors, setErrors] = useState([]);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setErrors([]);
    try {
      const data = await authApi.register(form);
      setSession(data.token, data.user);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message);
      setErrors(err.errors || []);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-copy">
        <p className="eyebrow">CareerFlow</p>
        <h1>Start tracking your search today.</h1>
        <p>Create an account to save applications, schedule interviews, and watch your pipeline.</p>
      </div>
      <form className="panel auth-card" onSubmit={onSubmit}>
        <h2>Create account</h2>
        {error ? <p className="banner error">{error}</p> : null}
        <label>
          Name
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            autoComplete="name"
            required
          />
        </label>
        <FieldError errors={errors} name="name" />
        <label>
          Email
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            autoComplete="email"
            required
          />
        </label>
        <FieldError errors={errors} name="email" />
        <label>
          Password
          <input
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            autoComplete="new-password"
            minLength={8}
            required
          />
        </label>
        <FieldError errors={errors} name="password" />
        <p className="hint">At least 8 characters.</p>
        <button className="primary" disabled={busy} type="submit">
          {busy ? 'Creating…' : 'Create account'}
        </button>
        <p className="muted">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </form>
    </div>
  );
}
