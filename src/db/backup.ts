import type { SQLiteDatabase } from 'expo-sqlite';

import { pickCategoryColor } from '@/constants/icons';
import { normalizeIcon } from '@/db/repository';
import {
  ACCOUNT_TYPE,
  type AccountType,
  type BackupAccount,
  type BackupCategory,
  type BackupPayload,
  type BackupTransaction,
  CATEGORY_TYPE,
  type CategoryType,
  TRANSACTION_TYPE,
  type TransactionType,
} from '@/db/types';
import { isValidIsoDate } from '@/utils/format';

const ACCOUNT_TYPES = new Set<string>(Object.values(ACCOUNT_TYPE));
const CATEGORY_TYPES = new Set<string>(Object.values(CATEGORY_TYPE));
const TRANSACTION_TYPES = new Set<string>(Object.values(TRANSACTION_TYPE));

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPositiveInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

function isFiniteInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value);
}

export type BackupValidationResult =
  | { ok: true; data: BackupPayload }
  | { ok: false; error: string };

export function validateBackupJson(raw: unknown): BackupValidationResult {
  if (!isRecord(raw)) {
    return { ok: false, error: 'JSON 根節點必須為物件' };
  }
  if (raw.schemaVersion !== 1) {
    return { ok: false, error: '不支援的 schemaVersion（僅支援版本 1）' };
  }
  if (
    !Array.isArray(raw.accounts) ||
    !Array.isArray(raw.categories) ||
    !Array.isArray(raw.transactions)
  ) {
    return { ok: false, error: '缺少 accounts、categories 或 transactions 陣列' };
  }

  const accountIds = new Set<number>();
  const accountNames = new Set<string>();
  const accounts: BackupAccount[] = [];

  for (let i = 0; i < raw.accounts.length; i += 1) {
    const item = raw.accounts[i];
    if (!isRecord(item)) {
      return { ok: false, error: `accounts[${i}] 格式錯誤` };
    }
    if (!isPositiveInt(item.id) || accountIds.has(item.id)) {
      return { ok: false, error: `accounts[${i}].id 必須為唯一正整數` };
    }
    if (typeof item.name !== 'string' || item.name.trim().length === 0) {
      return { ok: false, error: `accounts[${i}].name 不可為空` };
    }
    const name = item.name.trim();
    if (accountNames.has(name)) {
      return { ok: false, error: `帳戶名稱重複：${name}` };
    }
    if (typeof item.type !== 'string' || !ACCOUNT_TYPES.has(item.type)) {
      return { ok: false, error: `accounts[${i}].type 不合法` };
    }
    if (!isFiniteInt(item.initialBalance)) {
      return { ok: false, error: `accounts[${i}].initialBalance 必須為整數` };
    }
    if (typeof item.isHidden !== 'boolean') {
      return { ok: false, error: `accounts[${i}].isHidden 必須為布林值` };
    }
    if (!isFiniteInt(item.sortOrder)) {
      return { ok: false, error: `accounts[${i}].sortOrder 必須為整數` };
    }

    accountIds.add(item.id);
    accountNames.add(name);
    accounts.push({
      id: item.id,
      name,
      type: item.type as AccountType,
      initialBalance: item.initialBalance,
      isHidden: item.isHidden,
      sortOrder: item.sortOrder,
    });
  }

  const categoryMap = new Map<number, CategoryType>();
  const categoryUniqueKeys = new Set<string>();
  const categories: BackupCategory[] = [];

  for (let i = 0; i < raw.categories.length; i += 1) {
    const item = raw.categories[i];
    if (!isRecord(item)) {
      return { ok: false, error: `categories[${i}] 格式錯誤` };
    }
    if (!isPositiveInt(item.id) || categoryMap.has(item.id)) {
      return { ok: false, error: `categories[${i}].id 必須為唯一正整數` };
    }
    if (typeof item.name !== 'string' || item.name.trim().length === 0) {
      return { ok: false, error: `categories[${i}].name 不可為空` };
    }
    const name = item.name.trim();
    if (typeof item.type !== 'string' || !CATEGORY_TYPES.has(item.type)) {
      return { ok: false, error: `categories[${i}].type 不合法` };
    }
    const uniqueKey = `${item.type}:${name}`;
    if (categoryUniqueKeys.has(uniqueKey)) {
      return { ok: false, error: `類別名稱重複：${name}` };
    }
    if (typeof item.isHidden !== 'boolean') {
      return { ok: false, error: `categories[${i}].isHidden 必須為布林值` };
    }
    if (!isFiniteInt(item.sortOrder)) {
      return { ok: false, error: `categories[${i}].sortOrder 必須為整數` };
    }

    const icon = normalizeIcon(typeof item.icon === 'string' ? item.icon : null);
    const rawColor =
      typeof item.color === 'string' ? item.color.trim() : undefined;
    const validColor =
      rawColor && /^#[0-9a-fA-F]{6}$/.test(rawColor) ? rawColor : undefined;
    categoryMap.set(item.id, item.type as CategoryType);
    categoryUniqueKeys.add(uniqueKey);
    categories.push({
      id: item.id,
      name,
      type: item.type as CategoryType,
      icon,
      ...(validColor ? { color: validColor } : {}),
      isHidden: item.isHidden,
      sortOrder: item.sortOrder,
    });
  }

  const txIds = new Set<number>();
  const transactions: BackupTransaction[] = [];

  for (let i = 0; i < raw.transactions.length; i += 1) {
    const item = raw.transactions[i];
    if (!isRecord(item)) {
      return { ok: false, error: `transactions[${i}] 格式錯誤` };
    }
    if (!isPositiveInt(item.id) || txIds.has(item.id)) {
      return { ok: false, error: `transactions[${i}].id 必須為唯一正整數` };
    }
    if (typeof item.date !== 'string' || !isValidIsoDate(item.date)) {
      return { ok: false, error: `transactions[${i}].date 必須為 YYYY-MM-DD` };
    }
    if (typeof item.type !== 'string' || !TRANSACTION_TYPES.has(item.type)) {
      return { ok: false, error: `transactions[${i}].type 不合法` };
    }
    if (!isPositiveInt(item.accountId) || !accountIds.has(item.accountId)) {
      return { ok: false, error: `transactions[${i}].accountId 不存在` };
    }
    if (!isPositiveInt(item.amount)) {
      return { ok: false, error: `transactions[${i}].amount 必須為正整數` };
    }
    if (typeof item.note !== 'string') {
      return { ok: false, error: `transactions[${i}].note 必須為字串` };
    }

    const txType = item.type as TransactionType;
    if (txType === TRANSACTION_TYPE.transfer) {
      if (
        !isPositiveInt(item.toAccountId) ||
        !accountIds.has(item.toAccountId) ||
        item.toAccountId === item.accountId
      ) {
        return { ok: false, error: `transactions[${i}].toAccountId 不合法` };
      }
      if (item.categoryId !== null) {
        return { ok: false, error: `transactions[${i}] 互轉的 categoryId 必須為 null` };
      }
      txIds.add(item.id);
      transactions.push({
        id: item.id,
        date: item.date,
        type: txType,
        accountId: item.accountId,
        toAccountId: item.toAccountId,
        categoryId: null,
        amount: item.amount,
        note: item.note,
      });
    } else {
      if (item.toAccountId !== null) {
        return { ok: false, error: `transactions[${i}] 收支的 toAccountId 必須為 null` };
      }
      if (!isPositiveInt(item.categoryId)) {
        return { ok: false, error: `transactions[${i}].categoryId 不可為空` };
      }
      const catType = categoryMap.get(item.categoryId);
      if (!catType || catType !== txType) {
        return {
          ok: false,
          error: `transactions[${i}].categoryId 不存在或類型不相符`,
        };
      }
      txIds.add(item.id);
      transactions.push({
        id: item.id,
        date: item.date,
        type: txType,
        accountId: item.accountId,
        toAccountId: null,
        categoryId: item.categoryId,
        amount: item.amount,
        note: item.note,
      });
    }
  }

  return {
    ok: true,
    data: {
      schemaVersion: 1,
      exportedAt:
        typeof raw.exportedAt === 'string'
          ? raw.exportedAt
          : new Date().toISOString(),
      accounts,
      categories,
      transactions,
    },
  };
}

