export const STATUSES = [
  'wishlist',
  'applied',
  'screening',
  'interview',
  'offer',
  'rejected',
  'withdrawn',
];

export const JOB_TYPES = ['full-time', 'part-time', 'contract', 'internship'];
export const WORK_MODES = ['remote', 'hybrid', 'onsite'];
export const SOURCES = ['linkedin', 'company-site', 'referral', 'job-board', 'other'];
export const INTERVIEW_ROUNDS = ['phone', 'technical', 'hiring-manager', 'onsite', 'final'];
export const INTERVIEW_MODES = ['video', 'phone', 'onsite'];
export const INTERVIEW_STATUSES = ['scheduled', 'completed', 'cancelled'];
export const INTERVIEW_OUTCOMES = ['pending', 'passed', 'failed'];

export const SORTS = [
  { value: 'updatedAt', label: 'Recently updated' },
  { value: 'appliedDate', label: 'Applied date' },
  { value: 'company', label: 'Company' },
  { value: 'role', label: 'Role' },
  { value: 'status', label: 'Status' },
  { value: 'salaryMin', label: 'Salary' },
  { value: 'createdAt', label: 'Created' },
];

export function label(value) {
  return String(value || '')
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function formatDate(value, { dateOnly = false } = {}) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  if (dateOnly) {
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatMoney(value) {
  if (value == null || value === '') return '';
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(Number(value));
}
