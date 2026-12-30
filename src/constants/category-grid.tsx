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

import { getSetting, setSetting } from '@/db/repository';
import { SETTING_KEY } from '@/db/schema';
import { SUPPORTED_LOCALE } from '@/i18n';
import { useLanguage } from '@/i18n/provider';
import { noop } from '@/utils/noop';

export const CATEGORY_GRID_COLUMNS = {
  two: 2,
  three: 3,
  four: 4,
} as const;

export type CategoryGridColumns =
  (typeof CATEGORY_GRID_COLUMNS)[keyof typeof CATEGORY_GRID_COLUMNS];

export const CATEGORY_GRID_OPTIONS: readonly CategoryGridColumns[] = [
  CATEGORY_GRID_COLUMNS.two,
  CATEGORY_GRID_COLUMNS.three,
  CATEGORY_GRID_COLUMNS.four,
] as const;

const VALID_COLUMNS = new Set<number>(CATEGORY_GRID_OPTIONS);

interface CategoryGridContextValue {
  columns: CategoryGridColumns;
  setColumns: (cols: CategoryGridColumns) => void;
}

const CategoryGridContext = createContext<CategoryGridContextValue | null>(null);

export const CategoryGridProvider: FC<{ children: ReactNode }> = ({
  children,
}) => {
  const db = useSQLiteContext();
  const { resolvedLocale } = useLanguage();
  const [savedColumns, setSavedColumns] = useState<CategoryGridColumns | null>(
    null,
  );
  const userChangedRef = useRef(false);

  // 啟動時從外部 SQLite settings 表非同步讀取持久化的類別欄數偏好
  useEffect(() => {
    let active = true;
    getSetting(db, SETTING_KEY.categoryColumns)
      .then((saved) => {
        if (!active || userChangedRef.current || !saved) return;
        const parsed = Number(saved);
        if (VALID_COLUMNS.has(parsed)) {
          setSavedColumns(parsed as CategoryGridColumns);
        }
      })
      .catch((error) => {
        console.error('[CategoryGrid] 讀取類別欄數偏好失敗', error);
      });
    return () => {
      active = false;
    };
  }, [db]);

  function setColumns(cols: CategoryGridColumns) {
    userChangedRef.current = true;
    setSavedColumns(cols);
    setSetting({
      db,
      key: SETTING_KEY.categoryColumns,
      value: String(cols),
    }).catch((error) => {
      console.error('[CategoryGrid] 儲存類別欄數偏好失敗', error);
    });
  }

  const defaultColumns: CategoryGridColumns =
    resolvedLocale === SUPPORTED_LOCALE.en
      ? CATEGORY_GRID_COLUMNS.three
      : CATEGORY_GRID_COLUMNS.four;

  const columns: CategoryGridColumns = savedColumns ?? defaultColumns;

  return (
    <CategoryGridContext.Provider value={{ columns, setColumns }}>
      {children}
    </CategoryGridContext.Provider>
  );
};

export function useCategoryGrid(): CategoryGridContextValue {
  const ctx = useContext(CategoryGridContext);
  if (ctx) return ctx;
  return {
    columns: CATEGORY_GRID_COLUMNS.four,
    setColumns: noop,
  };
}
