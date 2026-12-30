import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { type FC, useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DonutChart, DonutSlice } from '@/components/donut-chart';
import { MonthBar } from '@/components/month-bar';
import { usePalette } from '@/constants/palette';
import { useDataSync } from '@/db/provider';
import { getMonthCategoryStats } from '@/db/repository';
import {
  CATEGORY_TYPE,
  type CategoryStat,
  type CategoryType,
} from '@/db/types';
import { useLanguage } from '@/i18n/provider';
import { formatCurrency, padTwo } from '@/utils/format';

const MINOR_SLICE_THRESHOLD_PERCENT = 5;
const MINOR_SLICE_COLOR = '#9CA3AF';
const MINOR_SLICE_ID = 'minor-others';

const MONTH_STEP = {
  prev: -1,
  next: 1,
} as const;

type MonthStep = (typeof MONTH_STEP)[keyof typeof MONTH_STEP];

function buildDonutSlices(
  stats: readonly CategoryStat[],
  minorLabel: string,
): DonutSlice[] {
  const major = stats.filter((s) => s.percent >= MINOR_SLICE_THRESHOLD_PERCENT);
  const minor = stats.filter((s) => s.percent < MINOR_SLICE_THRESHOLD_PERCENT);

  const slices: DonutSlice[] = major.map((s) => ({
    id: String(s.categoryId),
    label: s.category,
    value: s.amount,
    color: s.color,
    percent: s.percent,
  }));

  if (minor.length >= 2) {
    slices.push({
      id: MINOR_SLICE_ID,
      label: minorLabel,
      value: minor.reduce((sum, s) => sum + s.amount, 0),
      color: MINOR_SLICE_COLOR,
      percent: minor.reduce((sum, s) => sum + s.percent, 0),
    });
  } else if (minor.length === 1) {
    slices.push({
      id: String(minor[0].categoryId),
      label: minor[0].category,
      value: minor[0].amount,
      color: minor[0].color,
      percent: minor[0].percent,
    });
  }

  return slices;
}

