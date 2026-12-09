import type { SQLiteDatabase } from 'expo-sqlite';

import {
  CATEGORY_ICON_OPTIONS,
  type IoniconName,
  pickCategoryColor,
} from '@/constants/icons';
import {
  type Account,
  type AccountType,
  type Category,
  type CategoryStat,
  type CategoryType,
  type DayGroup,
  TRANSACTION_TYPE,
  type TransactionItem,
  type TransactionType,
} from '@/db/types';
import {
  formatDateLabel,
  formatShortDateLabel,
  getMonthRange,
} from '@/utils/format';

interface AccountRow {
  id: number;
  name: string;
  type: AccountType;
  initial_balance: number;
  is_hidden: number;
  sort_order: number;
  balance: number;
}

interface CategoryRow {
  id: number;
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
  is_hidden: number;
  sort_order: number;
}

interface TransactionJoinRow {
  id: number;
  date: string;
  type: TransactionType;
  account_id: number;
  account_name: string;
  to_account_id: number | null;
  to_account_name: string | null;
  category_id: number | null;
  category_name: string | null;
  category_icon: string | null;
  category_color: string | null;
  amount: number;
  note: string;
}

interface CategoryStatRow {
  category_id: number;
  category_name: string;
  category_icon: string;
  category_color: string;
  total_amount: number;
  tx_count: number;
}

const VALID_ICON_SET = new Set<string>(
  CATEGORY_ICON_OPTIONS.map((item) => item.name),
);

export function normalizeIcon(icon: string | null | undefined): IoniconName {
  if (icon && VALID_ICON_SET.has(icon)) {
    return icon as IoniconName;
  }
  return 'pricetag-outline';
}

function mapAccountRow(row: AccountRow): Account {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    initialBalance: row.initial_balance,
    balance: row.balance,
    isHidden: row.is_hidden === 1,
    sortOrder: row.sort_order,
  };
}

function mapCategoryRow(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    icon: normalizeIcon(row.icon),
    color: row.color,
    isHidden: row.is_hidden === 1,
    sortOrder: row.sort_order,
  };
}

function mapTransactionRow(row: TransactionJoinRow): TransactionItem {
  return {
    id: row.id,
    date: row.date,
    dateLabel: formatDateLabel(row.date),
    type: row.type,
    accountId: row.account_id,
    account: row.account_name,
    toAccountId: row.to_account_id,
    toAccount: row.to_account_name ?? undefined,
    categoryId: row.category_id,
    category: row.category_name ?? undefined,
    categoryIcon: row.category_icon
      ? normalizeIcon(row.category_icon)
      : undefined,
    categoryColor: row.category_color ?? undefined,
    amount: row.amount,
    note: row.note,
  };
}

export function groupTransactionsByDay(
  items: readonly TransactionItem[],
  includeYear = false,
): DayGroup[] {
  const groups: DayGroup[] = [];
  let current: {
    date: string;
    dayExpense: number;
    dayIncome: number;
    items: TransactionItem[];
  } | null = null;

  for (const item of items) {
    if (!current || current.date !== item.date) {
      current = {
        date: item.date,
        dayExpense: 0,
        dayIncome: 0,
        items: [],
      };
      groups.push({
        date: current.date,
        dateLabel: includeYear
          ? formatDateLabel(current.date)
          : formatShortDateLabel(current.date),
        dayExpense: 0,
        dayIncome: 0,
        items: current.items,
      });
    }
    current.items.push(item);
    if (item.type === TRANSACTION_TYPE.expense) {
      current.dayExpense += item.amount;
    } else if (item.type === TRANSACTION_TYPE.income) {
      current.dayIncome += item.amount;
    }
    const last = groups[groups.length - 1];
    last.dayExpense = current.dayExpense;
    last.dayIncome = current.dayIncome;
  }

  return groups;
}

// ============================================================================
// Settings
// ============================================================================

export async function getSetting(
  db: SQLiteDatabase,
  key: string,
): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    key,
  );
  return row?.value ?? null;
}

export async function setSetting(params: {
  db: SQLiteDatabase;
  key: string;
  value: string;
}): Promise<void> {
  await params.db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    params.key,
    params.value,
  );
}

// ============================================================================
// Accounts
// ============================================================================

const ACCOUNT_WITH_BALANCE_SELECT = `
  SELECT
    a.id,
    a.name,
    a.type,
    a.initial_balance,
    a.is_hidden,
    a.sort_order,
    a.initial_balance
      + COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.account_id = a.id AND t.type = 'income'), 0)
      - COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.account_id = a.id AND t.type = 'expense'), 0)
      + COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.to_account_id = a.id AND t.type = 'transfer'), 0)
      - COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.account_id = a.id AND t.type = 'transfer'), 0)
      AS balance
  FROM accounts a
`;

