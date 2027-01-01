import { Ionicons } from '@expo/vector-icons';
import {
  ComponentRef,
  type FC,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  Dimensions,
  FlatList,
  LayoutChangeEvent,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useIsDark, usePalette } from '@/constants/palette';
import { I18nKey, t } from '@/i18n';

const WEEKDAY_KEYS: readonly I18nKey[] = [
  'weekday.0',
  'weekday.1',
  'weekday.2',
  'weekday.3',
  'weekday.4',
  'weekday.5',
  'weekday.6',
] as const;

const MONTH_STEP = {
  prev: -1,
  next: 1,
} as const;

type MonthStep = (typeof MONTH_STEP)[keyof typeof MONTH_STEP];
const CLOSE_DELAY_MS = 140;
const PAST_MONTHS = 120; // 10 years back
const FUTURE_MONTHS = 60; // 5 years forward
const TOTAL_MONTHS = PAST_MONTHS + FUTURE_MONTHS + 1;

interface MonthItem {
  key: string;
  year: number;
  month: number;
  cells: (number | null)[];
}

export function formatDateWithWeekday(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const w = t(WEEKDAY_KEYS[date.getDay()]);
  return t('common.dateFormat', { year: y, month: m, day: d, weekday: w });
}

function buildMonthCells(year: number, month: number): (number | null)[] {
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array<null>(firstDayOfWeek).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length < 42) {
    cells.push(null);
  }
  return cells;
}

interface MonthPageProps {
  item: MonthItem;
  pageWidth: number;
  selectedDay: number | null;
  todayDay: number | null;
  primaryColor: string;
  textColor: string;
  rippleColor: string;
  onPickDay: (params: { year: number; month: number; day: number }) => void;
}

function buildMonths(anchorDate: Date): MonthItem[] {
  const baseYear = anchorDate.getFullYear();
  const baseMonth = anchorDate.getMonth();
  const list: MonthItem[] = [];
  for (let offset = -PAST_MONTHS; offset <= FUTURE_MONTHS; offset++) {
    const d = new Date(baseYear, baseMonth + offset, 1);
    const y = d.getFullYear();
    const m = d.getMonth();
    list.push({
      key: `${y}-${m}`,
      year: y,
      month: m,
      cells: buildMonthCells(y, m),
    });
  }
  return list;
}

function keyExtractor(item: MonthItem) {
  return item.key;
}

const MonthPage: FC<MonthPageProps> = ({
  item,
  pageWidth,
  selectedDay,
  todayDay,
  primaryColor,
  textColor,
  rippleColor,
  onPickDay,
}) => {
  const rippleConfig = {
    color: rippleColor,
    borderless: false,
    foreground: true,
  };

  return (
    <View style={[styles.grid, { width: pageWidth }]}>
      {item.cells.map((day, idx) => {
        if (day === null) {
          return <View key={`e-${idx}`} style={styles.cell} />;
        }
        const selected = selectedDay === day;
        const todayCell = todayDay === day;
        const dayTextColor = (() => {
          if (selected) return '#FFFFFF';
          if (todayCell) return primaryColor;
          return textColor;
        })();

        return (
          <View key={`d-${day}`} style={styles.cell}>
            <Pressable
              onPress={() => onPickDay({ year: item.year, month: item.month, day })}
              android_ripple={rippleConfig}
              style={({ pressed }) => [
                styles.dayCircle,
                selected && { backgroundColor: primaryColor },
                !selected &&
                  todayCell && {
                    borderWidth: 1.5,
                    borderColor: primaryColor,
                  },
                pressed && styles.dayPressed,
              ]}>
              <Text
                style={[
                  styles.dayText,
                  {
                    color: dayTextColor,
                    fontWeight: selected || todayCell ? '700' : '500',
                  },
                ]}>
                {day}
              </Text>
            </Pressable>
          </View>
        );
      })}
    </View>
  );
};

interface DatePickerModalProps {
  visible: boolean;
  value: Date;
  onSelect: (date: Date) => void;
  onClose: () => void;
}

