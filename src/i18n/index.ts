import { I18nKey, ZH_TW } from '@/i18n/zh-TW';

export const SUPPORTED_LOCALE = {
  zhTW: 'zh-TW',
} as const;

export type SupportedLocale =
  (typeof SUPPORTED_LOCALE)[keyof typeof SUPPORTED_LOCALE];

const DICTIONARIES: Record<SupportedLocale, Record<I18nKey, string>> = {
  [SUPPORTED_LOCALE.zhTW]: ZH_TW,
} as const;

let currentLocale: SupportedLocale = SUPPORTED_LOCALE.zhTW;

export function getLocale(): SupportedLocale {
  return currentLocale;
}

export function setLocale(locale: SupportedLocale): void {
  currentLocale = locale;
}

/**
 * 輕量型別安全翻譯函式（目前僅支援 zh-TW，不額外引入 i18next 以減少依賴與 APK 體積）。
 * 未來若需在執行期即時切換多語系或處理複數規則（pluralization），
 * 可直接將此檔內部替換為 i18next / react-i18next，不需更動各畫面呼叫端。
 */
export function t(
  key: I18nKey,
  params?: Record<string, string | number>,
): string {
  const template = DICTIONARIES[currentLocale][key] ?? key;
  if (!params) return template;

  return template.replace(/\{(\w+)\}/g, (_, token: string) =>
    params[token] !== undefined ? String(params[token]) : `{${token}}`,
  );
}

export type { I18nKey };
