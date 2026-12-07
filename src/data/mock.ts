import { IoniconName } from '@/constants/icons';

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

export interface MockAccount {
  id: string;
  name: string;
  type: AccountType;
  balance: number;
  initialBalance: number;
  isHidden?: boolean;
}

export interface MockCategory {
  id: string;
  name: string;
  type: CategoryType;
  icon: IoniconName;
  color: string;
  isHidden?: boolean;
}

export interface MockTransaction {
  id: string;
  dateLabel: string;
  type: TransactionType;
  account: string;
  toAccount?: string;
  category?: string;
  categoryIcon?: IoniconName;
  categoryColor?: string;
  amount: number;
  note: string;
}

export interface MockDayGroup {
  dateLabel: string;
  dayExpense: number;
  dayIncome: number;
  items: readonly MockTransaction[];
}

export interface MockCategoryStat {
  category: string;
  icon: IoniconName;
  color: string;
  amount: number;
  percent: number;
  count: number;
  items: readonly MockTransaction[];
}

export const MOCK_ACCOUNTS: readonly MockAccount[] = [
  // 一般帳戶 (20)
  { id: 'a1', name: '現金', type: 'general', balance: 11420, initialBalance: 5000 },
  { id: 'a2', name: '永豐', type: 'general', balance: 128450, initialBalance: 100000 },
  { id: 'a3', name: '國泰', type: 'general', balance: 64300, initialBalance: 60000 },
  { id: 'a4', name: '臺銀', type: 'general', balance: 85200, initialBalance: 95200 },
  { id: 'a5', name: '郵局', type: 'general', balance: 42680, initialBalance: 45000 },
  { id: 'a6', name: '富邦', type: 'general', balance: 31500, initialBalance: 30000 },
  { id: 'a7', name: '台新', type: 'general', balance: 28900, initialBalance: 25000 },
  { id: 'a8', name: '將來', type: 'general', balance: 50000, initialBalance: 50000 },
  { id: 'a9', name: '聯邦', type: 'general', balance: 18400, initialBalance: 20000 },
  { id: 'a10', name: '第一', type: 'general', balance: 15000, initialBalance: 15000 },
  { id: 'a11', name: '遠東', type: 'general', balance: 12000, initialBalance: 12000 },
  { id: 'a12', name: '星展', type: 'general', balance: 9500, initialBalance: 10000 },
  { id: 'a13', name: '兆豐', type: 'general', balance: 22000, initialBalance: 22000 },
  { id: 'a14', name: '華南', type: 'general', balance: 8600, initialBalance: 8600 },
  { id: 'a15', name: 'Line Bank', type: 'general', balance: 35800, initialBalance: 30000 },
  { id: 'a16', name: 'LinePay\nMoney', type: 'general', balance: 3250, initialBalance: 0 },
  { id: 'a17', name: 'iPassMoney', type: 'general', balance: 1680, initialBalance: 0 },
  { id: 'a18', name: '全支付', type: 'general', balance: 920, initialBalance: 0 },
  // 股票帳戶 (2)
  { id: 'a19', name: '永豐股', type: 'stock', balance: 215000, initialBalance: 200000 },
  { id: 'a20', name: '國泰股', type: 'stock', balance: 148000, initialBalance: 140000 },
  // 信用卡帳戶 (7)
  { id: 'a21', name: '永豐信用卡', type: 'credit_card', balance: -6840, initialBalance: 0 },
  { id: 'a22', name: '國泰信用卡', type: 'credit_card', balance: -2150, initialBalance: 0 },
  { id: 'a23', name: '台新信用卡', type: 'credit_card', balance: -1480, initialBalance: 0 },
  { id: 'a24', name: '中信信用卡', type: 'credit_card', balance: -3200, initialBalance: 0 },
  { id: 'a25', name: '星展信用卡', type: 'credit_card', balance: 0, initialBalance: 0 },
  { id: 'a26', name: '聯邦信用卡', type: 'credit_card', balance: -890, initialBalance: 0 },
  { id: 'a27', name: '遠東信用卡', type: 'credit_card', balance: 0, initialBalance: 0 },
] as const;

