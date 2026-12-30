import { t } from '@/i18n';

const WEEKDAY_KEYS = [
  'weekday.0',
  'weekday.1',
  'weekday.2',
  'weekday.3',
  'weekday.4',
  'weekday.5',
  'weekday.6',
] as const;

export function formatCurrency(amount: number): string {
  const abs = Math.abs(amount).toLocaleString('en-US');
  return amount < 0 ? `-$${abs}` : `$${abs}`;
}

const MAX_AMOUNT_DIGITS = 12;

export function formatAmountInput(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits === '') return '';
  const normalized = digits.replace(/^0+(?=\d)/, '').slice(0, MAX_AMOUNT_DIGITS);
  return normalized.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function padTwo(value: number): string {
  return String(value).padStart(2, '0');
}

export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${padTwo(date.getMonth() + 1)}-${padTwo(date.getDate())}`;
}

export function parseIsoDate(isoDate: string): Date {
  const [y = 2026, m = 1, d = 1] = isoDate.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return (
    dt.getFullYear() === y &&
    dt.getMonth() === m - 1 &&
    dt.getDate() === d
  );
}

export function formatDateLabel(isoDate: string): string {
  const dt = parseIsoDate(isoDate);
  const weekday = t(WEEKDAY_KEYS[dt.getDay()]);
  return t('common.dateFormat', {
    year: dt.getFullYear(),
    month: padTwo(dt.getMonth() + 1),
    day: padTwo(dt.getDate()),
    weekday,
  });
}

export function formatShortDateLabel(isoDate: string): string {
  const dt = parseIsoDate(isoDate);
  const weekday = t(WEEKDAY_KEYS[dt.getDay()]);
  return t('common.shortDateFormat', {
    month: padTwo(dt.getMonth() + 1),
    day: padTwo(dt.getDate()),
    weekday,
  });
}

export function getMonthRange(params: {
  year: number;
  month: number;
}): { startDate: string; endDate: string } {
  const lastDay = new Date(params.year, params.month, 0).getDate();
  const ym = `${params.year}-${padTwo(params.month)}`;
  return {
    startDate: `${ym}-01`,
    endDate: `${ym}-${padTwo(lastDay)}`,
  };
}

export function formatBackupFileName(date: Date): string {
  const y = date.getFullYear();
  const mo = padTwo(date.getMonth() + 1);
  const d = padTwo(date.getDate());
  const h = padTwo(date.getHours());
  const mi = padTwo(date.getMinutes());
  const s = padTwo(date.getSeconds());
  return `expense-tracker-backup-${y}${mo}${d}-${h}${mi}${s}.json`;
}
