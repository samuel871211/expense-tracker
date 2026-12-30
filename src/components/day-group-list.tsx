import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import {
  type FC,
  type ReactElement,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  FlatList,
  Platform,
  type StyleProp,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';

import { TransactionRow } from '@/components/transaction-row';
import { usePalette } from '@/constants/palette';
import { useDataSync } from '@/db/provider';
import { getSetting } from '@/db/repository';
import { SETTING_KEY } from '@/db/schema';
import {
  DEFAULT_TRANSACTION_NOTE_DISPLAY,
  DEFAULT_TRANSACTION_ROW_LAYOUT,
  type DayGroup,
  parseTransactionNoteDisplay,
  parseTransactionRowLayout,
  type TransactionItem,
  type TransactionNoteDisplay,
  type TransactionRowLayout,
} from '@/db/types';
import { t } from '@/i18n';
import { formatCurrency } from '@/utils/format';

const ROW_KIND = {
  header: 'header',
  item: 'item',
} as const;

export type DayListRow =
  | {
      kind: typeof ROW_KIND.header;
      key: string;
      date: string;
      dateLabel: string;
      dayIncome: number;
      dayExpense: number;
    }
  | {
      kind: typeof ROW_KIND.item;
      key: string;
      item: TransactionItem;
      isFirstInDay: boolean;
      isLastInDay: boolean;
    };

export interface ScrollTarget {
  id: string;
  key: string;
}

interface DayGroupListProps {
  groups: readonly DayGroup[];
  listRef?: RefObject<FlatList<DayListRow> | null>;
  ListHeaderComponent?: ReactElement;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  highlightedId?: string | null;
  scrollTarget?: ScrollTarget | null;
  emptyText?: string;
  keyboardShouldPersistTaps?: 'always' | 'never' | 'handled';
}

function flattenDayGroups(groups: readonly DayGroup[]): DayListRow[] {
  const rows: DayListRow[] = [];
  for (const group of groups) {
    rows.push({
      kind: ROW_KIND.header,
      key: `h-${group.date}`,
      date: group.date,
      dateLabel: group.dateLabel,
      dayIncome: group.dayIncome,
      dayExpense: group.dayExpense,
    });
    const total = group.items.length;
    for (let i = 0; i < total; i += 1) {
      const item = group.items[i];
      rows.push({
        kind: ROW_KIND.item,
        key: `tx-${item.id}`,
        item,
        isFirstInDay: i === 0,
        isLastInDay: i === total - 1,
      });
    }
  }
  return rows;
}

export const DayGroupList: FC<DayGroupListProps> = ({
  groups,
  listRef,
  ListHeaderComponent,
  style,
  contentContainerStyle,
  highlightedId = null,
  scrollTarget = null,
  emptyText,
  keyboardShouldPersistTaps = 'handled',
}) => {
  const db = useSQLiteContext();
  const { version } = useDataSync();
  const palette = usePalette();
  const internalRef = useRef<FlatList<DayListRow>>(null);
  const activeRef = listRef ?? internalRef;
  const lastHandledKeyRef = useRef<string | null>(null);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [rowLayout, setRowLayout] = useState<TransactionRowLayout>(
    DEFAULT_TRANSACTION_ROW_LAYOUT,
  );
  const [noteDisplay, setNoteDisplay] = useState<TransactionNoteDisplay>(
    DEFAULT_TRANSACTION_NOTE_DISPLAY,
  );

  const rows = flattenDayGroups(groups);

  // 與外部 SQLite 同步：讀取明細頁版面樣式與備註顯示設定
  useEffect(() => {
    let active = true;
    Promise.all([
      getSetting(db, SETTING_KEY.transactionRowLayout),
      getSetting(db, SETTING_KEY.transactionNoteDisplay),
    ])
      .then(([rawLayout, rawNoteDisplay]) => {
        if (!active) return;
        setRowLayout(parseTransactionRowLayout(rawLayout));
        setNoteDisplay(parseTransactionNoteDisplay(rawNoteDisplay));
      })
      .catch((error) => {
        console.error('[DayGroupList] 載入明細版面設定失敗', error);
      });
    return () => {
      active = false;
    };
  }, [db, version]);

  // 元件卸載時清除 scrollToIndex 重試 timer，避免卸載後操作列表
  useEffect(() => {
    return () => {
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    };
  }, []);

  // 當跳轉目標或清單資料更新時，捲動 FlatList 至精準交易列（若為該日第一筆則連同日期標頭一起對齊）
  useEffect(() => {
    if (!scrollTarget || lastHandledKeyRef.current === scrollTarget.key) return;
    const itemIdx = rows.findIndex(
      (r) => r.kind === ROW_KIND.item && String(r.item.id) === scrollTarget.id,
    );
    if (itemIdx < 0) return;

    lastHandledKeyRef.current = scrollTarget.key;
    const row = rows[itemIdx];
    const targetIdx =
      row.kind === ROW_KIND.item && row.isFirstInDay && itemIdx > 0
        ? itemIdx - 1
        : itemIdx;

    requestAnimationFrame(() => {
      activeRef.current?.scrollToIndex({
        index: targetIdx,
        animated: true,
        viewPosition: 0,
      });
    });
  }, [rows, scrollTarget, activeRef]);

  function renderRow({ item: row }: { item: DayListRow }) {
    if (row.kind === ROW_KIND.header) {
      return (
        <View style={styles.dayHeader}>
          <Text style={[styles.dayTitle, { color: palette.textSecondary }]}>
            {row.dateLabel}
          </Text>
          <View style={styles.daySubtotals}>
            {row.dayIncome > 0 && (
              <Text style={[styles.daySubText, { color: palette.income }]}>
                +{formatCurrency(row.dayIncome)}
              </Text>
            )}
            {row.dayExpense > 0 && (
              <Text style={[styles.daySubText, { color: palette.expense }]}>
                -{formatCurrency(row.dayExpense)}
              </Text>
            )}
          </View>
        </View>
      );
    }

    const itemIdStr = String(row.item.id);
    return (
      <View
        style={[
          styles.rowCardSlice,
          {
            backgroundColor: palette.surface,
            borderColor: palette.border,
          },
          row.isFirstInDay && styles.rowCardFirst,
          row.isLastInDay && styles.rowCardLast,
        ]}>
        <TransactionRow
          item={row.item}
          highlighted={highlightedId === itemIdStr}
          layout={rowLayout}
          noteDisplay={noteDisplay}
          onPress={() =>
            router.push({
              pathname: '/transaction-form',
              params: { mode: 'edit', id: itemIdStr },
            })
          }
        />
        {!row.isLastInDay && (
          <View
            style={[styles.rowSeparator, { backgroundColor: palette.border }]}
          />
        )}
      </View>
    );
  }

  return (
    <FlatList
      ref={activeRef}
      data={rows}
      extraData={`${rowLayout}:${noteDisplay}`}
      keyExtractor={(row) => row.key}
      renderItem={renderRow}
      ListHeaderComponent={ListHeaderComponent}
      ListHeaderComponentStyle={
        ListHeaderComponent ? styles.headerSpacing : undefined
      }
      ListEmptyComponent={
        <View style={styles.emptyWrap}>
          <Text style={[styles.emptyText, { color: palette.textMuted }]}>
            {emptyText ?? t('transactions.emptyMonth')}
          </Text>
        </View>
      }
      style={style}
      contentContainerStyle={contentContainerStyle}
      keyboardShouldPersistTaps={keyboardShouldPersistTaps}
      showsVerticalScrollIndicator={false}
      initialNumToRender={14}
      maxToRenderPerBatch={12}
      updateCellsBatchingPeriod={30}
      windowSize={7}
      removeClippedSubviews={Platform.OS === 'android'}
      onScrollToIndexFailed={(info) => {
        activeRef.current?.scrollToOffset({
          offset: info.averageItemLength * info.index,
          animated: false,
        });
        if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
        retryTimerRef.current = setTimeout(() => {
          activeRef.current?.scrollToIndex({
            index: info.index,
            animated: true,
            viewPosition: 0,
          });
        }, 120);
      }}
    />
  );
};

const styles = StyleSheet.create({
  headerSpacing: {
    marginBottom: 16,
  },
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginBottom: 6,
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
  rowCardSlice: {
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  rowCardFirst: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  rowCardLast: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    marginBottom: 16,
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
