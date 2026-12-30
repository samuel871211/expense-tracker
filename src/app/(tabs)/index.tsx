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
import {
  countAllTransactions,
  getMonthTransactions,
  getSetting,
} from '@/db/repository';
import { SETTING_KEY } from '@/db/schema';
import type { DayGroup } from '@/db/types';
import { useLanguage } from '@/i18n/provider';
import { getBackupStatus, shareBackupJson } from '@/utils/backup-helper';

const MONTH_STEP = {
  prev: -1,
  next: 1,
} as const;

type MonthStep = (typeof MONTH_STEP)[keyof typeof MONTH_STEP];

const TransactionsScreen: FC = () => {
  const db = useSQLiteContext();
  const { version, notifyChange } = useDataSync();
  const palette = usePalette();
  const { t } = useLanguage();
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
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [totalTxCount, setTotalTxCount] = useState(0);
  const [backupBannerDismissed, setBackupBannerDismissed] = useState(false);
  const [isExportingBackup, setIsExportingBackup] = useState(false);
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

  // 與外部 SQLite 同步：載入上次備份時間與總交易筆數以判斷是否顯示 7 天備份提醒
  useEffect(() => {
    let active = true;
    Promise.all([
      getSetting(db, SETTING_KEY.lastBackupAt),
      countAllTransactions(db),
    ])
      .then(([backupAt, txTotal]) => {
        if (!active) return;
        setLastBackupAt(backupAt);
        setTotalTxCount(txTotal);
      })
      .catch((error) => {
        console.error('[TransactionsScreen] 載入備份狀態失敗', error);
      });
    return () => {
      active = false;
    };
  }, [db, version]);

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
  const backupStatus = getBackupStatus(lastBackupAt);
  const showBackupReminder =
    !searching &&
    !backupBannerDismissed &&
    totalTxCount > 0 &&
    backupStatus.isOverdue;

  async function handleQuickBackup() {
    if (isExportingBackup) return;
    setIsExportingBackup(true);
    try {
      await shareBackupJson({
        db,
        onAfterBackup: notifyChange,
      });
    } finally {
      setIsExportingBackup(false);
    }
  }

  const summaryCard = (
    <View style={styles.headerBlock}>
      {showBackupReminder && (
        <View
          style={[
            styles.backupBanner,
            {
              backgroundColor: palette.surface,
              borderColor: palette.expense + '44',
            },
          ]}>
          <View
            style={[
              styles.backupBannerIcon,
              { backgroundColor: palette.expenseSoft },
            ]}>
            <Ionicons
              name="cloud-upload-outline"
              size={18}
              color={palette.expense}
            />
          </View>
          <View style={styles.backupBannerBody}>
            <Text
              style={[styles.backupBannerTitle, { color: palette.text }]}
              numberOfLines={1}>
              {backupStatus.daysSinceBackup !== null
                ? t('transactions.backupReminderOverdueTitle', {
                    days: backupStatus.daysSinceBackup,
                  })
                : t('transactions.backupReminderNeverTitle')}
            </Text>
            <Text
              style={[
                styles.backupBannerDesc,
                { color: palette.textSecondary },
              ]}
              numberOfLines={2}>
              {t('transactions.backupReminderDesc')}
            </Text>
          </View>
          <Pressable
            disabled={isExportingBackup}
            onPress={handleQuickBackup}
            style={({ pressed }) => [
              styles.backupActionBtn,
              {
                backgroundColor: palette.primary,
                opacity: isExportingBackup ? 0.5 : pressed ? 0.85 : 1,
              },
            ]}>
            <Text style={styles.backupActionText}>
              {t('transactions.backupNow')}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setBackupBannerDismissed(true)}
            hitSlop={8}
            style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}>
            <Ionicons name="close" size={18} color={palette.textMuted} />
          </Pressable>
        </View>
      )}
      <MonthlySummaryCard
        incomeTotal={monthData.incomeTotal}
        expenseTotal={monthData.expenseTotal}
        isSearchSummary={isSearchSummary}
      />
    </View>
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
  headerBlock: {
    gap: 12,
  },
  backupBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 11,
    paddingHorizontal: 12,
    gap: 10,
  },
  backupBannerIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backupBannerBody: {
    flex: 1,
    gap: 2,
  },
  backupBannerTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  backupBannerDesc: {
    fontSize: 11,
    lineHeight: 15,
  },
  backupActionBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  backupActionText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});
