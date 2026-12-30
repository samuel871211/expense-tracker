import type { IoniconName } from '@/constants/icons';

export const TRANSACTION_TYPE = {
  expense: 'expense',
  income: 'income',
  transfer: 'transfer',
} as const;

export type TransactionType =
  (typeof TRANSACTION_TYPE)[keyof typeof TRANSACTION_TYPE];

export const ACCOUNT_TYPE = {
  general: 'general',
  stock: 'stock',
  credit_card: 'credit_card',
} as const;

export type AccountType = (typeof ACCOUNT_TYPE)[keyof typeof ACCOUNT_TYPE];

export const CATEGORY_TYPE = {
  expense: 'expense',
  income: 'income',
} as const;

export type CategoryType = (typeof CATEGORY_TYPE)[keyof typeof CATEGORY_TYPE];

export const CATEGORY_GRID_COLUMNS = {
  two: 2,
  three: 3,
  four: 4,
} as const;

export type CategoryGridColumns =
  (typeof CATEGORY_GRID_COLUMNS)[keyof typeof CATEGORY_GRID_COLUMNS];

export const DEFAULT_CATEGORY_GRID_COLUMNS: CategoryGridColumns =
  CATEGORY_GRID_COLUMNS.four;

export function parseCategoryGridColumns(
  raw: string | null | undefined,
): CategoryGridColumns {
  if (raw === '2') return CATEGORY_GRID_COLUMNS.two;
  if (raw === '3') return CATEGORY_GRID_COLUMNS.three;
  return CATEGORY_GRID_COLUMNS.four;
}

export function getCategoryGridItemWidth(
  columns: CategoryGridColumns,
): `${number}%` {
  if (columns === CATEGORY_GRID_COLUMNS.two) return '50%';
  if (columns === CATEGORY_GRID_COLUMNS.three) return '33.3333%';
  return '25%';
}

export const TRANSACTION_ROW_LAYOUT = {
  inline: 'inline',
  stacked: 'stacked',
} as const;

export type TransactionRowLayout =
  (typeof TRANSACTION_ROW_LAYOUT)[keyof typeof TRANSACTION_ROW_LAYOUT];

export const DEFAULT_TRANSACTION_ROW_LAYOUT: TransactionRowLayout =
  TRANSACTION_ROW_LAYOUT.inline;

export function parseTransactionRowLayout(
  raw: string | null | undefined,
): TransactionRowLayout {
  if (raw === TRANSACTION_ROW_LAYOUT.stacked) {
    return TRANSACTION_ROW_LAYOUT.stacked;
  }
  return TRANSACTION_ROW_LAYOUT.inline;
}

export const TRANSACTION_NOTE_DISPLAY = {
  multiline: 'multiline',
  singleLine: 'single_line',
  hidden: 'hidden',
} as const;

export type TransactionNoteDisplay =
  (typeof TRANSACTION_NOTE_DISPLAY)[keyof typeof TRANSACTION_NOTE_DISPLAY];

export const DEFAULT_TRANSACTION_NOTE_DISPLAY: TransactionNoteDisplay =
  TRANSACTION_NOTE_DISPLAY.multiline;

export function parseTransactionNoteDisplay(
  raw: string | null | undefined,
): TransactionNoteDisplay {
  if (raw === TRANSACTION_NOTE_DISPLAY.singleLine) {
    return TRANSACTION_NOTE_DISPLAY.singleLine;
  }
  if (raw === TRANSACTION_NOTE_DISPLAY.hidden) {
    return TRANSACTION_NOTE_DISPLAY.hidden;
  }
  return TRANSACTION_NOTE_DISPLAY.multiline;
}

export interface Account {
  id: number;
  name: string;
  type: AccountType;
  initialBalance: number;
  balance: number;
  isHidden: boolean;
  sortOrder: number;
}

export interface Category {
  id: number;
  name: string;
  type: CategoryType;
  icon: IoniconName;
  color: string;
  isHidden: boolean;
  sortOrder: number;
}

export interface TransactionItem {
  id: number;
  date: string;
  dateLabel: string;
  type: TransactionType;
  accountId: number;
  account: string;
  toAccountId: number | null;
  toAccount?: string;
  categoryId: number | null;
  category?: string;
  categoryIcon?: IoniconName;
  categoryColor?: string;
  amount: number;
  note: string;
}

export interface DayGroup {
  date: string;
  dateLabel: string;
  dayExpense: number;
  dayIncome: number;
  items: readonly TransactionItem[];
}

export interface CategoryStat {
  categoryId: number;
  category: string;
  icon: IoniconName;
  color: string;
  amount: number;
  percent: number;
  count: number;
}

export interface BackupAccount {
  id: number;
  name: string;
  type: AccountType;
  initialBalance: number;
  isHidden: boolean;
  sortOrder: number;
}

export interface BackupCategory {
  id: number;
  name: string;
  type: CategoryType;
  icon: IoniconName;
  color?: string;
  isHidden: boolean;
  sortOrder: number;
}

export interface BackupTransaction {
  id: number;
  date: string;
  type: TransactionType;
  accountId: number;
  toAccountId: number | null;
  categoryId: number | null;
  amount: number;
  note: string;
}

export interface BackupPayload {
  schemaVersion: 1;
  exportedAt: string;
  accounts: BackupAccount[];
  categories: BackupCategory[];
  transactions: BackupTransaction[];
}
