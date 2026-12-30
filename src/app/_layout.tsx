import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { FC } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SnackbarProvider } from '@/components/snackbar-provider';
import { CategoryGridProvider } from '@/constants/category-grid';
import {
  ThemeModeProvider,
  useIsDark,
  usePalette,
} from '@/constants/palette';
import { AppDatabaseProvider } from '@/db/provider';
import { LanguageProvider, useLanguage } from '@/i18n/provider';

  const AppShell: FC = () => {
    const isDark = useIsDark();
    const palette = usePalette();
    const { t } = useLanguage();

    return (
      <ThemeProvider value={isDark ? DarkTheme : DefaultTheme}>
        <SnackbarProvider>
          <StatusBar style={isDark ? 'light' : 'dark'} />
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: palette.surface },
              headerTintColor: palette.text,
              headerShadowVisible: false,
              contentStyle: { backgroundColor: palette.background },
            }}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen
              name="transaction-form"
              options={{
                presentation: 'modal',
                title: t('txForm.addTitle'),
              }}
            />
            <Stack.Screen
              name="account-form"
              options={{
                presentation: 'modal',
                title: t('accountForm.addTitle'),
              }}
            />
            <Stack.Screen
              name="filtered-transactions"
              options={{
                title: t('tab.transactions'),
              }}
            />
          </Stack>
        </SnackbarProvider>
      </ThemeProvider>
    );
};

const RootLayout: FC = () => {
  return (
    <SafeAreaProvider>
      <AppDatabaseProvider>
        <LanguageProvider>
          <CategoryGridProvider>
            <ThemeModeProvider>
              <AppShell />
            </ThemeModeProvider>
          </CategoryGridProvider>
        </LanguageProvider>
      </AppDatabaseProvider>
    </SafeAreaProvider>
  );
};

export default RootLayout;
