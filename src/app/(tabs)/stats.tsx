import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { type FC, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DonutChart, DonutSlice } from '@/components/donut-chart';
import { MonthBar } from '@/components/month-bar';
import { usePalette } from '@/constants/palette';
import {
  CATEGORY_TYPE,
  CategoryType,
  formatCurrency,
  MOCK_EXPENSE_STATS,
  MOCK_INCOME_STATS,
  MockCategoryStat,
} from '@/data/mock';
import { t } from '@/i18n';

const MINOR_SLICE_THRESHOLD_PERCENT = 5;
const MINOR_SLICE_COLOR = '#9CA3AF';

function buildDonutSlices(stats: readonly MockCategoryStat[]): DonutSlice[] {
  const major = stats.filter((s) => s.percent >= MINOR_SLICE_THRESHOLD_PERCENT);
  const minor = stats.filter((s) => s.percent < MINOR_SLICE_THRESHOLD_PERCENT);

  const slices: DonutSlice[] = major.map((s) => ({
    label: s.category,
    value: s.amount,
    color: s.color,
    percent: s.percent,
  }));

  if (minor.length >= 2) {
    slices.push({
      label: t('stats.minorOthers'),
      value: minor.reduce((sum, s) => sum + s.amount, 0),
      color: MINOR_SLICE_COLOR,
      percent: minor.reduce((sum, s) => sum + s.percent, 0),
    });
  } else if (minor.length === 1) {
    slices.push({
      label: minor[0].category,
      value: minor[0].amount,
      color: minor[0].color,
      percent: minor[0].percent,
    });
  }

  return slices;
}

const StatsScreen: FC = () => {
  const palette = usePalette();
  const [mode, setMode] = useState<CategoryType>(CATEGORY_TYPE.expense);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const stats =
    mode === CATEGORY_TYPE.expense ? MOCK_EXPENSE_STATS : MOCK_INCOME_STATS;
  const total = stats.reduce((sum, s) => sum + s.amount, 0);
  const slices = buildDonutSlices(stats);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      <MonthBar
        monthLabel={t('common.monthFormat', { year: 2026, month: '12' })}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* Expense / Income Segmented Control */}
        <View style={[styles.segmentWrap, { backgroundColor: palette.surfaceSecondary }]}>
          <Pressable
            onPress={() => {
              setMode('expense');
              setSelectedCategory(null);
            }}
            style={[
              styles.segmentBtn,
              mode === 'expense' && { backgroundColor: palette.surface },
            ]}>
            <Text
              style={[
                styles.segmentText,
                { color: mode === 'expense' ? palette.expense : palette.textSecondary },
              ]}>
              {t('common.expense')}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setMode('income');
              setSelectedCategory(null);
            }}
            style={[
              styles.segmentBtn,
              mode === 'income' && { backgroundColor: palette.surface },
            ]}>
            <Text
              style={[
                styles.segmentText,
                { color: mode === 'income' ? palette.income : palette.textSecondary },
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
            selectedLabel={selectedCategory}
            onSelectSlice={setSelectedCategory}
          />
        </View>

        {/* Category Breakdown List */}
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
            const isSelected = selectedCategory === stat.category;
            return (
              <View key={stat.category}>
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: '/filtered-transactions',
                      params: {
                        mode: 'category',
                        title: stat.category,
                        amount: String(stat.amount),
                        count: String(stat.count),
                        txType: mode,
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
                    <View style={styles.catTopLine}>
                      <Text style={[styles.catName, { color: palette.text }]}>
                        {stat.category}
                      </Text>
                      <Text style={[styles.catCount, { color: palette.textMuted }]}>
                        {t('common.countSuffix', { count: stat.count })}
                      </Text>
                    </View>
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
      </ScrollView>
    </SafeAreaView>
  );
};

export default StatsScreen;

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  scrollContent: {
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
    gap: 6,
  },
  catTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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
