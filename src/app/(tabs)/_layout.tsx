import { Ionicons } from '@expo/vector-icons';
import { router, Tabs } from 'expo-router';
import type { FC } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useIsDark, usePalette } from '@/constants/palette';
import { useLanguage } from '@/i18n/provider';

const TabsLayout: FC = () => {
  const palette = usePalette();
  const isDark = useIsDark();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const bottomInset = insets.bottom + 8;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarAllowFontScaling: false,
        tabBarActiveTintColor: palette.primary,
        tabBarInactiveTintColor: palette.textMuted,
        tabBarButton: ({
          children,
          style,
          onPress,
          onLongPress,
          accessibilityState,
          accessibilityLabel,
          testID,
        }) => (
          <Pressable
            onPress={onPress}
            onLongPress={onLongPress}
            accessibilityRole="tab"
            accessibilityState={accessibilityState}
            accessibilityLabel={accessibilityLabel}
            testID={testID}
            android_ripple={{
              color: isDark
                ? 'rgba(255, 255, 255, 0.18)'
                : palette.primary + '2E',
              borderless: false,
              foreground: true,
            }}
            style={[style, styles.tabButton]}>
            {children}
          </Pressable>
        ),
        tabBarStyle: {
          backgroundColor: palette.tabBar,
          borderTopColor: palette.border,
          height: 60 + bottomInset,
          paddingBottom: bottomInset,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
          marginBottom: 2,
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: t('tab.transactions'),
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name={focused ? 'receipt' : 'receipt-outline'}
              size={size}
              color={focused ? palette.primary : palette.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: t('tab.stats'),
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name={focused ? 'pie-chart' : 'pie-chart-outline'}
              size={size}
              color={focused ? palette.primary : palette.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="add"
        options={{
          title: t('tab.add'),
          tabBarButton: ({ style, accessibilityLabel }) => (
            <View style={[style, styles.addTabSlot]}>
              <Pressable
                onPress={() => router.push('/transaction-form')}
                accessibilityRole="button"
                accessibilityLabel={accessibilityLabel ?? t('tab.add')}
                android_ripple={{
                  color: 'rgba(255, 255, 255, 0.28)',
                  borderless: false,
                  foreground: true,
                }}
                style={({ pressed }) => [
                  styles.addButton,
                  {
                    backgroundColor: palette.primary,
                    transform: [{ scale: pressed ? 0.94 : 1 }],
                  },
                ]}>
                <Ionicons name="add" size={26} color="#FFFFFF" />
              </Pressable>
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="accounts"
        options={{
          title: t('tab.accounts'),
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name={focused ? 'wallet' : 'wallet-outline'}
              size={size}
              color={focused ? palette.primary : palette.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: t('tab.settings'),
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name={focused ? 'settings' : 'settings-outline'}
              size={size}
              color={focused ? palette.primary : palette.textMuted}
            />
          ),
        }}
      />
    </Tabs>
  );
};

export default TabsLayout;

const styles = StyleSheet.create({
  tabButton: {
    overflow: 'hidden',
    borderRadius: 10,
  },
  addTabSlot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
