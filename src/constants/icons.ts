import type { ComponentProps } from 'react';
import { Ionicons } from '@expo/vector-icons';

import type { AppPalette } from '@/constants/palette';
import { ACCOUNT_TYPE, type AccountType } from '@/db/types';
import type { I18nKey } from '@/i18n';

export type IoniconName = ComponentProps<typeof Ionicons>['name'];

export interface CategoryIconOption {
  name: IoniconName;
  labelKey: I18nKey;
  /** 同色系 3 階預設色碼（主色、亮一階、暗一階），新增類別或還原 JSON 時自動配發 */
  colors: readonly [string, string, string];
}

/**
 * 精選 17 個類別 Icon，涵蓋餐飲、生活、藥粧、醫療、交通、服飾、3C、
 * 娛樂、家庭/孝親、伴侶、保險、教育/學貸、投資、薪資/應收、其他與未知。
 */
export const CATEGORY_ICON_OPTIONS: readonly CategoryIconOption[] = [
  { name: 'restaurant-outline', labelKey: 'icon.dining', colors: ['#F97316', '#FB923C', '#EA580C'] },
  { name: 'cafe-outline', labelKey: 'icon.snack', colors: ['#F59E0B', '#FBBF24', '#D97706'] },
  { name: 'cart-outline', labelKey: 'icon.daily', colors: ['#3B82F6', '#60A5FA', '#2563EB'] },
  { name: 'sparkles-outline', labelKey: 'icon.cosmetics', colors: ['#D946EF', '#E879F9', '#C026D3'] },
  { name: 'medkit-outline', labelKey: 'icon.medical', colors: ['#EF4444', '#F87171', '#DC2626'] },
  { name: 'bus-outline', labelKey: 'icon.transport', colors: ['#10B981', '#34D399', '#059669'] },
  { name: 'shirt-outline', labelKey: 'icon.clothing', colors: ['#6366F1', '#818CF8', '#4F46E5'] },
  { name: 'laptop-outline', labelKey: 'icon.electronics', colors: ['#0EA5E9', '#38BDF8', '#0284C7'] },
  { name: 'game-controller-outline', labelKey: 'icon.entertainment', colors: ['#8B5CF6', '#A78BFA', '#7C3AED'] },
  { name: 'home-outline', labelKey: 'icon.family', colors: ['#CA8A04', '#EAB308', '#A16207'] },
  { name: 'heart-outline', labelKey: 'icon.partner', colors: ['#EC4899', '#F472B6', '#DB2777'] },
  { name: 'shield-checkmark-outline', labelKey: 'icon.insurance', colors: ['#14B8A6', '#2DD4BF', '#0D9488'] },
  { name: 'school-outline', labelKey: 'icon.education', colors: ['#2563EB', '#0891B2', '#60A5FA'] },
  { name: 'trending-up-outline', labelKey: 'icon.investment', colors: ['#059669', '#10B981', '#047857'] },
  { name: 'cash-outline', labelKey: 'icon.salary', colors: ['#16A34A', '#4ADE80', '#15803D'] },
  { name: 'pricetag-outline', labelKey: 'icon.other', colors: ['#84CC16', '#A3E635', '#65A30D'] },
  { name: 'help-circle-outline', labelKey: 'icon.unknown', colors: ['#64748B', '#94A3B8', '#475569'] },
] as const;

/** 全域圖表備用色票（當同一 Icon 超過 3 個類別時依序挑選未使用色碼） */
export const FALLBACK_CHART_COLORS: readonly string[] = [
  '#F97316',
  '#3B82F6',
  '#10B981',
  '#EC4899',
  '#8B5CF6',
  '#0EA5E9',
  '#EF4444',
  '#F59E0B',
  '#14B8A6',
  '#6366F1',
  '#D946EF',
  '#84CC16',
  '#0891B2',
  '#CA8A04',
  '#E11D48',
  '#2563EB',
  '#059669',
  '#9333EA',
  '#EA580C',
  '#64748B',
] as const;

/**
 * 依三層 fallback 規則為類別配發預設色碼：
 * 1. 先從該 Icon 的同色系 3 階挑未使用色碼
 * 2. 若 3 階皆已使用，從全域色票挑第一個未使用色碼
 * 3. 若皆已使用，依已用數量輪詢保底
 */
export function pickCategoryColor(
  icon: IoniconName,
  usedColors: readonly string[],
): string {
  const used = new Set(usedColors.map((c) => c.toUpperCase()));
  const option = CATEGORY_ICON_OPTIONS.find((item) => item.name === icon);

  if (option) {
    for (const color of option.colors) {
      if (!used.has(color.toUpperCase())) return color;
    }
  }

  for (const color of FALLBACK_CHART_COLORS) {
    if (!used.has(color.toUpperCase())) return color;
  }

  return FALLBACK_CHART_COLORS[usedColors.length % FALLBACK_CHART_COLORS.length];
}

export function getAccountTypeVisual(
  type: AccountType,
  palette: AppPalette,
): { icon: IoniconName; color: string } {
  if (type === ACCOUNT_TYPE.stock) {
    return { icon: 'trending-up-outline', color: palette.income };
  }
  if (type === ACCOUNT_TYPE.credit_card) {
    return { icon: 'card-outline', color: palette.transfer };
  }
  return { icon: 'wallet-outline', color: palette.primary };
}