export async function exportBackupJson(
  db: SQLiteDatabase,
): Promise<BackupPayload> {
  let accountRows: {
    id: number;
    name: string;
    type: AccountType;
    initial_balance: number;
    is_hidden: number;
    sort_order: number;
  }[] = [];
  let categoryRows: {
    id: number;
    name: string;
    type: CategoryType;
    icon: string;
    color: string;
    is_hidden: number;
    sort_order: number;
  }[] = [];
  let txRows: {
    id: number;
    date: string;
    type: TransactionType;
    account_id: number;
    to_account_id: number | null;
    category_id: number | null;
    amount: number;
    note: string;
  }[] = [];

  await db.withTransactionAsync(async () => {
    accountRows = await db.getAllAsync(
      'SELECT id, name, type, initial_balance, is_hidden, sort_order FROM accounts ORDER BY sort_order ASC, id ASC',
    );
    categoryRows = await db.getAllAsync(
      'SELECT id, name, type, icon, color, is_hidden, sort_order FROM categories ORDER BY sort_order ASC, id ASC',
    );
    txRows = await db.getAllAsync(
      'SELECT id, date, type, account_id, to_account_id, category_id, amount, note FROM transactions ORDER BY id ASC',
    );
  });

  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    accounts: accountRows.map((row) => ({
      id: row.id,
      name: row.name,
      type: row.type,
      initialBalance: row.initial_balance,
      isHidden: row.is_hidden === 1,
      sortOrder: row.sort_order,
    })),
    categories: categoryRows.map((row) => ({
      id: row.id,
      name: row.name,
      type: row.type,
      icon: normalizeIcon(row.icon),
      color: row.color,
      isHidden: row.is_hidden === 1,
      sortOrder: row.sort_order,
    })),
    transactions: txRows.map((row) => ({
      id: row.id,
      date: row.date,
      type: row.type,
      accountId: row.account_id,
      toAccountId: row.to_account_id,
      categoryId: row.category_id,
      amount: row.amount,
      note: row.note,
    })),
  };
}