const StatsScreen: FC = () => {
  const db = useSQLiteContext();
  const { version } = useDataSync();
  const palette = usePalette();
  const { t } = useLanguage();
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [month, setMonth] = useState(() => new Date().getMonth() + 1);
  const [mode, setMode] = useState<CategoryType>(CATEGORY_TYPE.expense);
  const [selectedSliceId, setSelectedSliceId] = useState<string | null>(null);
  const [statsData, setStatsData] = useState<{
    total: number;
    stats: CategoryStat[];
  }>({
    total: 0,
    stats: [],
  });

  // 與外部 SQLite 同步：月份、收支類型或資料異動時非同步查詢月度類別統計
  useEffect(() => {
    let active = true;
    getMonthCategoryStats({ db, year, month, type: mode })
      .then((res) => {
        if (active) setStatsData(res);
      })
      .catch((error) => {
        console.error('[StatsScreen] 載入類別統計失敗', error);
        if (active) Alert.alert(t('common.error'), t('common.loadError'));
      });
    return () => {
      active = false;
    };
  }, [db, year, month, mode, version]);

  function shiftMonth(delta: MonthStep) {
    setSelectedSliceId(null);
    const d = new Date(year, month - 1 + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth() + 1);
  }

  const { total, stats } = statsData;
  const slices = buildDonutSlices(stats, t('stats.minorOthers'));

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.headerBg }]} edges={['top']}>
      <MonthBar
        monthLabel={t('common.monthFormat', { year, month: padTwo(month) })}
        onPrev={() => shiftMonth(MONTH_STEP.prev)}
        onNext={() => shiftMonth(MONTH_STEP.next)}
      />

      <ScrollView
        style={[styles.scroll, { backgroundColor: palette.background }]}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* Expense / Income Segmented Control */}
        <View style={[styles.segmentWrap, { backgroundColor: palette.surfaceSecondary }]}>
          <Pressable
            onPress={() => {
              setMode(CATEGORY_TYPE.expense);
              setSelectedSliceId(null);
            }}
            style={[
              styles.segmentBtn,
              mode === CATEGORY_TYPE.expense && { backgroundColor: palette.surface },
            ]}>
            <Text
              style={[
                styles.segmentText,
                { color: mode === CATEGORY_TYPE.expense ? palette.expense : palette.textSecondary },
              ]}>
              {t('common.expense')}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setMode(CATEGORY_TYPE.income);
              setSelectedSliceId(null);
            }}
            style={[
              styles.segmentBtn,
              mode === CATEGORY_TYPE.income && { backgroundColor: palette.surface },
            ]}>
            <Text
              style={[
                styles.segmentText,
                { color: mode === CATEGORY_TYPE.income ? palette.income : palette.textSecondary },
              ]}>
              {t('common.income')}
            </Text>
          </Pressable>
        </View>

        {/* Chart Card */}
        <View style={[styles.chartCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.totalHeading, { color: palette.textSecondary }]}>
            {mode === 'expense'
              ? t('stats.monthlyExpenseTitle')
              : t('stats.monthlyIncomeTitle')}
          </Text>
          <Text
            style={[
              styles.totalAmount,
              { color: mode === 'expense' ? palette.expense : palette.income },
            ]}>
            {formatCurrency(total)}
          </Text>

          <DonutChart
            slices={slices}
            total={total}
            selectedId={selectedSliceId}
            onSelectSlice={setSelectedSliceId}
          />
        </View>

        {/* Category Breakdown List */}
        {stats.length > 0 && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: palette.textSecondary }]}>
                {t('stats.categoryBreakdown')}
              </Text>
              <Text style={[styles.sectionHint, { color: palette.textMuted }]}>
                {t('stats.categoryBreakdownHint')}
              </Text>
            </View>

            <View style={[styles.listCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
              {stats.map((stat, idx) => {
                const isSelected = selectedSliceId === String(stat.categoryId);
                return (
                  <View key={stat.categoryId}>
                    <Pressable
                      onPress={() =>
                        router.push({
                          pathname: '/filtered-transactions',
                          params: {
                            mode: 'category',
                            categoryId: String(stat.categoryId),
                            title: stat.category,
                            txType: mode,
                            year: String(year),
                            month: String(month),
                          },
                        })
                      }
                  style={({ pressed }) => [
                    styles.catRow,
                    {
                      backgroundColor: isSelected
                        ? palette.surfaceSecondary + '88'
                        : 'transparent',
                      opacity: pressed ? 0.72 : 1,
                    },
                  ]}>
                  <View
                    style={[
                      styles.catIconBadge,
                      { backgroundColor: stat.color + '20' },
                    ]}>
                    <Ionicons name={stat.icon} size={17} color={stat.color} />
                  </View>
                  <View style={styles.catBody}>
                    <Text
                      style={[styles.catName, { color: palette.text }]}
                      numberOfLines={1}>
                      {stat.category}
                    </Text>
                    <Text
                      style={[styles.catCount, { color: palette.textMuted }]}
                      numberOfLines={1}>
                      {t('common.countSuffix', { count: stat.count })}
                    </Text>
                    <View style={[styles.progressTrack, { backgroundColor: palette.surfaceSecondary }]}>
                      <View
                        style={[
                          styles.progressFill,
                          {
                            backgroundColor: stat.color,
                            width: `${Math.min(stat.percent, 100)}%`,
                          },
                        ]}
                      />
                    </View>
                  </View>

                  <View style={styles.catRight}>
                    <Text style={[styles.catAmount, { color: palette.text }]}>
                      {formatCurrency(stat.amount)}
                    </Text>
                    <Text style={[styles.catPercent, { color: palette.textSecondary }]}>
                      {Math.round(stat.percent)}%
                    </Text>
                  </View>

                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={palette.textMuted}
                  />
                </Pressable>

                {idx < stats.length - 1 && (
                  <View style={[styles.separator, { backgroundColor: palette.border }]} />
                )}
              </View>
            );
          })}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

export default StatsScreen;

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 32,
    gap: 14,
  },
  segmentWrap: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: 'center',
  },
  segmentText: {
    fontSize: 14,
    fontWeight: '700',
  },
  chartCard: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 18,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  totalHeading: {
    fontSize: 13,
    fontWeight: '600',
  },
  totalAmount: {
    fontSize: 28,
    fontWeight: '800',
    marginTop: 2,
    marginBottom: 8,
    fontVariant: ['tabular-nums'],
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  sectionHint: {
    fontSize: 12,
  },
  listCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 14,
    gap: 10,
  },
  catIconBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catBody: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  catName: {
    fontSize: 15,
    fontWeight: '600',
  },
  catCount: {
    fontSize: 12,
  },
  progressTrack: {
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: 5,
    borderRadius: 3,
  },
  catRight: {
    alignItems: 'flex-end',
    flexShrink: 0,
    marginRight: 2,
  },
  catAmount: {
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  catPercent: {
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 58,
  },
});
