/**
 * Live QA against the running API and Docker MongoDB.
 * Does not print secrets. Exit 0 only if all checks pass.
 */
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

const API = process.env.API_URL || 'http://localhost:5000/api';
const URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/careerflow';
const email = `qa-${Date.now()}@careerflow.test`;
const password = 'password12';
const results = [];

function record(name, ok, detail = '') {
  results.push({ name, ok, detail });
  const mark = ok ? 'PASS' : 'FAIL';
  console.log(`${mark}  ${name}${detail ? ` — ${detail}` : ''}`);
}

async function req(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { raw: text };
    }
  }
  return { status: res.status, data };
}

try {
  const health = await req('/health');
  record('Health connected', health.status === 200 && health.data.db === 'connected', JSON.stringify(health.data));

  const badJson = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{not-json',
  });
  record('Invalid JSON body', badJson.status === 400);

  const invalidReg = await req('/auth/register', {
    method: 'POST',
    body: { name: '', email: 'nope', password: 'x' },
  });
  record('Register validation', invalidReg.status === 400);

  const registered = await req('/auth/register', {
    method: 'POST',
    body: { name: 'QA User', email, password },
  });
  record('Register', registered.status === 201 && Boolean(registered.data.token));
  const token = registered.data.token;
  record('Register does not return password', registered.data.user?.password === undefined);

  const dup = await req('/auth/register', {
    method: 'POST',
    body: { name: 'QA User', email, password },
  });
  record('Duplicate email', dup.status === 409);

  const badPass = await req('/auth/login', {
    method: 'POST',
    body: { email, password: 'wrong-password' },
  });
  record('Wrong password', badPass.status === 401 && badPass.data.message === 'Invalid email or password');

  const login = await req('/auth/login', { method: 'POST', body: { email, password } });
  record('Login', login.status === 200 && Boolean(login.data.token));

  const meMissing = await req('/auth/me');
  record('Missing JWT', meMissing.status === 401);

  const meBad = await req('/auth/me', { token: 'not-a-jwt' });
  record('Invalid JWT', meBad.status === 401);

  const me = await req('/auth/me', { token });
  record('Get current user', me.status === 200 && me.data.user?.email === email);

  await mongoose.connect(URI);
  const users = mongoose.connection.collection('users');
  const apps = mongoose.connection.collection('applications');
  const interviews = mongoose.connection.collection('interviews');

  const storedUser = await users.findOne({ email });
  record('User stored in MongoDB', Boolean(storedUser), storedUser ? `id=${storedUser._id}` : 'missing');
  record(
    'Password hashed (bcrypt)',
    typeof storedUser?.password === 'string' &&
      /^\$2[aby]\$/.test(storedUser.password) &&
      storedUser.password !== password,
  );

  const created = await req('/applications', {
    method: 'POST',
    token,
    body: {
      company: 'Harbor Analytics',
      role: 'Full Stack Engineer',
      location: 'Hyderabad',
      status: 'applied',
      jobType: 'full-time',
      workMode: 'hybrid',
      source: 'linkedin',
      notes: 'QA persistence check',
    },
  });
  record('Create application', created.status === 201);
  const appId = created.data.application?.id;

  const listed = await req('/applications', { token });
  record('List applications', listed.status === 200 && listed.data.total >= 1);

  const one = await req(`/applications/${appId}`, { token });
  record('Get application', one.status === 200 && one.data.application?.company === 'Harbor Analytics');

  const updated = await req(`/applications/${appId}`, {
    method: 'PUT',
    token,
    body: {
      company: 'Harbor Analytics',
      role: 'Staff Engineer',
      location: 'Hyderabad',
      status: 'screening',
      jobType: 'full-time',
      workMode: 'hybrid',
      source: 'linkedin',
    },
  });
  record('Update application', updated.status === 200 && updated.data.application?.role === 'Staff Engineer');

  const patched = await req(`/applications/${appId}/status`, {
    method: 'PATCH',
    token,
    body: { status: 'interview' },
  });
  record('Patch application status', patched.status === 200 && patched.data.application?.status === 'interview');

  const extra = await req('/applications', {
    method: 'POST',
    token,
    body: { company: 'Zephyr Bank', role: 'Backend Engineer', status: 'wishlist', jobType: 'contract' },
  });
  record('Create second application', extra.status === 201);

  const searchCompany = await req(`/applications?search=${encodeURIComponent('Harbor')}`, { token });
  record('Search company', searchCompany.data.total === 1 && searchCompany.data.items?.[0]?.company === 'Harbor Analytics');

  const searchRole = await req(`/applications?search=${encodeURIComponent('Backend')}`, { token });
  record('Search job title', searchRole.data.total === 1 && searchRole.data.items?.[0]?.role === 'Backend Engineer');

  const filtered = await req('/applications?status=wishlist', { token });
  record('Filter status', filtered.data.total === 1 && filtered.data.items?.[0]?.status === 'wishlist');

  const sorted = await req('/applications?sort=company&order=asc', { token });
  record(
    'Sort company asc',
    sorted.data.items?.[0]?.company === 'Harbor Analytics' && sorted.data.items?.[1]?.company === 'Zephyr Bank',
  );

  const paged = await req('/applications?limit=1&page=2&sort=company&order=asc', { token });
  record('Pagination', paged.data.page === 2 && paged.data.items?.length === 1 && paged.data.total === 2);

  const injection = await req(`/applications?search=${encodeURIComponent('{"$gt":""}')}`, { token });
  record('Search does not treat operator JSON as query', injection.status === 200 && injection.data.total === 0);

  const when = new Date(Date.now() + 86_400_000).toISOString();
  const iv = await req('/interviews', {
    method: 'POST',
    token,
    body: {
      applicationId: appId,
      round: 'technical',
      mode: 'video',
      status: 'scheduled',
      scheduledAt: when,
      interviewer: 'Alex Chen',
    },
  });
  record('Create interview', iv.status === 201);
  const ivId = iv.data.interview?.id;

  const ivList = await req('/interviews?upcoming=true', { token });
  record('List upcoming interviews', ivList.status === 200 && ivList.data.interviews?.length >= 1);

  const ivUpdate = await req(`/interviews/${ivId}`, {
    method: 'PUT',
    token,
    body: {
      applicationId: appId,
      round: 'hiring-manager',
      mode: 'phone',
      status: 'scheduled',
      outcome: 'pending',
      scheduledAt: when,
    },
  });
  record('Update interview', ivUpdate.status === 200 && ivUpdate.data.interview?.round === 'hiring-manager');

  const dash = await req('/dashboard', { token });
  const appCount = await apps.countDocuments({ user: storedUser._id });
  const ivCount = await interviews.countDocuments({ user: storedUser._id });
  const offerCount = await apps.countDocuments({ user: storedUser._id, status: 'offer' });
  record(
    'Dashboard matches MongoDB counts',
    dash.status === 200 &&
      dash.data.totals.applications === appCount &&
      dash.data.totals.interviews === ivCount &&
      dash.data.totals.offers === offerCount,
    `api apps=${dash.data.totals.applications} db apps=${appCount}; api iv=${dash.data.totals.interviews} db iv=${ivCount}`,
  );
  record('Dashboard pipeline includes interview status', (dash.data.byStatus?.interview || 0) >= 1);
  record('Dashboard recent applications', Array.isArray(dash.data.recent) && dash.data.recent.length >= 1);
  record('Dashboard upcoming interviews', Array.isArray(dash.data.upcoming) && dash.data.upcoming.length >= 1);

  const other = await req('/auth/register', {
    method: 'POST',
    body: { name: 'Other', email: `other-${Date.now()}@careerflow.test`, password },
  });
  const otherToken = other.data.token;
  const steal = await req(`/applications/${appId}`, { token: otherToken });
  record('Other user cannot read application', steal.status === 404);
  const stealIv = await req(`/interviews/${ivId}`, { method: 'DELETE', token: otherToken });
  record('Other user cannot delete interview', stealIv.status === 404);

  const dbApp = await apps.findOne({ _id: new mongoose.Types.ObjectId(appId) });
  record('Application stored in MongoDB', dbApp?.role === 'Staff Engineer' && dbApp?.status === 'interview');
  const dbIv = await interviews.findOne({ _id: new mongoose.Types.ObjectId(ivId) });
  record('Interview stored in MongoDB', dbIv?.round === 'hiring-manager');

  const delIv = await req(`/interviews/${ivId}`, { method: 'DELETE', token });
  record('Delete interview', delIv.status === 204);
  const goneIv = await interviews.findOne({ _id: new mongoose.Types.ObjectId(ivId) });
  record('Interview removed from MongoDB', goneIv == null);

  const extraId = extra.data.application?.id;
  const delApp = await req(`/applications/${extraId}`, { method: 'DELETE', token });
  record('Delete application', delApp.status === 204);

  await mongoose.disconnect();

  const failed = results.filter((row) => !row.ok);
  if (failed.length) {
    console.error(`\n${failed.length} live checks failed.`);
    process.exit(1);
  }
  console.log(`\nAll ${results.length} live checks passed.`);
  console.log(`PERSIST_EMAIL=${email}`);
  console.log(`PERSIST_APP_ID=${appId}`);
} catch (error) {
  console.error('Live QA crashed:', error);
  try {
    await mongoose.disconnect();
  } catch {
    /* ignore */
  }
  process.exit(1);
}