export const MOCK_EXPENSE_CATEGORIES: readonly MockCategory[] = [
  { id: 'c1', name: '早餐', type: 'expense', icon: 'restaurant-outline', color: '#FB923C' },
  { id: 'c2', name: '午餐', type: 'expense', icon: 'restaurant-outline', color: '#F97316' },
  { id: 'c3', name: '晚餐', type: 'expense', icon: 'restaurant-outline', color: '#EA580C' },
  { id: 'c4', name: '零食', type: 'expense', icon: 'cafe-outline', color: '#F59E0B' },
  { id: 'c5', name: '生活用品', type: 'expense', icon: 'cart-outline', color: '#3B82F6' },
  { id: 'c6', name: '藥粧品', type: 'expense', icon: 'sparkles-outline', color: '#D946EF' },
  { id: 'c7', name: '交通', type: 'expense', icon: 'bus-outline', color: '#10B981' },
  { id: 'c8', name: '服飾', type: 'expense', icon: 'shirt-outline', color: '#6366F1' },
  { id: 'c9', name: '醫療', type: 'expense', icon: 'medkit-outline', color: '#EF4444' },
  { id: 'c10', name: '3C', type: 'expense', icon: 'laptop-outline', color: '#0EA5E9' },
  { id: 'c11', name: '娛樂', type: 'expense', icon: 'game-controller-outline', color: '#8B5CF6' },
  { id: 'c12', name: '家庭支出', type: 'expense', icon: 'home-outline', color: '#CA8A04' },
  { id: 'c13', name: '孝親費', type: 'expense', icon: 'home-outline', color: '#EAB308' },
  { id: 'c14', name: '女朋友', type: 'expense', icon: 'heart-outline', color: '#EC4899' },
  { id: 'c15', name: '保險', type: 'expense', icon: 'shield-checkmark-outline', color: '#14B8A6' },
  { id: 'c16', name: '學貸', type: 'expense', icon: 'school-outline', color: '#0891B2' },
  { id: 'c17', name: '進修', type: 'expense', icon: 'school-outline', color: '#2563EB' },
  { id: 'c18', name: '投資', type: 'expense', icon: 'trending-up-outline', color: '#059669' },
  { id: 'c19', name: '其他', type: 'expense', icon: 'pricetag-outline', color: '#84CC16' },
  { id: 'c20', name: '未知', type: 'expense', icon: 'help-circle-outline', color: '#64748B' },
] as const;

export const MOCK_INCOME_CATEGORIES: readonly MockCategory[] = [
  { id: 'i1', name: '薪資', type: 'income', icon: 'cash-outline', color: '#16A34A' },
  { id: 'i2', name: '投資', type: 'income', icon: 'trending-up-outline', color: '#0EA5E9' },
  { id: 'i3', name: '其他', type: 'income', icon: 'pricetag-outline', color: '#F59E0B' },
] as const;

