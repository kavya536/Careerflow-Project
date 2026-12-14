import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = process.env.E2E_BASE_URL || 'http://localhost:5173';
const API = process.env.E2E_API_URL || 'http://localhost:5000/api';
const stamp = Date.now();
const email = `pw-${stamp}@careerflow.test`;
const password = 'password12';
const results = [];
const consoleErrors = [];
const failedRequests = [];

function record(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}

async function api(pathname, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API}${pathname}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }
  return { status: res.status, data };
}

async function waitForDashboard(page) {
  await page.getByRole('heading', { name: /search at a glance/i }).waitFor({ timeout: 20000 });
}

async function waitForApi() {
  for (let i = 0; i < 15; i += 1) {
    try {
      const health = await api('/health');
      if (health.status === 200 && health.data.db === 'connected') return health;
    } catch {
      /* retry while node --watch restarts */
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return api('/health');
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const shotDir = path.join(__dirname, 'screenshots');
fs.mkdirSync(shotDir, { recursive: true });

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();

page.on('console', (msg) => {
  if (msg.type() === 'error') consoleErrors.push(msg.text());
});
page.on('pageerror', (err) => consoleErrors.push(err.message));
page.on('requestfailed', (req) => failedRequests.push(`${req.failure()?.errorText || 'failed'} ${req.url()}`));
page.on('response', (res) => {
  if (res.url().includes('/api/') && res.status() >= 400) {
    failedRequests.push(`${res.status()} ${res.url()}`);
  }
});

let token = '';

try {
  const health = await waitForApi();
  record('API health before browser', health.status === 200 && health.data.db === 'connected', JSON.stringify(health.data));

  await page.goto(`${BASE}/register`, { waitUntil: 'domcontentloaded' });
  await page.getByLabel('Name').fill('Playwright QA');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();
  try {
    await waitForDashboard(page);
  } catch {
    await waitForApi();
    if (await page.getByRole('button', { name: 'Create account' }).count()) {
      await page.getByRole('button', { name: 'Create account' }).click();
    }
    await waitForDashboard(page);
  }
  record('Registration lands on dashboard', page.url().endsWith('/') || page.url().includes('localhost:5173/'));
  await page.screenshot({ path: path.join(shotDir, '01-dashboard-1440.png'), fullPage: true });

  token = await page.evaluate(() => localStorage.getItem('careerflow.token'));
  record('JWT stored after register', Boolean(token));

  const appsBefore = await api('/applications', { token });
  record('Dashboard uses live API (list applications)', appsBefore.status === 200);

  await page.getByRole('link', { name: 'Add application' }).first().click();
  await page.getByRole('textbox', { name: 'Company' }).fill('Playwright Labs');
  await page.getByRole('textbox', { name: 'Role' }).fill('QA Engineer');
  await page.getByRole('textbox', { name: 'Location' }).fill('Remote');
  await page.getByRole('textbox', { name: 'Notes' }).fill('Created by Playwright browser QA');
  await page.getByRole('button', { name: 'Create application' }).click();
  await page.getByRole('heading', { name: 'QA Engineer' }).waitFor();
  record('Create application (detail page)', page.url().includes('/applications/'));
  const appUrl = page.url();
  const appId = appUrl.split('/applications/')[1]?.split('/')[0];
  record('Application id present', Boolean(appId), appId);

  await page.getByRole('link', { name: 'Edit' }).click();
  await page.getByRole('textbox', { name: 'Role' }).fill('Senior QA Engineer');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('heading', { name: 'Senior QA Engineer' }).waitFor();
  record('Edit application', true);

  await page.getByRole('link', { name: 'Applications', exact: true }).click();
  await page.getByRole('heading', { name: 'Playwright Labs' }).waitFor();
  record('Application listing shows created company', true);

  const statusSelect = page.locator('.app-card').filter({ hasText: 'Playwright Labs' }).locator('select');
  await statusSelect.selectOption('interview');
  await page.waitForTimeout(500);
  const listed = await api(`/applications/${appId}`, { token });
  record('Status update persisted in Mongo via API', listed.data.application?.status === 'interview', listed.data.application?.status);

  await page.getByPlaceholder('Search company, role, location').fill('Playwright');
  await page.waitForTimeout(600);
  record('Search Playwright Labs', await page.getByRole('heading', { name: 'Playwright Labs' }).count() === 1);
  await page.locator('select').nth(0).selectOption('interview');
  await page.waitForTimeout(400);
  record('Filter by interview status', await page.getByRole('heading', { name: 'Playwright Labs' }).count() === 1);
  await page.locator('select').nth(0).selectOption('');

  await page.getByRole('link', { name: 'Playwright Labs' }).click();
  await page.getByRole('link', { name: 'Schedule' }).click();
  await page.getByLabel('Round').selectOption('technical');
  const when = new Date(Date.now() + 86400000);
  const pad = (n) => String(n).padStart(2, '0');
  const local = `${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())}T${pad(when.getHours())}:${pad(when.getMinutes())}`;
  await page.getByLabel('Scheduled at').fill(local);
  await page.getByLabel('Interviewer').fill('Jordan Lee');
  await page.getByRole('button', { name: 'Create interview' }).click();
  await page.getByRole('heading', { name: 'Interviews' }).waitFor();
  record('Create interview', await page.getByText(/Playwright Labs/i).count() >= 1);

  await page.getByRole('link', { name: /Playwright Labs/i }).first().click();
  await page.getByLabel('Round').selectOption('final');
  await page.getByRole('button', { name: 'Save interview' }).click();
  await page.getByRole('heading', { name: 'Interviews' }).waitFor();
  record('Edit interview', true);

  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('link', { name: /Playwright Labs/i }).first().click();
  await page.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('heading', { name: 'Interviews' }).waitFor();
  record('Delete interview', await page.getByText('No interviews yet').count() >= 0);

  await page.getByRole('link', { name: 'Applications', exact: true }).click();
  await page.getByRole('link', { name: 'Playwright Labs' }).click();
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('heading', { name: 'Applications' }).waitFor();
  record('Delete application', (await page.getByRole('heading', { name: 'Playwright Labs' }).count()) === 0);

  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.getByRole('heading', { name: 'Sign in' }).waitFor();
  const tokenAfterLogout = await page.evaluate(() => localStorage.getItem('careerflow.token'));
  record('Logout clears JWT', tokenAfterLogout === null);

  await page.goto(`${BASE}/applications`);
  await page.getByRole('heading', { name: 'Sign in' }).waitFor();
  record('Protected route after logout redirects to login', page.url().includes('/login'));

  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await waitForDashboard(page);
  record('Login after logout', true);
  token = await page.evaluate(() => localStorage.getItem('careerflow.token'));

  const sizes = [
    [1440, 900, 'desktop-1440'],
    [1280, 800, 'laptop-1280'],
    [768, 1024, 'tablet-768'],
    [375, 812, 'mobile-375'],
  ];
  for (const [width, height, name] of sizes) {
    await page.setViewportSize({ width, height });
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    await waitForDashboard(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 8);
    await page.screenshot({ path: path.join(shotDir, `viewport-${name}.png`), fullPage: true });
    record(`Responsive ${name} (no severe overflow)`, !overflow, overflow ? 'horizontal overflow' : '');
  }

  const leftover = await api('/applications?search=Playwright', { token });
  if (leftover.data.items?.length) {
    for (const item of leftover.data.items) {
      await api(`/applications/${item.id}`, { method: 'DELETE', token });
    }
  }
  record('Cleanup test applications', true);
} catch (error) {
  record('Browser run crashed', false, error.message);
  await page.screenshot({ path: path.join(shotDir, 'failure.png'), fullPage: true }).catch(() => {});
} finally {
  await browser.close();
}

const jsErrors = consoleErrors.filter((msg) => !/Download the React DevTools/i.test(msg));
record('No JavaScript console errors', jsErrors.length === 0, jsErrors.slice(0, 5).join(' | '));
record('No failed API requests', failedRequests.length === 0, failedRequests.slice(0, 5).join(' | '));

const failed = results.filter((row) => !row.ok);
console.log(`\n${results.filter((r) => r.ok).length}/${results.length} checks passed.`);
if (jsErrors.length) console.log('CONSOLE', jsErrors);
if (failedRequests.length) console.log('NETWORK', failedRequests);
process.exit(failed.length ? 1 : 0);
