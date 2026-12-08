import { Ionicons } from '@expo/vector-icons';
import type { FC } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { usePalette } from '@/constants/palette';
import { TRANSACTION_TYPE, type TransactionItem } from '@/db/types';
import { formatCurrency } from '@/utils/format';

interface TransactionRowProps {
  item: TransactionItem;
  showDate?: boolean;
  highlighted?: boolean;
  onPress?: () => void;
}

export const TransactionRow: FC<TransactionRowProps> = ({
  item,
  showDate = false,
  highlighted = false,
  onPress,
}) => {
  const palette = usePalette();

  const isTransfer = item.type === TRANSACTION_TYPE.transfer;
  const isIncome = item.type === TRANSACTION_TYPE.income;

  const amountColor = (() => {
    if (isTransfer) return palette.transfer;
    if (isIncome) return palette.income;
    return palette.expense;
  })();

  const amountPrefix = (() => {
    if (isTransfer) return '';
    if (isIncome) return '+';
    return '-';
  })();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: highlighted ? palette.primarySoft : palette.surface,
          opacity: pressed ? 0.72 : 1,
        },
        highlighted && {
          borderLeftWidth: 4,
          borderLeftColor: palette.primary,
          paddingLeft: 10,
        },
      ]}>
      <View
        style={[
          styles.badge,
          {
            backgroundColor: isTransfer
              ? palette.transferSoft
              : (item.categoryColor ?? palette.primary) + '20',
          },
        ]}>
        {isTransfer ? (
          <Ionicons name="swap-horizontal" size={18} color={palette.transfer} />
        ) : (
          <Ionicons
            name={item.categoryIcon ?? 'pricetag-outline'}
            size={18}
            color={item.categoryColor ?? palette.primary}
          />
        )}
      </View>

      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: palette.text }]} numberOfLines={1}>
            {isTransfer ? `${item.account} → ${item.toAccount}` : item.category}
          </Text>
          {!isTransfer && (
            <View style={[styles.accountPill, { backgroundColor: palette.surfaceSecondary }]}>
              <Text style={[styles.accountPillText, { color: palette.textSecondary }]}>
                {item.account}
              </Text>
            </View>
          )}
        </View>

        {showDate && (
          <Text style={[styles.dateText, { color: palette.textMuted }]}>
            {item.dateLabel}
          </Text>
        )}

        {item.note !== '' && (
          <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
            {item.note}
          </Text>
        )}
      </View>

      <Text style={[styles.amount, { color: amountColor }]}>
        {amountPrefix}
        {formatCurrency(item.amount)}
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 12,
  },
  badge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  body: {
    flex: 1,
    gap: 3,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 22,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    flexShrink: 1,
  },
  accountPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  accountPillText: {
    fontSize: 11,
    fontWeight: '500',
  },
  dateText: {
    fontSize: 12,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
  },
  amount: {
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
});
