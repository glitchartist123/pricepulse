/** Shared number, currency and text helpers. */

export const inr = (v: number | null | undefined): string =>
  v === null || v === undefined || Number.isNaN(v)
    ? '—'
    : `₹${Math.round(v).toLocaleString('en-IN')}`;

export const pct = (v: number | null | undefined): string =>
  v === null || v === undefined ? '—' : `${Math.round(v)}%`;

export const eta = (mins: number | null | undefined): string => {
  if (mins === null || mins === undefined) return 'Not provided';
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h < 24) return m ? `${h} hr ${m} min` : `${h} hr`;
  const d = Math.floor(h / 24);
  return d === 1 ? '1 day' : `${d} days`;
};

export const when = (iso: string | null | undefined): string => {
  if (!iso) return 'Never';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Never';
  const diff = Date.now() - d.getTime();
  if (diff < 60_000) return 'Just now';
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} min ago`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} hr ago`;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const shortDate = (iso: string): string =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

export const titleise = (s: string): string =>
  s.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

/** Parse "under 60000", "below ₹1,000", "within 1000" into a number. */
export const parseBudget = (q: string): number | null => {
  const m = q.toLowerCase().match(/(?:under|below|within|upto|up to|less than|budget of|budget)\s*(?:rs\.?|inr|₹)?\s*([\d,]+(?:\.\d+)?)\s*(k|thousand|lakh)?/);
  if (!m) return null;
  let n = Number(m[1].replace(/,/g, ''));
  if (!Number.isFinite(n) || n <= 0) return null;
  const unit = m[2];
  if (unit === 'k' || unit === 'thousand') n *= 1000;
  if (unit === 'lakh') n *= 100000;
  return n;
};
