import { Stack, useLocalSearchParams } from 'expo-router';
import type { FC } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DayGroupList } from '@/components/day-group-list';
import { MonthBar } from '@/components/month-bar';
import { usePalette } from '@/constants/palette';
import { CATEGORY_TYPE, formatCurrency, MOCK_DAY_GROUPS } from '@/data/mock';
import { t } from '@/i18n';

const FILTER_MODE = {
  account: 'account',
  category: 'category',
} as const;

const FilteredTransactionsScreen: FC = () => {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    mode?: string;
    title?: string;
    amount?: string;
    count?: string;
    txType?: string;
  }>();

  const mode =
    params.mode === FILTER_MODE.category
      ? FILTER_MODE.category
      : FILTER_MODE.account;
  const rawTitle =
    params.title ?? (mode === FILTER_MODE.category ? '午餐' : '現金');
  const displayTitle = rawTitle.replace(/\n/g, '');
  const numericAmount = Number(params.amount ?? '0');
  const txType =
    params.txType === CATEGORY_TYPE.income
      ? CATEGORY_TYPE.income
      : CATEGORY_TYPE.expense;

  const totalMockCount = MOCK_DAY_GROUPS.reduce(
    (sum, g) => sum + g.items.length,
    0,
  );
  const displayCount = params.count ? Number(params.count) : totalMockCount;

  const amountColor = (() => {
    if (mode === FILTER_MODE.account) {
      return numericAmount < 0 ? palette.expense : palette.text;
    }
    if (txType === CATEGORY_TYPE.income) {
      return palette.income;
    }
    return palette.expense;
  })();

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <Stack.Screen options={{ title: displayTitle }} />

      <MonthBar
        monthLabel={t('common.monthFormat', { year: 2026, month: '12' })}
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 16) + 12 },
        ]}
        showsVerticalScrollIndicator={false}>
        {/* Contextual Compact Summary Bar */}
        <View
          style={[
            styles.summaryBar,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}>
          <View style={styles.summaryLeft}>
            <Text
              style={[styles.summaryLabel, { color: palette.textSecondary }]}>
              {mode === 'account'
                ? t('filtered.currentBalance')
                : t('filtered.monthlyTotal')}
            </Text>
            <Text style={[styles.summaryAmount, { color: amountColor }]}>
              {formatCurrency(numericAmount)}
            </Text>
          </View>
          <Text style={[styles.countText, { color: palette.textSecondary }]}>
            {t('common.monthCount', { count: displayCount })}
          </Text>
        </View>

        <DayGroupList groups={MOCK_DAY_GROUPS} />
      </ScrollView>
    </View>
  );
};

export default FilteredTransactionsScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 16,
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
