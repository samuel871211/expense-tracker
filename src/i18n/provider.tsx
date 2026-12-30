import { useSQLiteContext } from 'expo-sqlite';
import {
  createContext,
  type FC,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

import { useDataSync } from '@/db/provider';
import { getSetting, setSetting } from '@/db/repository';
import { SETTING_KEY } from '@/db/schema';
import {
  getLocale,
  type I18nKey,
  LANGUAGE_PREFERENCE,
  type LanguagePreference,
  resolveLocale,
  setLocale,
  type SupportedLocale,
  t as globalT,
  translate,
} from '@/i18n';
import { noop } from '@/utils/noop';

interface LanguageContextValue {
  preference: LanguagePreference;
  setPreference: (pref: LanguagePreference) => void;
  resolvedLocale: SupportedLocale;
  t: (key: I18nKey, params?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

const LANGUAGE_PREFERENCES = new Set<string>(
  Object.values(LANGUAGE_PREFERENCE),
);

export const LanguageProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const db = useSQLiteContext();
  const { notifyChange } = useDataSync();
  const [preference, setPreferenceState] = useState<LanguagePreference>(
    LANGUAGE_PREFERENCE.system,
  );
  const userChangedRef = useRef(false);

  // 啟動時從外部 SQLite settings 表非同步讀取持久化的語言偏好
  useEffect(() => {
    let active = true;
    getSetting(db, SETTING_KEY.languagePreference)
      .then((saved) => {
        if (
          active &&
          !userChangedRef.current &&
          saved &&
          LANGUAGE_PREFERENCES.has(saved)
        ) {
          const nextPref = saved as LanguagePreference;
          const nextLocale = resolveLocale(nextPref);
          const changed = nextLocale !== getLocale();
          setLocale(nextLocale);
          setPreferenceState(nextPref);
          if (changed) {
            notifyChange();
          }
        }
      })
      .catch((error) => {
        console.error('[Language] 讀取語言偏好失敗', error);
      });
    return () => {
      active = false;
    };
  }, [db, notifyChange]);

  function setPreference(pref: LanguagePreference) {
    userChangedRef.current = true;
    const nextLocale = resolveLocale(pref);
    const changed = nextLocale !== getLocale();
    setLocale(nextLocale);
    setPreferenceState(pref);
    if (changed) {
      notifyChange();
    }
    setSetting({
      db,
      key: SETTING_KEY.languagePreference,
      value: pref,
    }).catch((error) => {
      console.error('[Language] 儲存語言偏好失敗', error);
    });
  }

  const resolvedLocale = resolveLocale(preference);

  function t(key: I18nKey, params?: Record<string, string | number>): string {
    return translate({ locale: resolvedLocale, key, params });
  }

  return (
    <LanguageContext.Provider
      value={{ preference, setPreference, resolvedLocale, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (ctx) return ctx;
  return {
    preference: LANGUAGE_PREFERENCE.system,
    setPreference: noop,
    resolvedLocale: getLocale(),
    t: globalT,
  };
}
