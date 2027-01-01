import type { FC } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { usePalette } from '@/constants/palette';
import { t } from '@/i18n';
import { formatCurrency } from '@/utils/format';

export interface DonutSlice {
  id: string;
  label: string;
  value: number;
  color: string;
  percent: number;
}

interface DonutChartProps {
  slices: readonly DonutSlice[];
  total: number;
  selectedId: string | null;
  onSelectSlice?: (id: string | null) => void;
  size?: number;
  strokeWidth?: number;
}

const HIGHLIGHT_EXPAND = 5;
const OUTER_PADDING = 6;
const SLICE_GAP_DEG = 1.6;

function polarToCartesian(params: {
  cx: number;
  cy: number;
  r: number;
  angleDeg: number;
}) {
  const { cx, cy, r, angleDeg } = params;
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function createDonutArcPath(params: {
  cx: number;
  cy: number;
  outerR: number;
  innerR: number;
  startDeg: number;
  endDeg: number;
}): string {
  const { cx, cy, outerR, innerR, startDeg, endDeg } = params;
  const sweep = Math.min(endDeg - startDeg, 359.99);
  const adjustedEnd = startDeg + sweep;
  const largeArc = sweep > 180 ? 1 : 0;

  const outerStart = polarToCartesian({ cx, cy, r: outerR, angleDeg: startDeg });
  const outerEnd = polarToCartesian({ cx, cy, r: outerR, angleDeg: adjustedEnd });
  const innerEnd = polarToCartesian({ cx, cy, r: innerR, angleDeg: adjustedEnd });
  const innerStart = polarToCartesian({ cx, cy, r: innerR, angleDeg: startDeg });

  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerEnd.x} ${innerEnd.y}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${innerStart.x} ${innerStart.y}`,
    'Z',
  ].join(' ');
}

export const DonutChart: FC<DonutChartProps> = ({
  slices,
  total,
  selectedId,
  onSelectSlice,
  size = 216,
  strokeWidth = 30,
}) => {
  const palette = usePalette();
  const center = size / 2;
  const baseOuterR = size / 2 - OUTER_PADDING - HIGHLIGHT_EXPAND;
  const baseInnerR = baseOuterR - strokeWidth;

  const selected = slices.find((s) => s.id === selectedId);

  const nonZeroSlices = slices.filter((s) => s.value > 0);
  if (nonZeroSlices.length === 0 || total <= 0) {
    return (
      <View style={styles.emptyWrap}>
        <Text style={[styles.emptyText, { color: palette.textMuted }]}>
          {t('stats.emptyMonth')}
        </Text>
      </View>
    );
  }

  const gap = nonZeroSlices.length > 1 ? SLICE_GAP_DEG : 0;

  const computedSlices = nonZeroSlices.reduce<{
    angle: number;
    items: {
      slice: DonutSlice;
      d: string;
      isSelected: boolean;
      isDimmed: boolean;
    }[];
  }>(
    (acc, slice) => {
      const sweepDeg = total > 0 ? (slice.value / total) * 360 : 0;
      const startDeg = acc.angle + gap / 2;
      const endDeg = startDeg + Math.max(sweepDeg - gap, 0.5);

      const isSelected = selectedId === slice.id;
      const isDimmed = selectedId !== null && !isSelected;

      const outerR = isSelected ? baseOuterR + HIGHLIGHT_EXPAND : baseOuterR;
      const innerR = isSelected ? baseInnerR - 1 : baseInnerR;

      const d = createDonutArcPath({
        cx: center,
        cy: center,
        outerR,
        innerR,
        startDeg,
        endDeg,
      });

      return {
        angle: acc.angle + sweepDeg,
        items: acc.items.concat({ slice, d, isSelected, isDimmed }),
      };
    },
    { angle: 0, items: [] },
  ).items;

  return (
    <View style={styles.wrapper}>
      <Pressable
        onPress={() => onSelectSlice?.(null)}
        style={[styles.chartContainer, { width: size, height: size }]}>
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {computedSlices.map(({ slice, d, isSelected, isDimmed }) => {
            function handleSelect() {
              onSelectSlice?.(isSelected ? null : slice.id);
            }

            const pressProps =
              Platform.OS === 'web'
                ? ({
                    onClick: (e: { stopPropagation?: () => void }) => {
                      e?.stopPropagation?.();
                      handleSelect();
                    },
                    style: { cursor: 'pointer' },
                  } as Record<string, unknown>)
                : { onPress: handleSelect };

            return (
              <Path
                key={slice.id}
                d={d}
                fill={slice.color}
                opacity={isDimmed ? 0.35 : 1}
                {...pressProps}
              />
            );
          })}
        </Svg>

        {selected && (
          <View style={styles.centerOverlay} pointerEvents="none">
            <Text style={[styles.centerCaption, { color: palette.textSecondary }]}>
              {selected.label}
            </Text>
            <Text style={[styles.centerAmount, { color: palette.text }]}>
              {formatCurrency(selected.value)}
            </Text>
            <Text style={[styles.centerPercent, { color: selected.color }]}>
              {Math.round(selected.percent)}%
            </Text>
          </View>
        )}
      </Pressable>

      {/* Compact Interactive Legend */}
      <View style={styles.legendWrap}>
        {nonZeroSlices.map((slice) => {
          const isSelected = selectedId === slice.id;
          const isDimmed = selectedId !== null && !isSelected;

          return (
            <Pressable
              key={`legend-${slice.id}`}
              onPress={() => onSelectSlice?.(isSelected ? null : slice.id)}
              style={[
                styles.legendItem,
                {
                  backgroundColor: isSelected
                    ? slice.color + '20'
                    : palette.surfaceSecondary,
                  borderColor: isSelected ? slice.color : 'transparent',
                  opacity: isDimmed ? 0.45 : 1,
                },
              ]}>
              <View style={[styles.legendDot, { backgroundColor: slice.color }]} />
              <Text style={[styles.legendLabel, { color: palette.text }]}>
                {slice.label}
              </Text>
              <Text style={[styles.legendPercent, { color: palette.textSecondary }]}>
                {Math.round(slice.percent)}%
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 4,
    gap: 12,
  },
  chartContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerOverlay: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  centerCaption: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 2,
  },
  centerAmount: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
    fontVariant: ['tabular-nums'],
  },
  centerPercent: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
  legendWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 4,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 1,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  legendPercent: {
    fontSize: 11,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  emptyWrap: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
  },
});
