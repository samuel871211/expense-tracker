import { router } from 'expo-router';
import { type FC, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { TransactionRow } from '@/components/transaction-row';
import { usePalette } from '@/constants/palette';
import { formatCurrency, MockDayGroup } from '@/data/mock';
import { t } from '@/i18n';

interface DayGroupListProps {
  groups: readonly MockDayGroup[];
  highlightedId?: string | null;
  onItemLayout?: (itemId: string, yInList: number) => void;
}

export const DayGroupList: FC<DayGroupListProps> = ({
  groups,
  highlightedId = null,
  onItemLayout,
}) => {
  const palette = usePalette();
  const sectionYRef = useRef<Record<string, number>>({});
  const cardYRef = useRef<Record<string, number>>({});
  const itemLocalYRef = useRef<Record<string, Record<string, number>>>({});

  function reportGroupLayouts(dateLabel: string) {
    const sectionY = sectionYRef.current[dateLabel];
    const cardY = cardYRef.current[dateLabel];
    const itemsMap = itemLocalYRef.current[dateLabel];
    if (sectionY === undefined || cardY === undefined || !itemsMap) return;

    for (const [itemId, localY] of Object.entries(itemsMap)) {
      onItemLayout?.(itemId, sectionY + cardY + localY);
    }
  }

  if (groups.length === 0) {
    return (
      <View style={styles.emptyWrap}>
        <Text style={[styles.emptyText, { color: palette.textMuted }]}>
          {t('transactions.emptyMonth')}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {groups.map((group) => (
        <View
          key={group.dateLabel}
          style={styles.daySection}
          onLayout={(e) => {
            sectionYRef.current[group.dateLabel] = e.nativeEvent.layout.y;
            reportGroupLayouts(group.dateLabel);
          }}>
          <View style={styles.dayHeader}>
            <Text style={[styles.dayTitle, { color: palette.textSecondary }]}>
              {group.dateLabel}
            </Text>
            <View style={styles.daySubtotals}>
              {group.dayIncome > 0 && (
                <Text style={[styles.daySubText, { color: palette.income }]}>
                  {t('transactions.dayIncomePrefix')}{' '}
                  {formatCurrency(group.dayIncome)}
                </Text>
              )}
              {group.dayExpense > 0 && (
                <Text style={[styles.daySubText, { color: palette.expense }]}>
                  {t('transactions.dayExpensePrefix')}{' '}
                  {formatCurrency(group.dayExpense)}
                </Text>
              )}
            </View>
          </View>

          <View
            style={[
              styles.dayCard,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
            ]}
            onLayout={(e) => {
              cardYRef.current[group.dateLabel] = e.nativeEvent.layout.y;
              reportGroupLayouts(group.dateLabel);
            }}>
            {group.items.map((item, idx) => (
              <View
                key={item.id}
                onLayout={(e) => {
                  if (!itemLocalYRef.current[group.dateLabel]) {
                    itemLocalYRef.current[group.dateLabel] = {};
                  }
                  itemLocalYRef.current[group.dateLabel][item.id] =
                    e.nativeEvent.layout.y;
                  reportGroupLayouts(group.dateLabel);
                }}>
                <TransactionRow
                  item={item}
                  highlighted={highlightedId === item.id}
                  onPress={() =>
                    router.push({
                      pathname: '/transaction-form',
                      params: { mode: 'edit', id: item.id },
                    })
                  }
                />
                {idx < group.items.length - 1 && (
                  <View
                    style={[
                      styles.rowSeparator,
                      { backgroundColor: palette.border },
                    ]}
                  />
                )}
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  daySection: {
    gap: 6,
  },
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  dayTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  daySubtotals: {
    flexDirection: 'row',
    gap: 10,
  },
  daySubText: {
    fontSize: 12,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  dayCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  rowSeparator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 64,
  },
  emptyWrap: {
    paddingVertical: 48,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
  },
});
