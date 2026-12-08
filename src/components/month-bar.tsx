import { Ionicons } from '@expo/vector-icons';
import type { FC, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useIsDark, usePalette } from '@/constants/palette';

interface MonthBarProps {
  monthLabel: string;
  onPrev?: () => void;
  onNext?: () => void;
  rightAction?: ReactNode;
}

export const MonthBar: FC<MonthBarProps> = ({
  monthLabel,
  onPrev,
  onNext,
  rightAction,
}) => {
  const palette = usePalette();
  const isDark = useIsDark();
  const rippleColor = isDark
    ? 'rgba(255, 255, 255, 0.2)'
    : 'rgba(0, 0, 0, 0.12)';

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: palette.headerBg,
          borderBottomColor: palette.border,
        },
      ]}>
      <View style={styles.leftPlaceholder} />
      <View style={styles.monthSelector}>
        <Pressable
          onPress={onPrev}
          android_ripple={{
            color: rippleColor,
            borderless: false,
            foreground: true,
          }}
          style={({ pressed }) => [
            styles.arrowBtn,
            pressed && styles.arrowPressed,
          ]}>
          <Ionicons name="chevron-back" size={20} color={palette.text} />
        </Pressable>
        <Text style={[styles.monthText, { color: palette.text }]}>{monthLabel}</Text>
        <Pressable
          onPress={onNext}
          android_ripple={{
            color: rippleColor,
            borderless: false,
            foreground: true,
          }}
          style={({ pressed }) => [
            styles.arrowBtn,
            pressed && styles.arrowPressed,
          ]}>
          <Ionicons name="chevron-forward" size={20} color={palette.text} />
        </Pressable>
      </View>
      <View style={styles.rightArea}>{rightAction}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  leftPlaceholder: {
    width: 36,
  },
  monthSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  arrowBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  arrowPressed: {
    transform: [{ scale: 0.9 }],
  },
  monthText: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  rightArea: {
    width: 36,
    alignItems: 'flex-end',
  },
});
