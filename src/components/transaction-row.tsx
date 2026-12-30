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
        <Text
          style={[styles.title, { color: palette.text }]}
          numberOfLines={isTransfer ? 2 : 1}>
          {isTransfer ? `${item.account} → ${item.toAccount}` : item.category}
        </Text>

        {(!isTransfer || showDate) && (
          <View style={styles.metaRow}>
            {!isTransfer && (
              <View
                style={[
                  styles.accountPill,
                  { backgroundColor: palette.surfaceSecondary },
                ]}>
                <Text
                  style={[
                    styles.accountPillText,
                    { color: palette.textSecondary },
                  ]}
                  numberOfLines={1}>
                  {item.account}
                </Text>
              </View>
            )}
            {showDate && (
              <Text style={[styles.dateText, { color: palette.textMuted }]}>
                {item.dateLabel}
              </Text>
            )}
          </View>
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
    minWidth: 0,
    gap: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  title: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
  },
  accountPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    maxWidth: '100%',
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
    flexShrink: 0,
    marginTop: 2,
  },
});
