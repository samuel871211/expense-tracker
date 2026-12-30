import { EN } from '@/i18n/en';
import { I18nKey, ZH_TW } from '@/i18n/zh-TW';

export const SUPPORTED_LOCALE = {
  zhTW: 'zh-TW',
  en: 'en',
} as const;

export type SupportedLocale =
  (typeof SUPPORTED_LOCALE)[keyof typeof SUPPORTED_LOCALE];

export const LANGUAGE_PREFERENCE = {
  system: 'system',
  zhTW: 'zh-TW',
  en: 'en',
} as const;

export type LanguagePreference =
  (typeof LANGUAGE_PREFERENCE)[keyof typeof LANGUAGE_PREFERENCE];

const DICTIONARIES: Record<SupportedLocale, Record<I18nKey, string>> = {
  [SUPPORTED_LOCALE.zhTW]: ZH_TW,
  [SUPPORTED_LOCALE.en]: EN,
} as const;

export function detectSystemLocale(): SupportedLocale {
  try {
    const systemLocale = Intl.DateTimeFormat().resolvedOptions().locale;
    if (
      typeof systemLocale === 'string' &&
      /^zh(?:[-_]|$)/i.test(systemLocale)
    ) {
      return SUPPORTED_LOCALE.zhTW;
    }
  } catch {
    // Fallback to English if Intl locale resolution fails
  }
  return SUPPORTED_LOCALE.en;
}

export function resolveLocale(pref: LanguagePreference): SupportedLocale {
  if (pref === LANGUAGE_PREFERENCE.system) {
    return detectSystemLocale();
  }
  return pref;
}

let currentLocale: SupportedLocale = detectSystemLocale();

export function getLocale(): SupportedLocale {
  return currentLocale;
}

export function setLocale(locale: SupportedLocale): void {
  currentLocale = locale;
}

export function translate(args: {
  locale: SupportedLocale;
  key: I18nKey;
  params?: Record<string, string | number>;
}): string {
  const template = DICTIONARIES[args.locale][args.key] ?? args.key;
  if (!args.params) return template;

  return template.replace(/\{(\w+)\}/g, (_, token: string) =>
    args.params?.[token] !== undefined ? String(args.params[token]) : `{${token}}`,
  );
}

/**
 * 輕量型別安全翻譯函式（支援 zh-TW 與 en，不額外引入 i18next 以減少依賴與 APK 體積）。
 * 預設依系統語系自動選擇（所有 zh-* 語系顯示 zh-TW，其餘顯示 en），並可由設定頁覆寫。
 */
export function t(
  key: I18nKey,
  params?: Record<string, string | number>,
): string {
  return translate({ locale: currentLocale, key, params });
}

export type { I18nKey };
