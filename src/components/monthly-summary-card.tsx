import { type FC } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { usePalette } from '@/constants/palette';
import { useLanguage } from '@/i18n/provider';
import { formatCurrency } from '@/utils/format';

export interface MonthlySummaryCardProps {
  incomeTotal: number;
  expenseTotal: number;
  isSearchSummary?: boolean;
}

export const MonthlySummaryCard: FC<MonthlySummaryCardProps> = ({
  incomeTotal,
  expenseTotal,
  isSearchSummary = false,
}) => {
  const palette = usePalette();
  const { t } = useLanguage();
  const balanceTotal = incomeTotal - expenseTotal;

  const incomeLabel = isSearchSummary
    ? t('transactions.totalIncome')
    : t('transactions.monthlyIncome');
  const expenseLabel = isSearchSummary
    ? t('transactions.totalExpense')
    : t('transactions.monthlyExpense');
  const balanceLabel = isSearchSummary
    ? t('transactions.totalBalance')
    : t('transactions.monthlyBalance');

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: palette.surface, borderColor: palette.border },
      ]}>
      <View style={styles.item}>
        <Text style={[styles.label, { color: palette.textSecondary }]}>
          {incomeLabel}
        </Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
          style={[styles.value, { color: palette.income }]}>
          {formatCurrency(incomeTotal)}
        </Text>
      </View>

      <Text style={[styles.operator, { color: palette.textMuted }]}>−</Text>

      <View style={styles.item}>
        <Text style={[styles.label, { color: palette.textSecondary }]}>
          {expenseLabel}
        </Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
          style={[styles.value, { color: palette.expense }]}>
          {formatCurrency(expenseTotal)}
        </Text>
      </View>

      <Text style={[styles.operator, { color: palette.textMuted }]}>=</Text>

      <View style={styles.item}>
        <Text style={[styles.label, { color: palette.textSecondary }]}>
          {balanceLabel}
        </Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
          style={[styles.value, { color: palette.text }]}>
          {formatCurrency(balanceTotal)}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 14,
    paddingHorizontal: 10,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  label: {
    fontSize: 12,
    fontWeight: '500',
  },
  value: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  operator: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600',
    paddingHorizontal: 2,
  },
});