function getMonthIndex(date: Date, anchorDate: Date): number {
  const diff =
    (date.getFullYear() - anchorDate.getFullYear()) * 12 +
    (date.getMonth() - anchorDate.getMonth());
  return Math.min(Math.max(PAST_MONTHS + diff, 0), TOTAL_MONTHS - 1);
}

export const DatePickerModal: FC<DatePickerModalProps> = ({
  visible,
  value,
  onSelect,
  onClose,
}) => {
  const palette = usePalette();
  const isDark = useIsDark();
  const insets = useSafeAreaInsets();

  const [anchorDate] = useState(() => new Date());
  const months = buildMonths(anchorDate);

  const [currentIndex, setCurrentIndex] = useState(() =>
    getMonthIndex(value, anchorDate),
  );
  const [pageWidth, setPageWidth] = useState(
    () => Dimensions.get('window').width - 32,
  );

  const listRef = useRef<ComponentRef<typeof FlatList<MonthItem>>>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 元件卸載時清除延遲關閉 Modal 的 timer，避免卸載後仍觸發 onClose
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const [prevSyncKey, setPrevSyncKey] = useState(
    () => `${visible}:${value.getFullYear()}-${value.getMonth()}`,
  );
  const syncKey = `${visible}:${value.getFullYear()}-${value.getMonth()}`;
  if (syncKey !== prevSyncKey) {
    setPrevSyncKey(syncKey);
    if (visible) {
      setCurrentIndex(getMonthIndex(value, anchorDate));
    }
  }

  // Modal 開啟時將 FlatList 透過 ref 捲動定位到已選日期所屬的月份頁
  useEffect(() => {
    if (visible) {
      const targetIdx = getMonthIndex(value, anchorDate);
      const rafId = requestAnimationFrame(() => {
        listRef.current?.scrollToIndex({ index: targetIdx, animated: false });
      });
      return () => cancelAnimationFrame(rafId);
    }
  }, [visible, value, anchorDate]);

  function handlePickDay(params: { year: number; month: number; day: number }) {
    const { year, month, day } = params;
    onSelect(new Date(year, month, day));
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      onClose();
    }, CLOSE_DELAY_MS);
  }

  function handleMomentumEnd(e: NativeSyntheticEvent<NativeScrollEvent>) {
    if (pageWidth <= 0) return;
    const idx = Math.round(e.nativeEvent.contentOffset.x / pageWidth);
    const clamped = Math.min(Math.max(idx, 0), TOTAL_MONTHS - 1);
    setCurrentIndex(clamped);
  }

  function goByDelta(delta: MonthStep) {
    const nextIdx = Math.min(
      Math.max(currentIndex + delta, 0),
      TOTAL_MONTHS - 1,
    );
    if (nextIdx !== currentIndex) {
      setCurrentIndex(nextIdx);
      listRef.current?.scrollToIndex({ index: nextIdx, animated: true });
    }
  }

  function handleLayout(e: LayoutChangeEvent) {
    const w = Math.floor(e.nativeEvent.layout.width);
    if (w > 0) {
      setPageWidth((prev) => (prev === w ? prev : w));
    }
  }

  function getItemLayout(
    _: ArrayLike<MonthItem> | null | undefined,
    index: number,
  ) {
    return {
      length: pageWidth,
      offset: pageWidth * index,
      index,
    };
  }

  const selectedYear = value.getFullYear();
  const selectedMonth = value.getMonth();
  const selectedDayNum = value.getDate();

  const todayYear = anchorDate.getFullYear();
  const todayMonth = anchorDate.getMonth();
  const todayDayNum = anchorDate.getDate();

  const dayRippleColor = isDark
    ? 'rgba(255, 255, 255, 0.24)'
    : palette.primary + '38';

  function renderMonthPage({ item }: { item: MonthItem }) {
    return (
      <MonthPage
        item={item}
        pageWidth={pageWidth}
        selectedDay={
          item.year === selectedYear && item.month === selectedMonth
            ? selectedDayNum
            : null
        }
        todayDay={
          item.year === todayYear && item.month === todayMonth
            ? todayDayNum
            : null
        }
        primaryColor={palette.primary}
        textColor={palette.text}
        rippleColor={dayRippleColor}
        onPickDay={handlePickDay}
      />
    );
  }

  const activeMonth = months[currentIndex] ?? months[PAST_MONTHS];
  const iconRippleColor = isDark
    ? 'rgba(255, 255, 255, 0.2)'
    : 'rgba(0, 0, 0, 0.12)';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <View style={styles.modalRoot}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View
          style={[
            styles.drawer,
            {
              backgroundColor: palette.surface,
              paddingBottom: Math.max(insets.bottom, 16),
            },
          ]}>
          <View style={styles.handleWrap}>
            <View style={[styles.handle, { backgroundColor: palette.border }]} />
          </View>

          {/* Drawer Title */}
          <View style={styles.topRow}>
            <Text style={[styles.drawerTitle, { color: palette.text }]}>
              {t('txForm.pickDateTitle')}
            </Text>
            <Pressable
              onPress={onClose}
              android_ripple={{
                color: iconRippleColor,
                borderless: false,
                foreground: true,
              }}
              style={({ pressed }) => [
                styles.iconBtn,
                pressed && styles.iconPressed,
              ]}>
              <Ionicons name="close" size={22} color={palette.textSecondary} />
            </Pressable>
          </View>

          {/* Month Header */}
          <View style={styles.header}>
            <Pressable
              onPress={() => goByDelta(MONTH_STEP.prev)}
              android_ripple={{
                color: iconRippleColor,
                borderless: false,
                foreground: true,
              }}
              style={({ pressed }) => [
                styles.iconBtn,
                { backgroundColor: palette.surfaceSecondary },
                pressed && styles.iconPressed,
              ]}>
              <Ionicons name="chevron-back" size={20} color={palette.text} />
            </Pressable>
            <Text style={[styles.monthTitle, { color: palette.text }]}>
              {t('common.monthFormat', {
                year: activeMonth.year,
                month: String(activeMonth.month + 1).padStart(2, '0'),
              })}
            </Text>
            <Pressable
              onPress={() => goByDelta(MONTH_STEP.next)}
              android_ripple={{
                color: iconRippleColor,
                borderless: false,
                foreground: true,
              }}
              style={({ pressed }) => [
                styles.iconBtn,
                { backgroundColor: palette.surfaceSecondary },
                pressed && styles.iconPressed,
              ]}>
              <Ionicons name="chevron-forward" size={20} color={palette.text} />
            </Pressable>
          </View>

          {/* Weekday Row */}
          <View style={styles.weekRow}>
            {WEEKDAY_KEYS.map((key, idx) => (
              <Text
                key={key}
                style={[
                  styles.weekLabel,
                  {
                    color:
                      idx === 0 || idx === 6
                        ? palette.expense
                        : palette.textMuted,
                  },
                ]}>
                {t(key)}
              </Text>
            ))}
          </View>

          {/* Zero-Flicker Memoized Horizontal Month Swiper */}
          <View onLayout={handleLayout} style={styles.swiperViewport}>
            <FlatList
              ref={listRef}
              data={months}
              keyExtractor={keyExtractor}
              renderItem={renderMonthPage}
              horizontal
              pagingEnabled
              nestedScrollEnabled
              decelerationRate="fast"
              showsHorizontalScrollIndicator={false}
              initialScrollIndex={currentIndex}
              getItemLayout={getItemLayout}
              windowSize={3}
              initialNumToRender={3}
              maxToRenderPerBatch={2}
              removeClippedSubviews={false}
              onMomentumScrollEnd={handleMomentumEnd}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.42)',
  },
  drawer: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 16,
    gap: 8,
  },
  handleWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  drawerTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  iconPressed: {
    transform: [{ scale: 0.92 }],
  },
  monthTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  weekRow: {
    flexDirection: 'row',
  },
  weekLabel: {
    width: '14.285%',
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    paddingVertical: 4,
  },
  swiperViewport: {
    width: '100%',
    overflow: 'hidden',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingBottom: 6,
  },
  cell: {
    width: '14.285%',
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  dayPressed: {
    transform: [{ scale: 0.9 }],
  },
  dayText: {
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
});