export const MOCK_DAY_GROUPS: readonly MockDayGroup[] = [
  {
    dateLabel: '12/07 (週一)',
    dayExpense: 425,
    dayIncome: 0,
    items: [
      {
        id: 't1',
        dateLabel: '2026/12/07 (週一)',
        type: 'expense',
        account: '現金',
        category: '午餐',
        categoryIcon: 'restaurant-outline',
        categoryColor: '#F97316',
        amount: 165,
        note: '排骨便當+無糖綠',
      },
      {
        id: 't2',
        dateLabel: '2026/12/07 (週一)',
        type: 'expense',
        account: '永豐信用卡',
        category: '交通',
        categoryIcon: 'bus-outline',
        categoryColor: '#10B981',
        amount: 260,
        note: '捷運定期票加值',
      },
    ],
  },
  {
    dateLabel: '12/06 (週日)',
    dayExpense: 2222221,
    dayIncome: 0,
    items: [
      {
        id: 'tb1',
        dateLabel: '2026/12/06 (週日)',
        type: 'transfer',
        account: 'iPassMoney',
        toAccount: '永豐信用卡',
        amount: 123456,
        note: '長名稱互轉＋大金額測試',
      },
      {
        id: 'tb2',
        dateLabel: '2026/12/06 (週日)',
        type: 'transfer',
        account: 'LinePay\nMoney',
        toAccount: '中信信用卡',
        amount: 15800,
        note: '含換行帳戶互轉測試',
      },
      {
        id: 'tb3',
        dateLabel: '2026/12/06 (週日)',
        type: 'transfer',
        account: 'LinePay\nMoney',
        toAccount: 'iPassMoney',
        amount: 1234567,
        note: '這是一段很長很長沒有換行的備註文字，用來測試明細列在字體放大時的自動換行與右側大金額對齊表現',
      },
      {
        id: 'tb4',
        dateLabel: '2026/12/06 (週日)',
        type: 'expense',
        account: 'LinePay\nMoney',
        category: '生活用品',
        categoryIcon: 'cart-outline',
        categoryColor: '#3B82F6',
        amount: 987654,
        note: '含換行帳戶標籤＋大金額支出測試',
      },
      {
        id: 'tb5',
        dateLabel: '2026/12/06 (週日)',
        type: 'expense',
        account: '永豐信用卡',
        category: '家庭支出',
        categoryIcon: 'home-outline',
        categoryColor: '#CA8A04',
        amount: 1234567,
        note: '長類別＋長帳戶＋七位數金額擠壓測試',
      },
    ],
  },
  {
    dateLabel: '12/05 (週六)',
    dayExpense: 1898,
    dayIncome: 58000,
    items: [
      {
        id: 't3',
        dateLabel: '2026/12/05 (週六)',
        type: 'income',
        account: '永豐',
        category: '薪資',
        categoryIcon: 'cash-outline',
        categoryColor: '#16A34A',
        amount: 58000,
        note: '11月薪資入帳',
      },
      {
        id: 't4',
        dateLabel: '2026/12/05 (週六)',
        type: 'expense',
        account: '郵局',
        category: '生活用品',
        categoryIcon: 'cart-outline',
        categoryColor: '#3B82F6',
        amount: 518,
        note: '茶葉 300\nHDMI 線 218\n全家取貨',
      },
      {
        id: 't5',
        dateLabel: '2026/12/05 (週六)',
        type: 'expense',
        account: '永豐信用卡',
        category: '女朋友',
        categoryIcon: 'heart-outline',
        categoryColor: '#EC4899',
        amount: 1380,
        note: '週末聚餐+看電影',
      },
    ],
  },
  {
    dateLabel: '12/04 (週五)',
    dayExpense: 0,
    dayIncome: 0,
    items: [
      {
        id: 't6',
        dateLabel: '2026/12/04 (週五)',
        type: 'transfer',
        account: '永豐',
        toAccount: '永豐信用卡',
        amount: 12325,
        note: '繳11月卡費',
      },
      {
        id: 't7',
        dateLabel: '2026/12/04 (週五)',
        type: 'transfer',
        account: '臺銀',
        toAccount: '現金',
        amount: 10000,
        note: '',
      },
    ],
  },
  {
    dateLabel: '12/02 (週三)',
    dayExpense: 3650,
    dayIncome: 1240,
    items: [
      {
        id: 't8',
        dateLabel: '2026/12/02 (週三)',
        type: 'income',
        account: '永豐股',
        category: '投資',
        categoryIcon: 'trending-up-outline',
        categoryColor: '#0EA5E9',
        amount: 1240,
        note: '0050 配息',
      },
      {
        id: 't9',
        dateLabel: '2026/12/02 (週三)',
        type: 'expense',
        account: '國泰信用卡',
        category: '3C',
        categoryIcon: 'laptop-outline',
        categoryColor: '#0EA5E9',
        amount: 2450,
        note: 'USB-C Hub + 充電頭',
      },
      {
        id: 't10',
        dateLabel: '2026/12/02 (週三)',
        type: 'expense',
        account: '現金',
        category: '午餐',
        categoryIcon: 'restaurant-outline',
        categoryColor: '#F97316',
        amount: 1200,
        note: '採買水果與牛奶',
      },
    ],
  },
] as const;

function pickMockTransactions(ids: readonly string[]): MockTransaction[] {
  const allItems = MOCK_DAY_GROUPS.flatMap((group) => group.items);
  return ids
    .map((id) => allItems.find((item) => item.id === id))
    .filter((item): item is MockTransaction => item !== undefined);
}

export const MOCK_EXPENSE_STATS: readonly MockCategoryStat[] = [
  {
    category: '午餐',
    icon: 'restaurant-outline',
    color: '#F97316',
    amount: 8420,
    percent: 34.4,
    count: 14,
    items: pickMockTransactions(['t1', 't10']),
  },
  {
    category: '生活用品',
    icon: 'cart-outline',
    color: '#3B82F6',
    amount: 4680,
    percent: 19.1,
    count: 5,
    items: pickMockTransactions(['t4']),
  },
  {
    category: '3C',
    icon: 'laptop-outline',
    color: '#0EA5E9',
    amount: 3450,
    percent: 14.1,
    count: 2,
    items: pickMockTransactions(['t9']),
  },
  {
    category: '女朋友',
    icon: 'heart-outline',
    color: '#EC4899',
    amount: 3120,
    percent: 12.7,
    count: 3,
    items: pickMockTransactions(['t5']),
  },
  {
    category: '交通',
    icon: 'bus-outline',
    color: '#10B981',
    amount: 2380,
    percent: 9.7,
    count: 6,
    items: pickMockTransactions(['t2']),
  },
  {
    category: '零食',
    icon: 'cafe-outline',
    color: '#F59E0B',
    amount: 780,
    percent: 3.2,
    count: 4,
    items: [],
  },
  {
    category: '醫療',
    icon: 'medkit-outline',
    color: '#EF4444',
    amount: 690,
    percent: 2.8,
    count: 2,
    items: [],
  },
  {
    category: '藥粧品',
    icon: 'sparkles-outline',
    color: '#D946EF',
    amount: 510,
    percent: 2.1,
    count: 1,
    items: [],
  },
  {
    category: '服飾',
    icon: 'shirt-outline',
    color: '#6366F1',
    amount: 470,
    percent: 1.9,
    count: 1,
    items: [],
  },
] as const;

