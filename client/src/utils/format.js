export const SALON_NAME = import.meta.env.VITE_SALON_NAME || 'Your Salon Name';

export const inr = (n) => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');

export const todayLocal = () => {
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
};

export const formatIncentiveRate = (type, value) => {
  if (type === 'none') return '—';
  if (type === 'pct') return `${value}%`;
  return `${inr(value)} flat/bill`;
};

export function getPeriodRange(mode, day) {
  const month = day.slice(0, 7);
  if (mode === 'day') return [day, day];
  if (mode === 'month') return [`${month}-01`, `${month}-31`];
  const d = new Date(`${day}T00:00:00Z`);
  const k = (d.getUTCDay() + 6) % 7;
  const a = new Date(d.getTime() - k * 864e5);
  const b = new Date(a.getTime() + 6 * 864e5);
  return [a.toISOString().slice(0, 10), b.toISOString().slice(0, 10)];
}