export async function getAccountsWithBalances(
  db: SQLiteDatabase,
): Promise<Account[]> {
  const rows = await db.getAllAsync<AccountRow>(
    `${ACCOUNT_WITH_BALANCE_SELECT} ORDER BY a.sort_order ASC, a.id ASC`,
  );
  return rows.map(mapAccountRow);
}

export async function getAccountById(
  db: SQLiteDatabase,
  id: number,
): Promise<Account | null> {
  const row = await db.getFirstAsync<AccountRow>(
    `${ACCOUNT_WITH_BALANCE_SELECT} WHERE a.id = ?`,
    id,
  );
  return row ? mapAccountRow(row) : null;
}

export async function createAccount(params: {
  db: SQLiteDatabase;
  name: string;
  type: AccountType;
  initialBalance: number;
}): Promise<number> {
  const result = await params.db.runAsync(
    `INSERT INTO accounts (name, type, initial_balance, is_hidden, sort_order)
     SELECT ?, ?, ?, 0, COALESCE(MAX(sort_order), 0) + 1 FROM accounts`,
    params.name,
    params.type,
    params.initialBalance,
  );
  return result.lastInsertRowId;
}

export async function updateAccount(params: {
  db: SQLiteDatabase;
  id: number;
  name: string;
  type: AccountType;
  initialBalance: number;
  isHidden: boolean;
}): Promise<void> {
  await params.db.runAsync(
    'UPDATE accounts SET name = ?, type = ?, initial_balance = ?, is_hidden = ? WHERE id = ?',
    params.name,
    params.type,
    params.initialBalance,
    params.isHidden ? 1 : 0,
    params.id,
  );
}

export async function reorderAccounts(
  db: SQLiteDatabase,
  orderedIds: readonly number[],
): Promise<void> {
  await db.withTransactionAsync(async () => {
    for (let i = 0; i < orderedIds.length; i += 1) {
      await db.runAsync(
        'UPDATE accounts SET sort_order = ? WHERE id = ?',
        i + 1,
        orderedIds[i],
      );
    }
  });
}

export async function countAccountTransactions(
  db: SQLiteDatabase,
  accountId: number,
): Promise<number> {
  const row = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM transactions WHERE account_id = ? OR to_account_id = ?',
    accountId,
    accountId,
  );
  return row?.count ?? 0;
}

export async function deleteAccount(
  db: SQLiteDatabase,
  id: number,
): Promise<void> {
  await db.runAsync('DELETE FROM accounts WHERE id = ?', id);
}

// ============================================================================
// Categories
// ============================================================================

export async function getCategories(
  db: SQLiteDatabase,
  type?: CategoryType,
): Promise<Category[]> {
  if (type) {
    const rows = await db.getAllAsync<CategoryRow>(
      'SELECT id, name, type, icon, color, is_hidden, sort_order FROM categories WHERE type = ? ORDER BY sort_order ASC, id ASC',
      type,
    );
    return rows.map(mapCategoryRow);
  }
  const rows = await db.getAllAsync<CategoryRow>(
    'SELECT id, name, type, icon, color, is_hidden, sort_order FROM categories ORDER BY sort_order ASC, id ASC',
  );
  return rows.map(mapCategoryRow);
}

export async function createCategory(params: {
  db: SQLiteDatabase;
  name: string;
  type: CategoryType;
  icon: IoniconName;
}): Promise<number> {
  let insertedId = 0;
  await params.db.withTransactionAsync(async () => {
    const existing = await params.db.getAllAsync<{
      color: string;
      sort_order: number;
    }>('SELECT color, sort_order FROM categories WHERE type = ?', params.type);
    const usedColors = existing.map((item) => item.color);
    const maxOrder = existing.reduce(
      (max, item) => Math.max(max, item.sort_order),
      0,
    );
    const color = pickCategoryColor(params.icon, usedColors);

    const result = await params.db.runAsync(
      'INSERT INTO categories (name, type, icon, color, is_hidden, sort_order) VALUES (?, ?, ?, ?, 0, ?)',
      params.name,
      params.type,
      params.icon,
      color,
      maxOrder + 1,
    );
    insertedId = result.lastInsertRowId;
  });
  return insertedId;
}

export async function updateCategory(params: {
  db: SQLiteDatabase;
  id: number;
  name: string;
  icon: IoniconName;
  isHidden: boolean;
}): Promise<void> {
  await params.db.runAsync(
    'UPDATE categories SET name = ?, icon = ?, is_hidden = ? WHERE id = ?',
    params.name,
    params.icon,
    params.isHidden ? 1 : 0,
    params.id,
  );
}

export async function countCategoryTransactions(
  db: SQLiteDatabase,
  categoryId: number,
): Promise<number> {
  const row = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM transactions WHERE category_id = ?',
    categoryId,
  );
  return row?.count ?? 0;
}

