import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { User } from '../src/models/User.js';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'careerflow-test-secret-key';
process.env.JWT_EXPIRES_IN = '1h';

const { app } = await import('../src/app.js');

let mongo;
let token;
let applicationId;
let interviewId;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri('careerflow-test'));
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('CareerFlow API', () => {
  it('rejects health when the database is connected as ok', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
  });

  it('validates registration', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: '',
      email: 'not-an-email',
      password: 'short',
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.message, 'Validation failed');
  });

  it('registers a user and returns a JWT', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Kavya',
      email: 'kavya@example.com',
      password: 'password12',
    });
    assert.equal(res.status, 201);
    assert.ok(res.body.token);
    assert.equal(res.body.user.email, 'kavya@example.com');
    assert.equal(res.body.user.password, undefined);
    token = res.body.token;

    const stored = await User.findOne({ email: 'kavya@example.com' }).select('+password');
    assert.ok(stored);
    assert.match(stored.password, /^\$2[aby]\$/);
    assert.notEqual(stored.password, 'password12');
  });

  it('rejects missing and invalid JWTs', async () => {
    const missing = await request(app).get('/api/auth/me');
    assert.equal(missing.status, 401);

    const malformed = await request(app).get('/api/auth/me').set('Authorization', 'Bearer not-a-jwt');
    assert.equal(malformed.status, 401);

    const emptyBearer = await request(app).get('/api/auth/me').set('Authorization', 'Bearer ');
    assert.equal(emptyBearer.status, 401);
  });

  it('rejects duplicate emails', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Kavya',
      email: 'kavya@example.com',
      password: 'password12',
    });
    assert.equal(res.status, 409);
  });

  it('logs in with the same credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'kavya@example.com',
      password: 'password12',
    });
    assert.equal(res.status, 200);
    assert.ok(res.body.token);
  });

  it('rejects a wrong password without leaking which field failed', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'kavya@example.com',
      password: 'wrong-password',
    });
    assert.equal(res.status, 401);
    assert.equal(res.body.message, 'Invalid email or password');
  });

  it('requires auth for protected routes', async () => {
    const res = await request(app).get('/api/applications');
    assert.equal(res.status, 401);
  });

  it('returns the current user', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.user.email, 'kavya@example.com');
  });

  it('creates a job application', async () => {
    const res = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        company: 'Northwind Labs',
        role: 'Frontend Engineer',
        location: 'Bengaluru',
        jobType: 'full-time',
        status: 'applied',
        workMode: 'hybrid',
        source: 'linkedin',
        salaryMin: 1200000,
        salaryMax: 1800000,
        jobUrl: 'https://jobs.example.com/frontend',
        notes: 'Referred by a former teammate',
      });
    assert.equal(res.status, 201);
    assert.equal(res.body.application.company, 'Northwind Labs');
    applicationId = res.body.application.id;
    assert.ok(applicationId);
  });

  it('rejects salary ranges that do not make sense', async () => {
    const res = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        company: 'Broken Range',
        role: 'Engineer',
        salaryMin: 2000000,
        salaryMax: 1000000,
      });
    assert.equal(res.status, 400);
  });

  it('lists, searches, filters and sorts applications', async () => {
    await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({ company: 'Acme Health', role: 'Backend Engineer', status: 'wishlist', jobType: 'contract' });

    const search = await request(app)
      .get('/api/applications')
      .query({ search: 'Northwind' })
      .set('Authorization', `Bearer ${token}`);
    assert.equal(search.status, 200);
    assert.equal(search.body.total, 1);
    assert.equal(search.body.items[0].company, 'Northwind Labs');

    const filtered = await request(app)
      .get('/api/applications')
      .query({ status: 'wishlist', sort: 'company', order: 'asc' })
      .set('Authorization', `Bearer ${token}`);
    assert.equal(filtered.body.total, 1);
    assert.equal(filtered.body.items[0].company, 'Acme Health');

    const byRole = await request(app)
      .get('/api/applications')
      .query({ search: 'Backend' })
      .set('Authorization', `Bearer ${token}`);
    assert.equal(byRole.body.total, 1);
    assert.equal(byRole.body.items[0].role, 'Backend Engineer');

    const page = await request(app)
      .get('/api/applications')
      .query({ limit: 1, page: 2, sort: 'company', order: 'asc' })
      .set('Authorization', `Bearer ${token}`);
    assert.equal(page.status, 200);
    assert.equal(page.body.limit, 1);
    assert.equal(page.body.page, 2);
    assert.equal(page.body.total, 2);
    assert.equal(page.body.items.length, 1);
  });

  it('updates and reads a single application', async () => {
    const updated = await request(app)
      .put(`/api/applications/${applicationId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        company: 'Northwind Labs',
        role: 'Senior Frontend Engineer',
        location: 'Bengaluru',
        jobType: 'full-time',
        status: 'screening',
        workMode: 'hybrid',
        source: 'linkedin',
      });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.application.role, 'Senior Frontend Engineer');

    const patch = await request(app)
      .patch(`/api/applications/${applicationId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'interview' });
    assert.equal(patch.body.application.status, 'interview');

    const one = await request(app)
      .get(`/api/applications/${applicationId}`)
      .set('Authorization', `Bearer ${token}`);
    assert.equal(one.body.application.status, 'interview');
  });

  it('creates and lists interviews for an application', async () => {
    const when = new Date(Date.now() + 86_400_000).toISOString();
    const created = await request(app)
      .post('/api/interviews')
      .set('Authorization', `Bearer ${token}`)
      .send({
        applicationId,
        round: 'technical',
        mode: 'video',
        status: 'scheduled',
        scheduledAt: when,
        interviewer: 'Priya Nair',
        locationOrLink: 'https://meet.example.com/northwind',
      });
    assert.equal(created.status, 201);
    assert.equal(created.body.interview.round, 'technical');
    interviewId = created.body.interview.id;

    const list = await request(app)
      .get('/api/interviews')
      .query({ upcoming: 'true' })
      .set('Authorization', `Bearer ${token}`);
    assert.equal(list.status, 200);
    assert.equal(list.body.interviews.length, 1);
  });

  it('updates interview feedback and outcome', async () => {
    const res = await request(app)
      .put(`/api/interviews/${interviewId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        applicationId,
        round: 'technical',
        mode: 'video',
        status: 'completed',
        outcome: 'passed',
        scheduledAt: new Date().toISOString(),
        feedback: 'Strong React fundamentals.',
      });
    assert.equal(res.status, 200);
    assert.equal(res.body.interview.outcome, 'passed');
  });

  it('returns dashboard totals from live data', async () => {
    const res = await request(app).get('/api/dashboard').set('Authorization', `Bearer ${token}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.totals.applications, 2);
    assert.equal(res.body.totals.interviews, 1);
    assert.ok(res.body.byStatus.interview >= 1);
  });

  it('does not let another user read or mutate records', async () => {
    const other = await request(app).post('/api/auth/register').send({
      name: 'Other',
      email: 'other@example.com',
      password: 'password12',
    });
    const otherToken = other.body.token;

    const read = await request(app)
      .get(`/api/applications/${applicationId}`)
      .set('Authorization', `Bearer ${otherToken}`);
    assert.equal(read.status, 404);

    const del = await request(app)
      .delete(`/api/interviews/${interviewId}`)
      .set('Authorization', `Bearer ${otherToken}`);
    assert.equal(del.status, 404);
  });

  it('deletes an application and its interviews', async () => {
    const res = await request(app)
      .delete(`/api/applications/${applicationId}`)
      .set('Authorization', `Bearer ${token}`);
    assert.equal(res.status, 204);

    const missing = await request(app)
      .get(`/api/applications/${applicationId}`)
      .set('Authorization', `Bearer ${token}`);
    assert.equal(missing.status, 404);

    const interviews = await request(app).get('/api/interviews').set('Authorization', `Bearer ${token}`);
    assert.equal(interviews.body.interviews.length, 0);
  });

  it('returns 404 for unknown API routes', async () => {
    const res = await request(app).get('/api/does-not-exist').set('Authorization', `Bearer ${token}`);
    assert.equal(res.status, 404);
  });
});
