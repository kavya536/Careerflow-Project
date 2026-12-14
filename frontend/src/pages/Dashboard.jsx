import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { dashboardApi } from '../api/client.js';
import StatusBadge from '../components/StatusBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { STATUSES, formatDate, label } from '../constants.js';

export default function Dashboard() {
  const { token } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    dashboardApi
      .get(token)
      .then(setData)
      .catch((err) => setError(err.message));
  }, [token]);

  if (error) return <p className="banner error">{error}</p>;
  if (!data) return <p className="muted">Loading dashboard…</p>;

  return (
    <div>
      <header className="page-head">
        <div>
          <p className="eyebrow">Overview</p>
          <h1>Your search at a glance</h1>
        </div>
        <Link className="primary" to="/applications/new">
          Add application
        </Link>
      </header>

      <section className="stats">
        <article>
          <p>Applications</p>
          <strong>{data.totals.applications}</strong>
        </article>
        <article>
          <p>Interviews logged</p>
          <strong>{data.totals.interviews}</strong>
        </article>
        <article>
          <p>Offers</p>
          <strong>{data.totals.offers}</strong>
        </article>
        <article>
          <p>Upcoming interviews</p>
          <strong>{data.totals.upcomingInterviews}</strong>
        </article>
      </section>

      <section className="split">
        <div className="panel">
          <h2>Pipeline</h2>
          <ul className="pipeline">
            {STATUSES.map((status) => {
              const count = data.byStatus[status] || 0;
              const max = Math.max(1, data.totals.applications);
              return (
                <li key={status}>
                  <span>{label(status)}</span>
                  <div className="bar" aria-hidden="true">
                    <span style={{ width: `${Math.round((count / max) * 100)}%` }} />
                  </div>
                  <strong>{count}</strong>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="panel">
          <div className="row-between">
            <h2>Upcoming interviews</h2>
            <Link to="/interviews">View all</Link>
          </div>
          {data.upcoming.length === 0 ? (
            <p className="muted">Nothing scheduled. Add an interview when a company replies.</p>
          ) : (
            <ul className="stack-list">
              {data.upcoming.map((item) => (
                <li key={item.id}>
                  <Link to={`/interviews/${item.id}/edit`}>
                    {item.application?.company} · {label(item.round)}
                  </Link>
                  <p className="muted">{formatDate(item.scheduledAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="panel">
        <div className="row-between">
          <h2>Recently updated</h2>
          <Link to="/applications">All applications</Link>
        </div>
        {data.recent.length === 0 ? (
          <p className="muted">No applications yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {data.recent.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <Link to={`/applications/${item.id}`}>{item.company}</Link>
                    </td>
                    <td>{item.role}</td>
                    <td>
                      <StatusBadge value={item.status} />
                    </td>
                    <td>{formatDate(item.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