export async function deleteCategory(
  db: SQLiteDatabase,
  id: number,
): Promise<void> {
  await db.runAsync('DELETE FROM categories WHERE id = ?', id);
}

export async function reorderCategories(
  db: SQLiteDatabase,
  orderedIds: readonly number[],
): Promise<void> {
  await db.withTransactionAsync(async () => {
    for (let i = 0; i < orderedIds.length; i += 1) {
      await db.runAsync(
        'UPDATE categories SET sort_order = ? WHERE id = ?',
        i + 1,
        orderedIds[i],
      );
    }
  });
}

// ============================================================================
// Transactions
// ============================================================================

const TRANSACTION_JOIN_SELECT = `
  SELECT
    t.id,
    t.date,
    t.type,
    t.account_id,
    a.name AS account_name,
    t.to_account_id,
    ta.name AS to_account_name,
    t.category_id,
    c.name AS category_name,
    c.icon AS category_icon,
    c.color AS category_color,
    t.amount,
    t.note
  FROM transactions t
  INNER JOIN accounts a ON a.id = t.account_id
  LEFT JOIN accounts ta ON ta.id = t.to_account_id
  LEFT JOIN categories c ON c.id = t.category_id
`;

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export async function getMonthTransactions(params: {
  db: SQLiteDatabase;
  year: number;
  month: number;
  keyword?: string;
}): Promise<{
  expenseTotal: number;
  incomeTotal: number;
  groups: DayGroup[];
}> {
  const { startDate, endDate } = getMonthRange({
    year: params.year,
    month: params.month,
  });
  const trimmed = params.keyword?.trim() ?? '';

  let rows: TransactionJoinRow[];
  const isKeywordSearch = trimmed.length > 0;
  if (isKeywordSearch) {
    const pattern = `%${escapeLikePattern(trimmed)}%`;
    // 註：SQLite 內建 LOWER() 僅折疊 ASCII 大小寫，兩側皆交由 SQLite LOWER() 保持一致
    rows = await params.db.getAllAsync<TransactionJoinRow>(
      `${TRANSACTION_JOIN_SELECT}
       WHERE LOWER(t.note) LIKE LOWER(?) ESCAPE '\\'
       ORDER BY t.date DESC, t.id DESC`,
      pattern,
    );
  } else {
    rows = await params.db.getAllAsync<TransactionJoinRow>(
      `${TRANSACTION_JOIN_SELECT}
       WHERE t.date BETWEEN ? AND ?
       ORDER BY t.date DESC, t.id DESC`,
      startDate,
      endDate,
    );
  }

  const items = rows.map(mapTransactionRow);
  let expenseTotal = 0;
  let incomeTotal = 0;
  for (const item of items) {
    if (item.type === TRANSACTION_TYPE.expense) {
      expenseTotal += item.amount;
    } else if (item.type === TRANSACTION_TYPE.income) {
      incomeTotal += item.amount;
    }
  }

  return {
    expenseTotal,
    incomeTotal,
    groups: groupTransactionsByDay(items, isKeywordSearch),
  };
}

export async function getFilteredTransactions(params: {
  db: SQLiteDatabase;
  year: number;
  month: number;
  accountId?: number;
  categoryId?: number;
  txType?: CategoryType;
}): Promise<{
  total: number;
  incomeTotal: number;
  expenseTotal: number;
  count: number;
  groups: DayGroup[];
}> {
  const { startDate, endDate } = getMonthRange({
    year: params.year,
    month: params.month,
  });

  let rows: TransactionJoinRow[] = [];
  if (params.accountId !== undefined) {
    rows = await params.db.getAllAsync<TransactionJoinRow>(
      `${TRANSACTION_JOIN_SELECT}
       WHERE t.date BETWEEN ? AND ?
         AND (t.account_id = ? OR t.to_account_id = ?)
       ORDER BY t.date DESC, t.id DESC`,
      startDate,
      endDate,
      params.accountId,
      params.accountId,
    );
  } else if (params.categoryId !== undefined) {
    if (params.txType) {
      rows = await params.db.getAllAsync<TransactionJoinRow>(
        `${TRANSACTION_JOIN_SELECT}
         WHERE t.date BETWEEN ? AND ?
           AND t.category_id = ?
           AND t.type = ?
         ORDER BY t.date DESC, t.id DESC`,
        startDate,
        endDate,
        params.categoryId,
        params.txType,
      );
    } else {
      rows = await params.db.getAllAsync<TransactionJoinRow>(
        `${TRANSACTION_JOIN_SELECT}
         WHERE t.date BETWEEN ? AND ?
           AND t.category_id = ?
         ORDER BY t.date DESC, t.id DESC`,
        startDate,
        endDate,
        params.categoryId,
      );
    }
  }

  const items = rows.map(mapTransactionRow);

  let incomeTotal = 0;
  let expenseTotal = 0;
  for (const item of items) {
    if (params.accountId !== undefined) {
      // 帳戶明細視角：轉入計入該帳戶本月收入，轉出計入該帳戶本月支出（與首頁全域收支口徑不同，屬預期行為）
      if (
        (item.type === TRANSACTION_TYPE.income &&
          item.accountId === params.accountId) ||
        (item.type === TRANSACTION_TYPE.transfer &&
          item.toAccountId === params.accountId)
      ) {
        incomeTotal += item.amount;
      } else if (
        (item.type === TRANSACTION_TYPE.expense &&
          item.accountId === params.accountId) ||
        (item.type === TRANSACTION_TYPE.transfer &&
          item.accountId === params.accountId)
      ) {
        expenseTotal += item.amount;
      }
    } else if (item.type === TRANSACTION_TYPE.income) {
      incomeTotal += item.amount;
    } else if (item.type === TRANSACTION_TYPE.expense) {
      expenseTotal += item.amount;
    }
  }

  const total =
    params.accountId !== undefined
      ? incomeTotal - expenseTotal
      : items.reduce((sum, item) => sum + item.amount, 0);

  return {
    total,
    incomeTotal,
    expenseTotal,
    count: items.length,
    groups: groupTransactionsByDay(items),
  };
}

