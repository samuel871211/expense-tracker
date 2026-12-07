import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { ComponentRef, type FC, useEffect, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DayGroupList } from '@/components/day-group-list';
import { MonthBar } from '@/components/month-bar';
import { usePalette } from '@/constants/palette';
import { formatCurrency, MOCK_MONTHS_BY_KEY } from '@/data/mock';
import { t } from '@/i18n';

const MONTH_STEP = {
  prev: -1,
  next: 1,
} as const;

type MonthStep = (typeof MONTH_STEP)[keyof typeof MONTH_STEP];

function tryScrollToItem(params: {
  id: string;
  itemYMapRef: { current: Record<string, number> };
  pendingScrollIdRef: { current: string | null };
  listOffsetYRef: { current: number };
  scrollRef: { current: ComponentRef<typeof ScrollView> | null };
}) {
  const { id, itemYMapRef, pendingScrollIdRef, listOffsetYRef, scrollRef } =
    params;
  const itemY = itemYMapRef.current[id];
  if (itemY !== undefined) {
    pendingScrollIdRef.current = null;
    const targetY = Math.max(listOffsetYRef.current + itemY - 24, 0);
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ y: targetY, animated: true });
    });
  }
}

const TransactionsScreen: FC = () => {
  const palette = usePalette();
  const params = useLocalSearchParams<{
    jumpYear?: string;
    jumpMonth?: string;
    highlightId?: string;
    jumpTs?: string;
  }>();
  const [year, setYear] = useState(2026);
  const [month, setMonth] = useState(12);
  const [searching, setSearching] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const listOffsetYRef = useRef(0);
  const itemYMapRef = useRef<Record<string, number>>({});
  const pendingScrollIdRef = useRef<string | null>(null);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
      if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
    };
  }, []);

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
      setHighlightedId(targetId);
      pendingScrollIdRef.current = targetId;
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
      if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
      highlightTimerRef.current = setTimeout(() => {
        setHighlightedId((curr) => (curr === targetId ? null : curr));
      }, 3200);
      scrollTimerRef.current = setTimeout(() => {
        tryScrollToItem({
          id: targetId,
          itemYMapRef,
          pendingScrollIdRef,
          listOffsetYRef,
          scrollRef,
        });
      }, 120);
    }
  }, [params.jumpYear, params.jumpMonth, params.highlightId, params.jumpTs]);

  function handleItemLayout(itemId: string, yInList: number) {
    itemYMapRef.current[itemId] = yInList;
    if (pendingScrollIdRef.current === itemId) {
      tryScrollToItem({
        id: itemId,
        itemYMapRef,
        pendingScrollIdRef,
        listOffsetYRef,
        scrollRef,
      });
    }
  }

  function shiftMonth(delta: MonthStep) {
    setHighlightedId(null);
    itemYMapRef.current = {};
    const d = new Date(year, month - 1 + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth() + 1);
  }

  const monthKey = `${year}-${String(month).padStart(2, '0')}`;
  const monthLabel = t('common.monthFormat', {
    year,
    month: String(month).padStart(2, '0'),
  });
  const monthData = MOCK_MONTHS_BY_KEY[monthKey] ?? {
    expenseTotal: 0,
    incomeTotal: 0,
    groups: [],
  };
  const balanceTotal = monthData.incomeTotal - monthData.expenseTotal;

  function closeSearch() {
    setKeyword('');
    setSearching(false);
  }

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: palette.background }]}
      edges={['top']}>
      {searching ? (
        <View style={styles.searchHeader}>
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
          onPrev={() => shiftMonth(-1)}
          onNext={() => shiftMonth(1)}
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

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        {/* Monthly Summary Card */}
        <View
          style={[
            styles.summaryCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}>
          <View style={styles.summaryItem}>
            <Text
              style={[styles.summaryLabel, { color: palette.textSecondary }]}>
              {t('transactions.monthlyExpense')}
            </Text>
            <Text style={[styles.summaryValue, { color: palette.expense }]}>
              {formatCurrency(monthData.expenseTotal)}
            </Text>
          </View>
          <View
            style={[
              styles.dividerVertical,
              { backgroundColor: palette.border },
            ]}
          />
          <View style={styles.summaryItem}>
            <Text
              style={[styles.summaryLabel, { color: palette.textSecondary }]}>
              {t('transactions.monthlyIncome')}
            </Text>
            <Text style={[styles.summaryValue, { color: palette.income }]}>
              {formatCurrency(monthData.incomeTotal)}
            </Text>
          </View>
          <View
            style={[
              styles.dividerVertical,
              { backgroundColor: palette.border },
            ]}
          />
          <View style={styles.summaryItem}>
            <Text
              style={[styles.summaryLabel, { color: palette.textSecondary }]}>
              {t('transactions.monthlyBalance')}
            </Text>
            <Text style={[styles.summaryValue, { color: palette.text }]}>
              {formatCurrency(balanceTotal)}
            </Text>
          </View>
        </View>

        {/* Daily Grouped List */}
        <View
          onLayout={(e) => {
            listOffsetYRef.current = e.nativeEvent.layout.y;
          }}>
          <DayGroupList
            groups={monthData.groups}
            highlightedId={highlightedId}
            onItemLayout={handleItemLayout}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default TransactionsScreen;

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  searchHeader: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 10,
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
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 16,
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 14,
    paddingHorizontal: 8,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  dividerVertical: {
    width: StyleSheet.hairlineWidth,
    height: 28,
  },
});
