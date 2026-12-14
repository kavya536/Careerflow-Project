import { label } from '../constants.js';

export default function StatusBadge({ value, kind = 'status' }) {
  return <span className={`badge badge-${kind} badge-${value}`}>{label(value)}</span>;
}
