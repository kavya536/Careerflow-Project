import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { interviewApi } from '../api/client.js';
import StatusBadge from '../components/StatusBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { INTERVIEW_STATUSES, formatDate, label } from '../constants.js';

export default function Interviews() {
  const { token } = useAuth();
  const [status, setStatus] = useState('');
  const [upcoming, setUpcoming] = useState(false);
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const query = {};
    if (status) query.status = status;
    if (upcoming) query.upcoming = 'true';
    interviewApi
      .list(token, query)
      .then((data) => setItems(data.interviews))
      .catch((err) => setError(err.message));
  }, [token, status, upcoming]);

  return (
    <div>
      <header className="page-head">
        <div>
          <p className="eyebrow">Calendar</p>
          <h1>Interviews</h1>
        </div>
        <Link className="primary" to="/interviews/new">
          Schedule interview
        </Link>
      </header>

      <div className="filters panel">
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {INTERVIEW_STATUSES.map((value) => (
            <option key={value} value={value}>
              {label(value)}
            </option>
          ))}
        </select>
        <label className="checkbox">
          <input type="checkbox" checked={upcoming} onChange={(e) => setUpcoming(e.target.checked)} />
          Upcoming only
        </label>
      </div>

      {error ? <p className="banner error">{error}</p> : null}

      {items.length === 0 ? (
        <div className="panel empty">
          <h2>No interviews yet</h2>
          <p className="muted">Schedule one from an application or with the button above.</p>
        </div>
      ) : (
        <div className="table-wrap panel">
          <table>
            <thead>
              <tr>
                <th>When</th>
                <th>Company</th>
                <th>Round</th>
                <th>Mode</th>
                <th>Status</th>
                <th>Outcome</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>{formatDate(item.scheduledAt)}</td>
                  <td>
                    <Link to={`/interviews/${item.id}/edit`}>
                      {item.application?.company || 'Application'}
                    </Link>
                    <p className="muted">{item.application?.role}</p>
                  </td>
                  <td>{label(item.round)}</td>
                  <td>{label(item.mode)}</td>
                  <td>
                    <StatusBadge kind="interview" value={item.status} />
                  </td>
                  <td>{label(item.outcome)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
