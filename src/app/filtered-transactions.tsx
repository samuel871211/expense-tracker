import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { type FC, useEffect, useRef, useState } from 'react';
import {
  Alert,
  type FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DayGroupList, type DayListRow } from '@/components/day-group-list';
import { MonthBar } from '@/components/month-bar';
import { MonthlySummaryCard } from '@/components/monthly-summary-card';
import { usePalette } from '@/constants/palette';
import { useDataSync } from '@/db/provider';
import { getAccountById, getFilteredTransactions } from '@/db/repository';
import { CATEGORY_TYPE, type DayGroup } from '@/db/types';
import { t } from '@/i18n';
import { formatCurrency, padTwo } from '@/utils/format';

const FILTER_MODE = {
  account: 'account',
  category: 'category',
} as const;

const MONTH_STEP = {
  prev: -1,
  next: 1,
} as const;

type MonthStep = (typeof MONTH_STEP)[keyof typeof MONTH_STEP];

const FilteredTransactionsScreen: FC = () => {
  const db = useSQLiteContext();
  const { version } = useDataSync();
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    mode?: string;
    accountId?: string;
    categoryId?: string;
    title?: string;
    txType?: string;
    year?: string;
    month?: string;
  }>();

  const mode =
    params.mode === FILTER_MODE.category
      ? FILTER_MODE.category
      : FILTER_MODE.account;
  const accountId = params.accountId ? Number(params.accountId) : undefined;
  const categoryId = params.categoryId ? Number(params.categoryId) : undefined;
  const txType =
    params.txType === CATEGORY_TYPE.income
      ? CATEGORY_TYPE.income
      : CATEGORY_TYPE.expense;

  const [year, setYear] = useState(() => {
    const parsed = params.year ? Number(params.year) : NaN;
    return Number.isInteger(parsed) ? parsed : new Date().getFullYear();
  });
  const [month, setMonth] = useState(() => {
    const parsed = params.month ? Number(params.month) : NaN;
    return Number.isInteger(parsed) && parsed >= 1 && parsed <= 12
      ? parsed
      : new Date().getMonth() + 1;
  });

  const listRef = useRef<FlatList<DayListRow>>(null);
  const [liveAccountName, setLiveAccountName] = useState<string | null>(null);
  const [filteredData, setFilteredData] = useState<{
    total: number;
    incomeTotal: number;
    expenseTotal: number;
    count: number;
    groups: DayGroup[];
  }>({
    total: 0,
    incomeTotal: 0,
    expenseTotal: 0,
    count: 0,
    groups: [],
  });

  // 與外部 SQLite 同步：月份、篩選條件或資料異動時非同步查詢明細與月度收支彙總
  useEffect(() => {
    let active = true;
    getFilteredTransactions({
      db,
      year,
      month,
      accountId: mode === FILTER_MODE.account ? accountId : undefined,
      categoryId: mode === FILTER_MODE.category ? categoryId : undefined,
      txType: mode === FILTER_MODE.category ? txType : undefined,
    })
      .then((res) => {
        if (active) setFilteredData(res);
      })
      .catch((error) => {
        console.error('[FilteredTransactionsScreen] 載入篩選明細失敗', error);
        if (active) Alert.alert(t('common.error'), t('common.loadError'));
      });

    if (mode === FILTER_MODE.account && accountId !== undefined) {
      getAccountById(db, accountId)
        .then((acc) => {
          if (!active) return;
          if (!acc) {
            router.back();
            return;
          }
          setLiveAccountName(acc.name);
        })
        .catch((error) => {
          console.error('[FilteredTransactionsScreen] 載入帳戶資訊失敗', error);
        });
    }

    return () => {
      active = false;
    };
  }, [db, year, month, mode, accountId, categoryId, txType, version]);

  function shiftMonth(delta: MonthStep) {
    const d = new Date(year, month - 1 + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth() + 1);
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }

  const rawTitle =
    mode === FILTER_MODE.account && liveAccountName !== null
      ? liveAccountName
      : (params.title ?? t('tab.transactions'));
  const displayTitle = rawTitle.replace(/\n/g, '');
  const categoryAmountColor =
    txType === CATEGORY_TYPE.income ? palette.income : palette.expense;

  const summaryHeader =
    mode === FILTER_MODE.account ? (
      <MonthlySummaryCard
        incomeTotal={filteredData.incomeTotal}
        expenseTotal={filteredData.expenseTotal}
      />
    ) : (
      <View
        style={[
          styles.summaryBar,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}>
        <View style={styles.summaryLeft}>
          <Text style={[styles.summaryLabel, { color: palette.textSecondary }]}>
            {t('filtered.monthlyTotal')}
          </Text>
          <Text style={[styles.summaryAmount, { color: categoryAmountColor }]}>
            {formatCurrency(filteredData.total)}
          </Text>
        </View>
        <Text style={[styles.countText, { color: palette.textSecondary }]}>
          {t('common.monthCount', { count: filteredData.count })}
        </Text>
      </View>
    );

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <Stack.Screen
        options={{
          title: displayTitle,
          headerRight:
            mode === FILTER_MODE.account && accountId !== undefined
              ? () => (
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: '/account-form',
                        params: {
                          mode: 'edit',
                          id: String(accountId),
                        },
                      })
                    }
                    hitSlop={10}
                    style={({ pressed }) => ({
                      padding: 6,
                      opacity: pressed ? 0.55 : 1,
                    })}>
                    <Ionicons
                      name="create-outline"
                      size={21}
                      color={palette.primary}
                    />
                  </Pressable>
                )
              : undefined,
        }}
      />

      <MonthBar
        monthLabel={t('common.monthFormat', { year, month: padTwo(month) })}
        onPrev={() => shiftMonth(MONTH_STEP.prev)}
        onNext={() => shiftMonth(MONTH_STEP.next)}
      />

      <DayGroupList
        listRef={listRef}
        groups={filteredData.groups}
        ListHeaderComponent={summaryHeader}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 16) + 12 },
        ]}
      />
    </View>
  );
};

export default FilteredTransactionsScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 12,
    paddingHorizontal: 16,
  },
  summaryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  summaryLeft: {
    gap: 2,
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  summaryAmount: {
    fontSize: 20,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  countText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
