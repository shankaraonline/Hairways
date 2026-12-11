export function getServerToday() {
  const tz = process.env.SALON_TZ || 'Asia/Kolkata';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function computeIncentive(billAmount, incentiveType, incentiveValue) {
  const bill = Number(billAmount) || 0;
  const val = Number(incentiveValue) || 0;
  if (incentiveType === 'none' || bill <= 0) return 0;
  if (incentiveType === 'pct') return Math.round((bill * val) / 100);
  // 'flat' incentive per bill
  return Math.round(val);
}

export const DEFAULT_ROLES = ['Haircut', 'Stylist', 'Beard Shaving', 'Facial & Spa', 'Hair Color'];
