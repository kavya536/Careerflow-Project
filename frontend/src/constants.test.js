import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatDate, formatMoney, label } from './constants.js';

describe('display helpers', () => {
  it('title-cases hyphenated enums', () => {
    assert.equal(label('hiring-manager'), 'Hiring Manager');
    assert.equal(label('full-time'), 'Full Time');
  });

  it('formats salary numbers', () => {
    assert.equal(formatMoney(1200000).replace(/,/g, ''), '1200000');
    assert.equal(formatMoney(null), '');
  });

  it('formats calendar dates without throwing', () => {
    const text = formatDate('2026-12-13T12:00:00.000Z', { dateOnly: true });
    assert.match(text, /2026/);
  });
});
