import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { type FC, useEffect, useRef, useState } from 'react';
import {
  Alert,
  type FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  DayGroupList,
  type DayListRow,
  type ScrollTarget,
} from '@/components/day-group-list';
import { MonthBar } from '@/components/month-bar';
import { MonthlySummaryCard } from '@/components/monthly-summary-card';
import { usePalette } from '@/constants/palette';
import { useDataSync } from '@/db/provider';
import { getMonthTransactions } from '@/db/repository';
import type { DayGroup } from '@/db/types';
import { t } from '@/i18n';

const MONTH_STEP = {
  prev: -1,
  next: 1,
} as const;

type MonthStep = (typeof MONTH_STEP)[keyof typeof MONTH_STEP];

const TransactionsScreen: FC = () => {
  const db = useSQLiteContext();
  const { version } = useDataSync();
  const palette = usePalette();
  const params = useLocalSearchParams<{
    jumpYear?: string;
    jumpMonth?: string;
    highlightId?: string;
    jumpTs?: string;
  }>();

  const [year, setYear] = useState(() => new Date().getFullYear());
  const [month, setMonth] = useState(() => new Date().getMonth() + 1);
  const [searching, setSearching] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [scrollTarget, setScrollTarget] = useState<ScrollTarget | null>(null);
  const [monthData, setMonthData] = useState<{
    expenseTotal: number;
    incomeTotal: number;
    groups: DayGroup[];
  }>({
    expenseTotal: 0,
    incomeTotal: 0,
    groups: [],
  });

  const listRef = useRef<FlatList<DayListRow>>(null);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 與外部 SQLite 同步：月份、搜尋關鍵字或資料異動時非同步查詢當月交易
  useEffect(() => {
    let active = true;
    getMonthTransactions({
      db,
      year,
      month,
      keyword: searching ? keyword : undefined,
    })
      .then((data) => {
        if (active) setMonthData(data);
      })
      .catch((error) => {
        console.error('[TransactionsScreen] 載入交易明細失敗', error);
        if (active) Alert.alert(t('common.error'), t('common.loadError'));
      });
    return () => {
      active = false;
    };
  }, [db, year, month, searching, keyword, version]);

  // 元件卸載時清除高亮 timer，避免 memory leak 或更新已卸載狀態
  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    };
  }, []);

  // 監聽路由跳轉參數（Snackbar「查看」），切換月份並設定捲動定位目標與高亮狀態
  useEffect(() => {
    if (params.jumpYear && params.jumpMonth) {
      const y = Number(params.jumpYear);
      const m = Number(params.jumpMonth);
      if (!Number.isNaN(y) && !Number.isNaN(m)) {
        setYear(y);
        setMonth(m);
      }
    }
    if (params.highlightId) {
      const targetId = params.highlightId;
      const requestKey = `${targetId}:${params.jumpTs ?? ''}`;
      setSearching(false);
      setKeyword('');
      setHighlightedId(targetId);
      setScrollTarget({ id: targetId, key: requestKey });
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = setTimeout(() => {
        setHighlightedId((curr) => (curr === targetId ? null : curr));
      }, 3200);
    }
  }, [params.jumpYear, params.jumpMonth, params.highlightId, params.jumpTs]);

  function shiftMonth(delta: MonthStep) {
    setHighlightedId(null);
    setScrollTarget(null);
    const d = new Date(year, month - 1 + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth() + 1);
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }

  const monthLabel = t('common.monthFormat', {
    year,
    month: String(month).padStart(2, '0'),
  });

  function closeSearch() {
    setKeyword('');
    setSearching(false);
  }

  const isSearchSummary = searching && keyword.trim().length > 0;

  const summaryCard = (
    <MonthlySummaryCard
      incomeTotal={monthData.incomeTotal}
      expenseTotal={monthData.expenseTotal}
      isSearchSummary={isSearchSummary}
    />
  );

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: palette.headerBg }]}
      edges={['top']}>
      {searching ? (
        <View
          style={[
            styles.searchHeader,
            {
              backgroundColor: palette.headerBg,
              borderBottomColor: palette.border,
            },
          ]}>
          <View
            style={[
              styles.searchBox,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
            ]}>
            <Ionicons
              name="search-outline"
              size={18}
              color={palette.textMuted}
            />
            <TextInput
              value={keyword}
              onChangeText={setKeyword}
              placeholder={t('transactions.searchPlaceholder')}
              placeholderTextColor={palette.textMuted}
              autoFocus
              style={[styles.searchInput, { color: palette.text }]}
            />
            {keyword.length > 0 && (
              <Pressable onPress={() => setKeyword('')} hitSlop={8}>
                <Ionicons
                  name="close-circle"
                  size={18}
                  color={palette.textMuted}
                />
              </Pressable>
            )}
          </View>
          <Pressable onPress={closeSearch} hitSlop={8}>
            <Text style={[styles.cancelText, { color: palette.primary }]}>
              {t('common.cancel')}
            </Text>
          </Pressable>
        </View>
      ) : (
        <MonthBar
          monthLabel={monthLabel}
          onPrev={() => shiftMonth(MONTH_STEP.prev)}
          onNext={() => shiftMonth(MONTH_STEP.next)}
          rightAction={
            <Pressable
              onPress={() => setSearching(true)}
              hitSlop={10}
              style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}>
              <Ionicons name="search-outline" size={22} color={palette.text} />
            </Pressable>
          }
        />
      )}

      <DayGroupList
        listRef={listRef}
        groups={monthData.groups}
        ListHeaderComponent={summaryCard}
        highlightedId={highlightedId}
        scrollTarget={scrollTarget}
        emptyText={
          searching && keyword.trim().length > 0
            ? t('transactions.emptySearch')
            : undefined
        }
        style={[styles.scroll, { backgroundColor: palette.background }]}
        contentContainerStyle={styles.scrollContent}
      />
    </SafeAreaView>
  );
};

export default TransactionsScreen;

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  searchHeader: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  searchBox: {
    flex: 1,
    height: 38,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 0,
  },
  cancelText: {
    fontSize: 15,
    fontWeight: '600',
  },
  scrollContent: {
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
});
