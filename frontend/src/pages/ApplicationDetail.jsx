import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { applicationApi, interviewApi } from '../api/client.js';
import StatusBadge from '../components/StatusBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDate, formatMoney, label } from '../constants.js';

export default function ApplicationDetail() {
  const { id } = useParams();
  const { token } = useAuth();
  const navigate = useNavigate();
  const [application, setApplication] = useState(null);
  const [interviews, setInterviews] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([applicationApi.get(token, id), interviewApi.list(token, { applicationId: id })])
      .then(([appRes, interviewRes]) => {
        setApplication(appRes.application);
        setInterviews(interviewRes.interviews);
      })
      .catch((err) => setError(err.message));
  }, [id, token]);

  async function remove() {
    if (!window.confirm('Delete this application and its interviews?')) return;
    try {
      await applicationApi.remove(token, id);
      navigate('/applications');
    } catch (err) {
      setError(err.message);
    }
  }

  if (error) return <p className="banner error">{error}</p>;
  if (!application) return <p className="muted">Loading application…</p>;

  return (
    <div>
      <header className="page-head">
        <div>
          <p className="eyebrow">{application.company}</p>
          <h1>{application.role}</h1>
        </div>
        <div className="actions">
          <Link className="primary" to={`/applications/${id}/edit`}>
            Edit
          </Link>
          <button type="button" className="danger" onClick={remove}>
            Delete
          </button>
        </div>
      </header>

      <section className="panel facts">
        <div>
          <span>Status</span>
          <StatusBadge value={application.status} />
        </div>
        <div>
          <span>Type</span>
          <p>{label(application.jobType)}</p>
        </div>
        <div>
          <span>Work mode</span>
          <p>{label(application.workMode)}</p>
        </div>
        <div>
          <span>Source</span>
          <p>{label(application.source)}</p>
        </div>
        <div>
          <span>Location</span>
          <p>{application.location || '—'}</p>
        </div>
        <div>
          <span>Applied</span>
          <p>{formatDate(application.appliedDate, { dateOnly: true })}</p>
        </div>
        <div>
          <span>Salary</span>
          <p>
            {application.salaryMin || application.salaryMax
              ? `${formatMoney(application.salaryMin)}${application.salaryMin && application.salaryMax ? ' – ' : ''}${formatMoney(application.salaryMax)}`
              : '—'}
          </p>
        </div>
        <div>
          <span>Job URL</span>
          <p>
            {application.jobUrl ? (
              <a href={application.jobUrl} target="_blank" rel="noreferrer">
                Open listing
              </a>
            ) : (
              '—'
            )}
          </p>
        </div>
      </section>

      {application.notes ? (
        <section className="panel">
          <h2>Notes</h2>
          <p className="notes">{application.notes}</p>
        </section>
      ) : null}

      <section className="panel">
        <div className="row-between">
          <h2>Interviews</h2>
          <Link to={`/interviews/new?applicationId=${id}`}>Schedule</Link>
        </div>
        {interviews.length === 0 ? (
          <p className="muted">No interviews for this role yet.</p>
        ) : (
          <ul className="stack-list">
            {interviews.map((item) => (
              <li key={item.id}>
                <Link to={`/interviews/${item.id}/edit`}>
                  {label(item.round)} · {label(item.mode)}
                </Link>
                <p className="muted">
                  {formatDate(item.scheduledAt)} · {label(item.status)} · {label(item.outcome)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