export const MOCK_INCOME_STATS: readonly MockCategoryStat[] = [
  {
    category: '薪資',
    icon: 'cash-outline',
    color: '#16A34A',
    amount: 58000,
    percent: 96.3,
    count: 1,
    items: pickMockTransactions(['t3']),
  },
  {
    category: '投資',
    icon: 'trending-up-outline',
    color: '#0EA5E9',
    amount: 1240,
    percent: 2.1,
    count: 1,
    items: pickMockTransactions(['t8']),
  },
  {
    category: '其他',
    icon: 'pricetag-outline',
    color: '#F59E0B',
    amount: 980,
    percent: 1.6,
    count: 2,
    items: [],
  },
] as const;

export interface MockMonthData {
  expenseTotal: number;
  incomeTotal: number;
  groups: readonly MockDayGroup[];
}

export const MOCK_MONTHS_BY_KEY: Readonly<Record<string, MockMonthData>> = {
  '2026-12': {
    expenseTotal: 22050,
    incomeTotal: 60220,
    groups: MOCK_DAY_GROUPS,
  },
  '2026-11': {
    expenseTotal: 18460,
    incomeTotal: 58000,
    groups: [
      {
        dateLabel: '11/28 (週六)',
        dayExpense: 1850,
        dayIncome: 0,
        items: [
          {
            id: 'n1',
            dateLabel: '2026/11/28 (週六)',
            type: 'expense',
            account: '永豐信用卡',
            category: '女朋友',
            categoryIcon: 'heart-outline',
            categoryColor: '#EC4899',
            amount: 1620,
            note: '週年紀念晚餐',
          },
          {
            id: 'n2',
            dateLabel: '2026/11/28 (週六)',
            type: 'expense',
            account: '現金',
            category: '零食',
            categoryIcon: 'cafe-outline',
            categoryColor: '#F59E0B',
            amount: 230,
            note: '手搖飲+雞排',
          },
        ],
      },
      {
        dateLabel: '11/15 (週日)',
        dayExpense: 12000,
        dayIncome: 0,
        items: [
          {
            id: 'n3',
            dateLabel: '2026/11/15 (週日)',
            type: 'expense',
            account: '郵局',
            category: '孝親費',
            categoryIcon: 'home-outline',
            categoryColor: '#EAB308',
            amount: 12000,
            note: '11月孝親費轉帳',
          },
        ],
      },
      {
        dateLabel: '11/05 (週四)',
        dayExpense: 0,
        dayIncome: 58000,
        items: [
          {
            id: 'n4',
            dateLabel: '2026/11/05 (週四)',
            type: 'income',
            account: '永豐',
            category: '薪資',
            categoryIcon: 'cash-outline',
            categoryColor: '#16A34A',
            amount: 58000,
            note: '10月薪資入帳',
          },
          {
            id: 'n5',
            dateLabel: '2026/11/05 (週四)',
            type: 'transfer',
            account: '永豐',
            toAccount: '永豐股',
            amount: 15000,
            note: '定期定額 0050',
          },
        ],
      },
    ],
  },
  '2026-10': {
    expenseTotal: 15320,
    incomeTotal: 59500,
    groups: [
      {
        dateLabel: '10/22 (週四)',
        dayExpense: 3290,
        dayIncome: 0,
        items: [
          {
            id: 'o1',
            dateLabel: '2026/10/22 (週四)',
            type: 'expense',
            account: '國泰信用卡',
            category: '服飾',
            categoryIcon: 'shirt-outline',
            categoryColor: '#6366F1',
            amount: 3290,
            note: 'Uniqlo 外套+長褲',
          },
        ],
      },
      {
        dateLabel: '10/05 (週一)',
        dayExpense: 0,
        dayIncome: 59500,
        items: [
          {
            id: 'o2',
            dateLabel: '2026/10/05 (週一)',
            type: 'income',
            account: '永豐',
            category: '薪資',
            categoryIcon: 'cash-outline',
            categoryColor: '#16A34A',
            amount: 58000,
            note: '9月薪資入帳',
          },
          {
            id: 'o3',
            dateLabel: '2026/10/05 (週一)',
            type: 'income',
            account: '永豐',
            category: '其他',
            categoryIcon: 'pricetag-outline',
            categoryColor: '#F59E0B',
            amount: 1500,
            note: '發票中獎',
          },
        ],
      },
    ],
  },
} as const;

export function formatCurrency(amount: number): string {
  const abs = Math.abs(amount).toLocaleString('en-US');
  return amount < 0 ? `-$${abs}` : `$${abs}`;
}
