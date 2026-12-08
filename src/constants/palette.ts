import { useSQLiteContext } from 'expo-sqlite';
import {
  createContext,
  createElement,
  type FC,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useColorScheme } from 'react-native';

import { getSetting, setSetting } from '@/db/repository';
import { SETTING_KEY } from '@/db/schema';
import { noop } from '@/utils/noop';

export const THEME_PREFERENCE = {
  system: 'system',
  light: 'light',
  dark: 'dark',
} as const;

export type ThemePreference =
  (typeof THEME_PREFERENCE)[keyof typeof THEME_PREFERENCE];

export const COLOR_SCHEME = {
  light: 'light',
  dark: 'dark',
} as const;

export type ColorScheme = (typeof COLOR_SCHEME)[keyof typeof COLOR_SCHEME];

export const PALETTE = {
  light: {
    background: '#F7F5F9',
    surface: '#FFFFFF',
    surfaceSecondary: '#EFEBF3',
    border: '#E3DCE8',
    text: '#1C191F',
    textSecondary: '#6B6475',
    textMuted: '#9B94A6',
    primary: '#9B7EDE',
    primarySoft: '#F2EEFC',
    expense: '#D94854',
    expenseSoft: '#FDF0F1',
    income: '#1F9D68',
    incomeSoft: '#ECF8F2',
    transfer: '#832161',
    transferSoft: '#F6E8F1',
    tabBar: '#FFFFFF',
    headerBg: '#FFFFFF',
    fabBg: '#9B7EDE',
    fabText: '#FFFFFF',
    chipBg: '#EFEBF3',
    chipActiveBg: '#9B7EDE',
    chipActiveText: '#FFFFFF',
    snackbarBg: '#252526',
    snackbarText: '#F9FAFB',
    snackbarAction: '#B69DF8',
  },
  dark: {
    background: '#1E1E1E',
    surface: '#252526',
    surfaceSecondary: '#2D2D30',
    border: '#3C3C3C',
    text: '#ECECEC',
    textSecondary: '#A0A0A0',
    textMuted: '#6E6E6E',
    primary: '#9B7EDE',
    primarySoft: '#342A48',
    expense: '#F2747E',
    expenseSoft: '#352226',
    income: '#4EC994',
    incomeSoft: '#1E332B',
    transfer: '#C76AA5',
    transferSoft: '#3A1F31',
    tabBar: '#181818',
    headerBg: '#181818',
    fabBg: '#832161',
    fabText: '#FFFFFF',
    chipBg: '#2D2D30',
    chipActiveBg: '#9B7EDE',
    chipActiveText: '#1E1E1E',
    snackbarBg: '#EAE6EF',
    snackbarText: '#1C191F',
    snackbarAction: '#6B4FC4',
  },
} as const;

export type AppPalette = typeof PALETTE.light | typeof PALETTE.dark;

interface ThemeModeContextValue {
  preference: ThemePreference;
  setPreference: (pref: ThemePreference) => void;
  resolvedScheme: ColorScheme;
}

const ThemeModeContext = createContext<ThemeModeContextValue | null>(null);

const THEME_PREFERENCES = new Set<string>(Object.values(THEME_PREFERENCE));

export const ThemeModeProvider: FC<{ children: ReactNode }> = ({
  children,
}) => {
  const db = useSQLiteContext();
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>(
    THEME_PREFERENCE.system,
  );
  const userChangedRef = useRef(false);

  // 啟動時從外部 SQLite settings 表非同步讀取持久化的外觀主題偏好
  useEffect(() => {
    let active = true;
    getSetting(db, SETTING_KEY.themePreference)
      .then((saved) => {
        if (
          active &&
          !userChangedRef.current &&
          saved &&
          THEME_PREFERENCES.has(saved)
        ) {
          setPreferenceState(saved as ThemePreference);
        }
      })
      .catch((error) => {
        console.error('[ThemeMode] 讀取主題偏好失敗', error);
      });
    return () => {
      active = false;
    };
  }, [db]);

  function setPreference(pref: ThemePreference) {
    userChangedRef.current = true;
    setPreferenceState(pref);
    setSetting({
      db,
      key: SETTING_KEY.themePreference,
      value: pref,
    }).catch((error) => {
      console.error('[ThemeMode] 儲存主題偏好失敗', error);
    });
  }

  const resolvedScheme: ColorScheme = (() => {
    if (preference !== THEME_PREFERENCE.system) {
      return preference;
    }
    if (systemScheme === COLOR_SCHEME.dark) {
      return COLOR_SCHEME.dark;
    }
    return COLOR_SCHEME.light;
  })();

  return createElement(
    ThemeModeContext.Provider,
    { value: { preference, setPreference, resolvedScheme } },
    children,
  );
};

export function useThemeMode(): ThemeModeContextValue {
  const ctx = useContext(ThemeModeContext);
  const systemScheme = useColorScheme();
  if (ctx) return ctx;
  return {
    preference: THEME_PREFERENCE.system,
    setPreference: noop,
    resolvedScheme:
      systemScheme === COLOR_SCHEME.dark
        ? COLOR_SCHEME.dark
        : COLOR_SCHEME.light,
  };
}

export function useIsDark(): boolean {
  return useThemeMode().resolvedScheme === COLOR_SCHEME.dark;
}

export function usePalette(): AppPalette {
  return useIsDark() ? PALETTE.dark : PALETTE.light;
}
