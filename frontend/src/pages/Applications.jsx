import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { applicationApi } from '../api/client.js';
import StatusBadge from '../components/StatusBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { JOB_TYPES, SORTS, STATUSES, formatDate, formatMoney, label } from '../constants.js';

const emptyQuery = { search: '', status: '', jobType: '', sort: 'updatedAt', order: 'desc', page: 1 };

export default function Applications() {
  const { token } = useAuth();
  const [query, setQuery] = useState(emptyQuery);
  const [searchInput, setSearchInput] = useState('');
  const [data, setData] = useState({ items: [], total: 0, page: 1, limit: 20 });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const handle = setTimeout(() => {
      setQuery((current) =>
        current.search === searchInput ? current : { ...current, search: searchInput, page: 1 },
      );
    }, 300);
    return () => clearTimeout(handle);
  }, [searchInput]);

  useEffect(() => {
    const params = {};
    Object.entries(query).forEach(([key, value]) => {
      if (value) params[key] = value;
    });
    setBusy(true);
    applicationApi
      .list(token, params)
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setBusy(false));
  }, [token, query]);

  async function changeStatus(id, status) {
    try {
      await applicationApi.updateStatus(token, id, status);
      setQuery({ ...query });
    } catch (err) {
      setError(err.message);
    }
  }

  const pages = Math.max(1, Math.ceil(data.total / data.limit));

  return (
    <div>
      <header className="page-head">
        <div>
          <p className="eyebrow">Pipeline</p>
          <h1>Applications</h1>
        </div>
        <Link className="primary" to="/applications/new">
          Add application
        </Link>
      </header>

      <form className="filters panel" onSubmit={(e) => e.preventDefault()}>
        <input
          placeholder="Search company, role, location…"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <select value={query.status} onChange={(e) => setQuery({ ...query, status: e.target.value, page: 1 })}>
          <option value="">All statuses</option>
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {label(status)}
            </option>
          ))}
        </select>
        <select value={query.jobType} onChange={(e) => setQuery({ ...query, jobType: e.target.value, page: 1 })}>
          <option value="">All job types</option>
          {JOB_TYPES.map((type) => (
            <option key={type} value={type}>
              {label(type)}
            </option>
          ))}
        </select>
        <select value={query.sort} onChange={(e) => setQuery({ ...query, sort: e.target.value, page: 1 })}>
          {SORTS.map((sort) => (
            <option key={sort.value} value={sort.value}>
              {sort.label}
            </option>
          ))}
        </select>
        <select value={query.order} onChange={(e) => setQuery({ ...query, order: e.target.value, page: 1 })}>
          <option value="desc">Descending</option>
          <option value="asc">Ascending</option>
        </select>
      </form>

      {error ? <p className="banner error">{error}</p> : null}
      {busy ? <p className="muted">Updating list…</p> : null}

      {data.items.length === 0 ? (
        <div className="panel empty">
          <h2>No applications match</h2>
          <p className="muted">Add a role or clear the filters.</p>
        </div>
      ) : (
        <div className="card-grid">
          {data.items.map((item) => (
            <article className="panel app-card" key={item.id}>
              <div className="row-between">
                <Link to={`/applications/${item.id}`}>
                  <h2>{item.company}</h2>
                </Link>
                <StatusBadge value={item.status} />
              </div>
              <p className="role">{item.role}</p>
              <p className="muted">
                {[item.location, label(item.workMode), label(item.jobType)].filter(Boolean).join(' · ')}
              </p>
              {(item.salaryMin || item.salaryMax) && (
                <p>
                  {formatMoney(item.salaryMin)}
                  {item.salaryMin && item.salaryMax ? ' – ' : ''}
                  {formatMoney(item.salaryMax)}
                </p>
              )}
              <p className="muted">Applied {formatDate(item.appliedDate, { dateOnly: true })}</p>
              <label className="inline">
                Status
                <select value={item.status} onChange={(e) => changeStatus(item.id, e.target.value)}>
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {label(status)}
                    </option>
                  ))}
                </select>
              </label>
            </article>
          ))}
        </div>
      )}

      <div className="pager">
        <button type="button" disabled={query.page <= 1} onClick={() => setQuery({ ...query, page: query.page - 1 })}>
          Previous
        </button>
        <span>
          Page {data.page} of {pages} · {data.total} total
        </span>
        <button
          type="button"
          disabled={query.page >= pages}
          onClick={() => setQuery({ ...query, page: query.page + 1 })}
        >
          Next
        </button>
      </div>
    </div>
  );
}