export async function getTransactionById(
  db: SQLiteDatabase,
  id: number,
): Promise<TransactionItem | null> {
  const row = await db.getFirstAsync<TransactionJoinRow>(
    `${TRANSACTION_JOIN_SELECT} WHERE t.id = ?`,
    id,
  );
  return row ? mapTransactionRow(row) : null;
}

export async function createTransaction(params: {
  db: SQLiteDatabase;
  date: string;
  type: TransactionType;
  accountId: number;
  toAccountId: number | null;
  categoryId: number | null;
  amount: number;
  note: string;
}): Promise<number> {
  const result = await params.db.runAsync(
    `INSERT INTO transactions (date, type, account_id, to_account_id, category_id, amount, note)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    params.date,
    params.type,
    params.accountId,
    params.toAccountId,
    params.categoryId,
    params.amount,
    params.note,
  );
  return result.lastInsertRowId;
}

export async function updateTransaction(params: {
  db: SQLiteDatabase;
  id: number;
  date: string;
  type: TransactionType;
  accountId: number;
  toAccountId: number | null;
  categoryId: number | null;
  amount: number;
  note: string;
}): Promise<void> {
  await params.db.runAsync(
    `UPDATE transactions
     SET date = ?, type = ?, account_id = ?, to_account_id = ?, category_id = ?, amount = ?, note = ?
     WHERE id = ?`,
    params.date,
    params.type,
    params.accountId,
    params.toAccountId,
    params.categoryId,
    params.amount,
    params.note,
    params.id,
  );
}

export async function deleteTransaction(
  db: SQLiteDatabase,
  id: number,
): Promise<void> {
  await db.runAsync('DELETE FROM transactions WHERE id = ?', id);
}

export async function countAllTransactions(
  db: SQLiteDatabase,
): Promise<number> {
  const row = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM transactions',
  );
  return row?.count ?? 0;
}

// ============================================================================
// Monthly Category Stats
// ============================================================================

export async function getMonthCategoryStats(params: {
  db: SQLiteDatabase;
  year: number;
  month: number;
  type: CategoryType;
}): Promise<{ total: number; stats: CategoryStat[] }> {
  const { startDate, endDate } = getMonthRange({
    year: params.year,
    month: params.month,
  });

  const rows = await params.db.getAllAsync<CategoryStatRow>(
    `SELECT
       c.id AS category_id,
       c.name AS category_name,
       c.icon AS category_icon,
       c.color AS category_color,
       SUM(t.amount) AS total_amount,
       COUNT(t.id) AS tx_count
     FROM transactions t
     INNER JOIN categories c ON c.id = t.category_id
     WHERE t.date BETWEEN ? AND ?
       AND t.type = ?
     GROUP BY c.id
     ORDER BY total_amount DESC, c.id ASC`,
    startDate,
    endDate,
    params.type,
  );

  const total = rows.reduce((sum, row) => sum + row.total_amount, 0);
  const stats: CategoryStat[] = rows.map((row) => ({
    categoryId: row.category_id,
    category: row.category_name,
    icon: normalizeIcon(row.category_icon),
    color: row.category_color,
    amount: row.total_amount,
    percent: total > 0 ? Number(((row.total_amount / total) * 100).toFixed(1)) : 0,
    count: row.tx_count,
  }));

  return { total, stats };
}
