import { Ionicons } from '@expo/vector-icons';
import type { FC } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { usePalette } from '@/constants/palette';
import {
  DEFAULT_TRANSACTION_NOTE_DISPLAY,
  DEFAULT_TRANSACTION_ROW_LAYOUT,
  TRANSACTION_NOTE_DISPLAY,
  TRANSACTION_ROW_LAYOUT,
  TRANSACTION_TYPE,
  type TransactionItem,
  type TransactionNoteDisplay,
  type TransactionRowLayout,
} from '@/db/types';
import { formatCurrency } from '@/utils/format';

interface TransactionRowProps {
  item: TransactionItem;
  showDate?: boolean;
  highlighted?: boolean;
  layout?: TransactionRowLayout;
  noteDisplay?: TransactionNoteDisplay;
  onPress?: () => void;
}

export const TransactionRow: FC<TransactionRowProps> = ({
  item,
  showDate = false,
  highlighted = false,
  layout = DEFAULT_TRANSACTION_ROW_LAYOUT,
  noteDisplay = DEFAULT_TRANSACTION_NOTE_DISPLAY,
  onPress,
}) => {
  const palette = usePalette();

  const isTransfer = item.type === TRANSACTION_TYPE.transfer;
  const isIncome = item.type === TRANSACTION_TYPE.income;
  const isStacked = layout === TRANSACTION_ROW_LAYOUT.stacked;
  const hasVisibleNote =
    item.note !== '' && noteDisplay !== TRANSACTION_NOTE_DISPLAY.hidden;
  const noteMaxLines =
    noteDisplay === TRANSACTION_NOTE_DISPLAY.singleLine ? 1 : undefined;
  const hasMultipleLines =
    (!isTransfer && isStacked) || showDate || hasVisibleNote;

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
        !hasMultipleLines && styles.rowCentered,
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
          hasMultipleLines && styles.badgeTopOffset,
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
        <View style={styles.topRow}>
          <View style={styles.titleRow}>
            <Text style={[styles.title, { color: palette.text }]} numberOfLines={1}>
              {isTransfer ? `${item.account} → ${item.toAccount}` : item.category}
            </Text>
            {!isTransfer && !isStacked && (
              <View
                style={[
                  styles.accountPill,
                  { backgroundColor: palette.surfaceSecondary },
                ]}>
                <Text
                  style={[styles.accountPillText, { color: palette.textSecondary }]}>
                  {item.account}
                </Text>
              </View>
            )}
          </View>

          <Text style={[styles.amount, { color: amountColor }]}>
            {amountPrefix}
            {formatCurrency(item.amount)}
          </Text>
        </View>

        {!isTransfer && isStacked && (
          <View
            style={[
              styles.accountPill,
              styles.accountPillStacked,
              { backgroundColor: palette.surfaceSecondary },
            ]}>
            <Text
              style={[styles.accountPillText, { color: palette.textSecondary }]}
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

        {hasVisibleNote && (
          <Text
            style={[styles.subtitle, { color: palette.textSecondary }]}
            numberOfLines={noteMaxLines}>
            {item.note}
          </Text>
        )}
      </View>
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
  rowCentered: {
    alignItems: 'center',
  },
  badge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeTopOffset: {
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
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 22,
  },
  titleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
  accountPillStacked: {
    alignSelf: 'flex-start',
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
  },
});