async function runRestoreInExecutor(
  executor: Pick<SQLiteDatabase, 'runAsync' | 'getAllAsync'>,
  payload: BackupPayload,
): Promise<void> {
  await executor.runAsync('DELETE FROM transactions');
  await executor.runAsync('DELETE FROM categories');
  await executor.runAsync('DELETE FROM accounts');

  for (const acc of payload.accounts) {
    await executor.runAsync(
      'INSERT INTO accounts (id, name, type, initial_balance, is_hidden, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
      acc.id,
      acc.name,
      acc.type,
      acc.initialBalance,
      acc.isHidden ? 1 : 0,
      acc.sortOrder,
    );
  }

  const usedColorsByType: Record<CategoryType, string[]> = {
    expense: [],
    income: [],
  };

  for (const cat of payload.categories) {
    const used = usedColorsByType[cat.type];
    const color = cat.color ?? pickCategoryColor(cat.icon, used);
    used.push(color);
    await executor.runAsync(
      'INSERT INTO categories (id, name, type, icon, color, is_hidden, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
      cat.id,
      cat.name,
      cat.type,
      cat.icon,
      color,
      cat.isHidden ? 1 : 0,
      cat.sortOrder,
    );
  }

  for (const tx of payload.transactions) {
    await executor.runAsync(
      'INSERT INTO transactions (id, date, type, account_id, to_account_id, category_id, amount, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      tx.id,
      tx.date,
      tx.type,
      tx.accountId,
      tx.toAccountId,
      tx.categoryId,
      tx.amount,
      tx.note,
    );
  }

  const fkViolations = await executor.getAllAsync('PRAGMA foreign_key_check');
  if (fkViolations.length > 0) {
    throw new Error('外鍵完整性檢查失敗，已中止還原');
  }
}

export async function restoreBackupJson(
  db: SQLiteDatabase,
  payload: BackupPayload,
): Promise<void> {
  // withExclusiveTransactionAsync 會使用獨立連線，無法在 transaction 內啟用 PRAGMA foreign_keys；
  // 參照完整性由前置 validateBackupJson 與 commit 前的 PRAGMA foreign_key_check 雙重保證。
  await db.withExclusiveTransactionAsync(async (txn) => {
    await runRestoreInExecutor(txn, payload);
  });
}
