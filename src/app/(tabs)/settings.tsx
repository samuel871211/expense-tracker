import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { useSQLiteContext } from 'expo-sqlite';
import { type FC, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  LayoutAnimation,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSnackbar } from '@/components/snackbar-provider';
import { CATEGORY_ICON_OPTIONS, IoniconName } from '@/constants/icons';
import {
  THEME_PREFERENCE,
  ThemePreference,
  useIsDark,
  usePalette,
  useThemeMode,
} from '@/constants/palette';
import { restoreBackupJson, validateBackupJson } from '@/db/backup';
import { useDataSync } from '@/db/provider';
import {
  countAllTransactions,
  countCategoryTransactions,
  createCategory,
  deleteCategory,
  getCategories,
  getSetting,
  reorderCategories,
  setSetting,
  updateCategory,
} from '@/db/repository';
import { SETTING_KEY } from '@/db/schema';
import {
  CATEGORY_GRID_COLUMNS,
  CATEGORY_TYPE,
  type Category,
  type CategoryGridColumns,
  type CategoryType,
  DEFAULT_CATEGORY_GRID_COLUMNS,
  DEFAULT_TRANSACTION_NOTE_DISPLAY,
  DEFAULT_TRANSACTION_ROW_LAYOUT,
  getCategoryGridItemWidth,
  parseCategoryGridColumns,
  parseTransactionNoteDisplay,
  parseTransactionRowLayout,
  TRANSACTION_NOTE_DISPLAY,
  TRANSACTION_ROW_LAYOUT,
  type TransactionNoteDisplay,
  type TransactionRowLayout,
} from '@/db/types';
import { t } from '@/i18n';
import { getBackupStatus, shareBackupJson } from '@/utils/backup-helper';
import { formatCurrency } from '@/utils/format';
import { noop } from '@/utils/noop';

const ICON_GRID_COLUMNS = 4;
const ICON_GRID_ITEM_WIDTH = `${100 / ICON_GRID_COLUMNS}%` as const;

const CATEGORY_COLUMN_OPTIONS = [
  CATEGORY_GRID_COLUMNS.two,
  CATEGORY_GRID_COLUMNS.three,
  CATEGORY_GRID_COLUMNS.four,
] as const;

const PREVIEW_ROW_INDICES = [0, 1] as const;

const TX_LAYOUT_OPTIONS = [
  TRANSACTION_ROW_LAYOUT.inline,
  TRANSACTION_ROW_LAYOUT.stacked,
] as const;

const TX_NOTE_DISPLAY_OPTIONS = [
  TRANSACTION_NOTE_DISPLAY.multiline,
  TRANSACTION_NOTE_DISPLAY.singleLine,
  TRANSACTION_NOTE_DISPLAY.hidden,
] as const;

const SORT_DIRECTION = {
  up: -1,
  down: 1,
} as const;

type SortDirection = (typeof SORT_DIRECTION)[keyof typeof SORT_DIRECTION];

const ACCORDION_KEY = {
  theme: 'theme',
  txLayout: 'txLayout',
  expense: 'expense',
  income: 'income',
  backup: 'backup',
} as const;

type AccordionKey = (typeof ACCORDION_KEY)[keyof typeof ACCORDION_KEY];

interface CategoryGridSectionProps {
  type: CategoryType;
  list: readonly Category[];
  columns: CategoryGridColumns;
  showHidden: boolean;
  isSorting: boolean;
  activeSortId: number | null;
  rippleColor: string;
  onToggleShowHidden: () => void;
  onChangeColumns: (type: CategoryType, col: CategoryGridColumns) => void;
  onSelectSortItem: (id: number) => void;
  onMoveCategory: (params: {
    type: CategoryType;
    id: number;
    direction: SortDirection;
    showHidden: boolean;
  }) => void;
  onEditCategory: (cat: Category) => void;
  onFinishSorting: () => void;
  onAddCategory: (type: CategoryType) => void;
  onStartSorting: (type: CategoryType) => void;
}

const CategoryGridSection: FC<CategoryGridSectionProps> = ({
  type,
  list,
  columns,
  showHidden,
  isSorting,
  activeSortId,
  rippleColor,
  onToggleShowHidden,
  onChangeColumns,
  onSelectSortItem,
  onMoveCategory,
  onEditCategory,
  onFinishSorting,
  onAddCategory,
  onStartSorting,
}) => {
  const palette = usePalette();
  const isDark = useIsDark();
  const itemWidth = getCategoryGridItemWidth(columns);
  const hiddenCount = list.filter((c) => c.isHidden).length;
  const visibleList = list.filter((c) => showHidden || !c.isHidden);
  const btnRipple = isDark
    ? 'rgba(255, 255, 255, 0.22)'
    : palette.primary + '33';

  return (
    <View style={[styles.accordionBody, { borderTopColor: palette.border }]}>
      <View style={styles.columnSelectorWrap}>
        <Text
          style={[
            styles.columnSelectorLabel,
            { color: palette.textSecondary },
          ]}>
          {t('settings.categoryColumnsLabel')}
        </Text>
        <View style={styles.columnOptionRow}>
          {CATEGORY_COLUMN_OPTIONS.map((col) => {
            const active = columns === col;
            return (
              <Pressable
                key={col}
                onPress={() => onChangeColumns(type, col)}
                android_ripple={{
                  color: btnRipple,
                  borderless: false,
                  foreground: true,
                }}
                style={({ pressed }) => [
                  styles.columnOptionCard,
                  {
                    backgroundColor: active
                      ? palette.primarySoft
                      : palette.background,
                    borderColor: active ? palette.primary : palette.border,
                    transform: [{ scale: pressed ? 0.96 : 1 }],
                  },
                ]}>
                <Text
                  style={[
                    styles.columnOptionTitle,
                    { color: active ? palette.primary : palette.text },
                  ]}>
                  {t('settings.categoryColumnsOption', { count: col })}
                </Text>
                <View style={styles.columnPreviewBox}>
                  {PREVIEW_ROW_INDICES.map((rowIdx) => (
                    <View key={rowIdx} style={styles.columnPreviewRow}>
                      {Array.from({ length: col }, (_, cellIdx) => (
                        <View
                          key={cellIdx}
                          style={[
                            styles.columnPreviewCell,
                            {
                              backgroundColor: active
                                ? palette.primary + '33'
                                : palette.surfaceSecondary,
                              borderColor: active
                                ? palette.primary
                                : palette.border,
                            },
                          ]}
                        />
                      ))}
                    </View>
                  ))}
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      {isSorting ? (
        <View style={styles.sortListWrap}>
          {visibleList.map((cat, idx) => {
            const isRowStart = idx % columns === 0;
            const rowNumber = Math.floor(idx / columns) + 1;
            const isFirst = idx === 0;
            const isLast = idx === visibleList.length - 1;
            const isFocused = activeSortId === cat.id;

            return (
              <View key={cat.id}>
                {isRowStart && (
                  <View
                    style={[
                      styles.rowGroupHeader,
                      idx > 0 && { marginTop: 8 },
                    ]}>
                    <Text
                      style={[
                        styles.rowGroupHeaderText,
                        { color: palette.textMuted },
                      ]}>
                      {t('settings.categoryRowLabel', { row: rowNumber })}
                    </Text>
                    <View
                      style={[
                        styles.rowGroupLine,
                        { backgroundColor: palette.border },
                      ]}
                    />
                  </View>
                )}
                <Pressable
                  onPress={() => onSelectSortItem(cat.id)}
                  style={[
                    styles.sortRow,
                    {
                      backgroundColor: isFocused
                        ? palette.primarySoft
                        : palette.background,
                      borderColor: isFocused
                        ? palette.primary + '55'
                        : palette.border,
                      borderLeftWidth: isFocused ? 4 : StyleSheet.hairlineWidth,
                      borderLeftColor: isFocused
                        ? palette.primary
                        : palette.border,
                      paddingLeft: isFocused ? 9 : 12,
                    },
                  ]}>
                  <View
                    style={[
                      styles.sortCatIconWrap,
                      {
                        backgroundColor: cat.color + '1F',
                        opacity: cat.isHidden ? 0.55 : 1,
                      },
                    ]}>
                    <Ionicons name={cat.icon} size={18} color={cat.color} />
                  </View>
                  <View style={styles.sortCatBody}>
                    <Text
                      style={[
                        styles.sortCatName,
                        {
                          color: isFocused
                            ? palette.primary
                            : cat.isHidden
                              ? palette.textMuted
                              : palette.text,
                        },
                      ]}
                      numberOfLines={1}>
                      {cat.name}
                    </Text>
                    {cat.isHidden && (
                      <View
                        style={[
                          styles.hiddenBadge,
                          { backgroundColor: palette.surfaceSecondary },
                        ]}>
                        <Text
                          style={[
                            styles.hiddenBadgeText,
                            { color: palette.textMuted },
                          ]}>
                          {t('accounts.hiddenBadge')}
                        </Text>
                      </View>
                    )}
                  </View>
                  <View style={styles.sortControls}>
                    <Pressable
                      disabled={isFirst}
                      onPress={() =>
                        onMoveCategory({
                          type,
                          id: cat.id,
                          direction: SORT_DIRECTION.up,
                          showHidden,
                        })
                      }
                      android_ripple={{
                        color: btnRipple,
                        borderless: false,
                        foreground: true,
                      }}
                      style={({ pressed }) => [
                        styles.sortBtn,
                        {
                          backgroundColor: isFocused
                            ? palette.surface
                            : palette.surfaceSecondary,
                          borderColor: isFocused
                            ? palette.primary + '55'
                            : 'transparent',
                          opacity: isFirst ? 0.28 : 1,
                          transform: [{ scale: !isFirst && pressed ? 0.92 : 1 }],
                        },
                      ]}>
                      <Ionicons
                        name="arrow-up"
                        size={19}
                        color={isFocused ? palette.primary : palette.text}
                      />
                    </Pressable>
                    <Pressable
                      disabled={isLast}
                      onPress={() =>
                        onMoveCategory({
                          type,
                          id: cat.id,
                          direction: SORT_DIRECTION.down,
                          showHidden,
                        })
                      }
                      android_ripple={{
                        color: btnRipple,
                        borderless: false,
                        foreground: true,
                      }}
                      style={({ pressed }) => [
                        styles.sortBtn,
                        {
                          backgroundColor: isFocused
                            ? palette.surface
                            : palette.surfaceSecondary,
                          borderColor: isFocused
                            ? palette.primary + '55'
                            : 'transparent',
                          opacity: isLast ? 0.28 : 1,
                          transform: [{ scale: !isLast && pressed ? 0.92 : 1 }],
                        },
                      ]}>
                      <Ionicons
                        name="arrow-down"
                        size={19}
                        color={isFocused ? palette.primary : palette.text}
                      />
                    </Pressable>
                  </View>
                </Pressable>
              </View>
            );
          })}
        </View>
      ) : (
        <View style={styles.categoryGrid}>
          {visibleList.map((cat) => (
            <View
              key={cat.id}
              style={[styles.categoryGridItem, { width: itemWidth }]}>
              <Pressable
                onPress={() => onEditCategory(cat)}
                android_ripple={{
                  color: cat.color + '33',
                  borderless: false,
                  foreground: true,
                }}
                style={({ pressed }) => [
                  styles.catGridCell,
                  {
                    backgroundColor: palette.background,
                    borderColor: palette.border,
                    opacity: cat.isHidden ? 0.55 : 1,
                    transform: [{ scale: pressed ? 0.94 : 1 }],
                  },
                ]}>
                <View
                  style={[
                    styles.catIconWrap,
                    { backgroundColor: cat.color + '1F' },
                  ]}>
                  <Ionicons name={cat.icon} size={20} color={cat.color} />
                </View>
                <Text
                  style={[styles.catGridLabel, { color: palette.text }]}
                  maxFontSizeMultiplier={1.15}
                  numberOfLines={1}>
                  {cat.name}
                </Text>
              </Pressable>
            </View>
          ))}
        </View>
      )}

      {hiddenCount > 0 && (
        <Pressable
          onPress={onToggleShowHidden}
          style={styles.hiddenCategoryToggle}>
          <Ionicons
            name={showHidden ? 'eye-off-outline' : 'eye-outline'}
            size={15}
            color={palette.textSecondary}
          />
          <Text
            style={[
              styles.hiddenCategoryToggleText,
              { color: palette.textSecondary },
            ]}>
            {showHidden
              ? t('settings.hideHiddenCategories')
              : t('settings.showHiddenCategories', { count: hiddenCount })}
          </Text>
        </Pressable>
      )}

      {isSorting ? (
        <Pressable
          onPress={onFinishSorting}
          android_ripple={{
            color: 'rgba(255, 255, 255, 0.24)',
            borderless: false,
            foreground: true,
          }}
          style={({ pressed }) => [
            styles.addCategoryBtn,
            {
              backgroundColor: palette.primary,
              opacity: pressed ? 0.85 : 1,
            },
          ]}>
          <Ionicons name="checkmark" size={18} color="#FFFFFF" />
          <Text style={[styles.addCategoryText, { color: '#FFFFFF' }]}>
            {t('settings.doneSortingCategories')}
          </Text>
        </Pressable>
      ) : (
        <View style={styles.categoryFooterRow}>
          <Pressable
            onPress={() => onAddCategory(type)}
            android_ripple={{
              color: palette.primary + '22',
              borderless: false,
              foreground: true,
            }}
            style={({ pressed }) => [
              styles.categoryFooterBtn,
              {
                flex: 1,
                backgroundColor: palette.primarySoft,
                opacity: pressed ? 0.8 : 1,
              },
            ]}>
            <Ionicons name="add" size={18} color={palette.primary} />
            <Text style={[styles.addCategoryText, { color: palette.primary }]}>
              {t('common.add')}
            </Text>
          </Pressable>
          {visibleList.length > 1 && (
            <Pressable
              onPress={() => onStartSorting(type)}
              android_ripple={{
                color: rippleColor,
                borderless: false,
                foreground: true,
              }}
              style={({ pressed }) => [
                styles.categoryFooterBtn,
                {
                  flex: 1,
                  backgroundColor: palette.surfaceSecondary,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}>
              <Ionicons
                name="swap-vertical-outline"
                size={16}
                color={palette.text}
              />
              <Text style={[styles.addCategoryText, { color: palette.text }]}>
                {t('settings.sortCategories')}
              </Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
};

const SettingsScreen: FC = () => {
  const db = useSQLiteContext();
  const { version, notifyChange } = useDataSync();
  const { showSnackbar } = useSnackbar();
  const palette = usePalette();
  const isDark = useIsDark();
  const { preference, setPreference } = useThemeMode();
  const [expanded, setExpanded] = useState<AccordionKey | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [showHiddenExpense, setShowHiddenExpense] = useState(false);
  const [showHiddenIncome, setShowHiddenIncome] = useState(false);
  const [expenseColumns, setExpenseColumns] = useState<CategoryGridColumns>(
    DEFAULT_CATEGORY_GRID_COLUMNS,
  );
  const [incomeColumns, setIncomeColumns] = useState<CategoryGridColumns>(
    DEFAULT_CATEGORY_GRID_COLUMNS,
  );
  const [txRowLayout, setTxRowLayout] = useState<TransactionRowLayout>(
    DEFAULT_TRANSACTION_ROW_LAYOUT,
  );
  const [txNoteDisplay, setTxNoteDisplay] = useState<TransactionNoteDisplay>(
    DEFAULT_TRANSACTION_NOTE_DISPLAY,
  );
  const [sortingType, setSortingType] = useState<CategoryType | null>(null);
  const [activeSortId, setActiveSortId] = useState<number | null>(null);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [txCount, setTxCount] = useState(0);
  const [isExportingBackup, setIsExportingBackup] = useState(false);
  const categoriesRef = useRef<Category[]>([]);
  const reorderQueueRef = useRef<Promise<void>>(Promise.resolve());
  const pendingReorderCountRef = useRef(0);
  const reorderEpochRef = useRef(0);

  const [iconModalVisible, setIconModalVisible] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(
    null,
  );
  const [editingCategoryType, setEditingCategoryType] = useState<CategoryType>(
    CATEGORY_TYPE.expense,
  );
  const [editingName, setEditingName] = useState('');
  const [selectedIcon, setSelectedIcon] =
    useState<IoniconName>('restaurant-outline');
  const [editingIsHidden, setEditingIsHidden] = useState(false);
  const [canDeleteCategory, setCanDeleteCategory] = useState(false);
  const [importLoadingText, setImportLoadingText] = useState<string | null>(
    null,
  );
  const importBusyRef = useRef(false);

  // 與外部 SQLite 同步：掛載或資料異動時非同步重新查詢所有收支類別與備份狀態
  useEffect(() => {
    let active = true;
    const fetchEpoch = reorderEpochRef.current;
    Promise.all([
      getCategories(db),
      getSetting(db, SETTING_KEY.lastBackupAt),
      countAllTransactions(db),
      getSetting(db, SETTING_KEY.expenseCategoryColumns),
      getSetting(db, SETTING_KEY.incomeCategoryColumns),
      getSetting(db, SETTING_KEY.transactionRowLayout),
      getSetting(db, SETTING_KEY.transactionNoteDisplay),
    ])
      .then(
        ([
          rows,
          backupAt,
          totalTx,
          rawExpenseCols,
          rawIncomeCols,
          rawTxRowLayout,
          rawTxNoteDisplay,
        ]) => {
          if (!active) return;
          if (
            fetchEpoch === reorderEpochRef.current &&
            pendingReorderCountRef.current === 0
          ) {
            categoriesRef.current = rows;
            setCategories(rows);
          }
          setLastBackupAt(backupAt);
          setTxCount(totalTx);
          setExpenseColumns(parseCategoryGridColumns(rawExpenseCols));
          setIncomeColumns(parseCategoryGridColumns(rawIncomeCols));
          setTxRowLayout(parseTransactionRowLayout(rawTxRowLayout));
          setTxNoteDisplay(parseTransactionNoteDisplay(rawTxNoteDisplay));
        },
      )
      .catch((error) => {
        console.error('[SettingsScreen] 載入設定頁資料失敗', error);
        if (active) Alert.alert(t('common.error'), t('common.loadError'));
      });
    return () => {
      active = false;
    };
  }, [db, version]);

  const expenseCategories = categories.filter(
    (c) => c.type === CATEGORY_TYPE.expense,
  );
  const incomeCategories = categories.filter(
    (c) => c.type === CATEGORY_TYPE.income,
  );

  const rippleColor = isDark
    ? 'rgba(255, 255, 255, 0.14)'
    : 'rgba(0, 0, 0, 0.08)';

  function toggleAccordion(key: AccordionKey) {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setSortingType(null);
    setActiveSortId(null);
    setExpanded((prev) => (prev === key ? null : key));
  }

  function startSorting(type: CategoryType) {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setSortingType(type);
    setActiveSortId(null);
  }

  function finishSorting() {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setSortingType(null);
    setActiveSortId(null);
  }

  function handleChangeCategoryColumns(
    type: CategoryType,
    nextColumns: CategoryGridColumns,
  ) {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const settingKey =
      type === CATEGORY_TYPE.expense
        ? SETTING_KEY.expenseCategoryColumns
        : SETTING_KEY.incomeCategoryColumns;
    if (type === CATEGORY_TYPE.expense) {
      setExpenseColumns(nextColumns);
    } else {
      setIncomeColumns(nextColumns);
    }
    setSetting({ db, key: settingKey, value: String(nextColumns) })
      .then(notifyChange)
      .catch((error) => {
        console.error('[SettingsScreen] 儲存類別欄數設定失敗', error);
        Alert.alert(t('common.error'), t('common.loadError'));
        notifyChange();
      });
  }

  function handleChangeTxRowLayout(nextLayout: TransactionRowLayout) {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setTxRowLayout(nextLayout);
    setSetting({
      db,
      key: SETTING_KEY.transactionRowLayout,
      value: nextLayout,
    })
      .then(notifyChange)
      .catch((error) => {
        console.error('[SettingsScreen] 儲存明細版面設定失敗', error);
        Alert.alert(t('common.error'), t('common.loadError'));
        notifyChange();
      });
  }

  function handleChangeTxNoteDisplay(nextNoteDisplay: TransactionNoteDisplay) {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setTxNoteDisplay(nextNoteDisplay);
    setSetting({
      db,
      key: SETTING_KEY.transactionNoteDisplay,
      value: nextNoteDisplay,
    })
      .then(notifyChange)
      .catch((error) => {
        console.error('[SettingsScreen] 儲存備註顯示設定失敗', error);
        Alert.alert(t('common.error'), t('common.loadError'));
        notifyChange();
      });
  }

  function moveCategory(params: {
    type: CategoryType;
    id: number;
    direction: SortDirection;
    showHidden: boolean;
  }) {
    const { type, id, direction, showHidden } = params;
    setActiveSortId(id);

    const current = categoriesRef.current;
    const visibleTypeIds = current
      .filter((c) => c.type === type && (showHidden || !c.isHidden))
      .map((c) => c.id);
    const pos = visibleTypeIds.indexOf(id);
    const swapPos = pos + direction;
    if (pos < 0 || swapPos < 0 || swapPos >= visibleTypeIds.length) return;

    const idxA = current.findIndex((c) => c.id === visibleTypeIds[pos]);
    const idxB = current.findIndex((c) => c.id === visibleTypeIds[swapPos]);
    const next = [...current];
    [next[idxA], next[idxB]] = [next[idxB], next[idxA]];

    categoriesRef.current = next;
    setCategories(next);

    const orderedTypeIds = next
      .filter((c) => c.type === type)
      .map((c) => c.id);

    reorderEpochRef.current += 1;
    pendingReorderCountRef.current += 1;
    reorderQueueRef.current = reorderQueueRef.current
      .then(() => reorderCategories(db, orderedTypeIds))
      .then(() => {
        pendingReorderCountRef.current -= 1;
        if (pendingReorderCountRef.current === 0) {
          notifyChange();
        }
      })
      .catch((error) => {
        pendingReorderCountRef.current = Math.max(
          pendingReorderCountRef.current - 1,
          0,
        );
        console.error('[SettingsScreen] 儲存類別排序失敗', error);
        Alert.alert(t('common.error'), t('settings.reorderFailed'));
        if (pendingReorderCountRef.current === 0) {
          notifyChange();
        }
      });
  }

  function openAddCategory(type: CategoryType) {
    setEditingCategoryId(null);
    setEditingCategoryType(type);
    setEditingName('');
    setSelectedIcon(
      type === CATEGORY_TYPE.income ? 'cash-outline' : 'restaurant-outline',
    );
    setEditingIsHidden(false);
    setCanDeleteCategory(false);
    setIconModalVisible(true);
  }

  async function openEditCategory(cat: Category) {
    setEditingCategoryId(cat.id);
    setEditingCategoryType(cat.type);
    setEditingName(cat.name);
    setSelectedIcon(cat.icon);
    setEditingIsHidden(cat.isHidden);
    setCanDeleteCategory(false);
    setIconModalVisible(true);

    try {
      const txCount = await countCategoryTransactions(db, cat.id);
      setCanDeleteCategory(txCount === 0);
    } catch {
      setCanDeleteCategory(false);
    }
  }

  async function handleSaveCategory() {
    const trimmed = editingName.trim();
    if (trimmed.length === 0) {
      Alert.alert(t('common.error'), t('settings.categoryNameRequired'));
      return;
    }

    try {
      if (editingCategoryId !== null) {
        await updateCategory({
          db,
          id: editingCategoryId,
          name: trimmed,
          icon: selectedIcon,
          isHidden: editingIsHidden,
        });
      } else {
        await createCategory({
          db,
          name: trimmed,
          type: editingCategoryType,
          icon: selectedIcon,
        });
      }
      notifyChange();
      setIconModalVisible(false);
      showSnackbar({
        message:
          editingCategoryId !== null
            ? t('settings.categoryUpdated', { name: trimmed })
            : t('settings.categoryAdded', { name: trimmed }),
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : '';
      if (msg.includes('UNIQUE')) {
        Alert.alert(t('common.error'), t('settings.categoryNameDuplicate'));
      } else {
        Alert.alert(t('common.error'), msg || t('common.error'));
      }
    }
  }

  function handleDeleteCategory() {
    if (editingCategoryId === null || !canDeleteCategory) return;
    const idToDelete = editingCategoryId;
    const label = editingName.trim();
    Alert.alert(
      t('settings.deleteCategoryTitle'),
      t('settings.deleteCategoryMessage', { name: label }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteCategory(db, idToDelete);
              notifyChange();
              setIconModalVisible(false);
              showSnackbar({
                message: t('settings.categoryDeleted', { name: label }),
              });
            } catch (error) {
              Alert.alert(
                t('common.error'),
                error instanceof Error ? error.message : t('common.error'),
              );
            }
          },
        },
      ],
    );
  }

  async function handleExportJson() {
    if (isExportingBackup) return;
    setIsExportingBackup(true);
    try {
      await shareBackupJson({
        db,
        onAfterBackup: notifyChange,
      });
    } finally {
      setIsExportingBackup(false);
    }
  }

  async function handleImportJson() {
    if (importBusyRef.current || importLoadingText !== null) return;
    importBusyRef.current = true;
    let handedOffToAlert = false;
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: ['application/json', '*/*'],
        // Android 在 Expo Go 下 copyToCacheDirectory 會寫到 host cacheDir 導致 File.text() 權限拒絕；
        // 直接保留 content:// URI 由 ContentProviderFile 讀取可同時相容 Expo Go 與獨立 APK
        copyToCacheDirectory: false,
        multiple: false,
      });
      const asset = picked.canceled ? null : picked.assets[0];
      if (!asset) return;

      setImportLoadingText(t('settings.importReading'));
      await new Promise((resolve) => setTimeout(resolve, 0));

      const rawText = await new File(asset.uri).text();
      let parsed: unknown;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        setImportLoadingText(null);
        Alert.alert(t('settings.importInvalidTitle'), '檔案不是有效的 JSON 格式');
        return;
      }

      const validation = validateBackupJson(parsed);
      setImportLoadingText(null);
      if (!validation.ok) {
        Alert.alert(t('settings.importInvalidTitle'), validation.error);
        return;
      }

      const payload = validation.data;
      handedOffToAlert = true;
      Alert.alert(
        t('settings.importConfirmTitle'),
        t('settings.importConfirmMessage', {
          exportedAt: payload.exportedAt.replace('T', ' ').slice(0, 19),
          accounts: payload.accounts.length,
          categories: payload.categories.length,
          transactions: payload.transactions.length,
        }),
        [
          {
            text: t('common.cancel'),
            style: 'cancel',
            onPress: () => {
              importBusyRef.current = false;
            },
          },
          {
            text: t('common.confirm'),
            style: 'destructive',
            onPress: async () => {
              setImportLoadingText(t('settings.importLoading'));
              try {
                await restoreBackupJson(db, payload);
                notifyChange();
                showSnackbar({
                  message: t('settings.importSuccess', {
                    count: payload.transactions.length,
                  }),
                });
              } catch (restoreErr) {
                Alert.alert(
                  t('settings.importFailed'),
                  restoreErr instanceof Error
                    ? restoreErr.message
                    : t('common.error'),
                );
              } finally {
                setImportLoadingText(null);
                importBusyRef.current = false;
              }
            },
          },
        ],
        {
          cancelable: true,
          onDismiss: () => {
            importBusyRef.current = false;
          },
        },
      );
    } catch (error) {
      setImportLoadingText(null);
      Alert.alert(
        t('settings.importFailed'),
        error instanceof Error ? error.message : t('common.error'),
      );
    } finally {
      if (!handedOffToAlert) {
        importBusyRef.current = false;
      }
    }
  }

  const themeSubLabel = (() => {
    if (preference === THEME_PREFERENCE.system) return t('settings.themeSystem');
    if (preference === THEME_PREFERENCE.light) return t('settings.themeLight');
    return t('settings.themeDark');
  })();

  const backupStatus = getBackupStatus(lastBackupAt);
  const isBackupOverdue = txCount > 0 && backupStatus.isOverdue;

  const backupSubLabel = (() => {
    if (backupStatus.formattedDate !== null && backupStatus.daysSinceBackup !== null) {
      if (backupStatus.daysSinceBackup === 0) {
        return t('settings.backupTodaySub', {
          date: backupStatus.formattedDate,
        });
      }
      return t('settings.backupDaysAgoSub', {
        days: backupStatus.daysSinceBackup,
        date: backupStatus.formattedDate,
      });
    }
    return null;
  })();

  const appVersion = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: palette.background }]}
      edges={['top']}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: palette.text }]}>
          {t('settings.title')}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* Accordion 0: Theme Mode */}
        <View
          style={[
            styles.accordionCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}>
          <Pressable
            onPress={() => toggleAccordion('theme')}
            android_ripple={{
              color: rippleColor,
              borderless: false,
              foreground: true,
            }}
            style={styles.accordionHeader}>
            <View
              style={[
                styles.headerIcon,
                { backgroundColor: palette.transferSoft },
              ]}>
              <Ionicons
                name={isDark ? 'moon-outline' : 'sunny-outline'}
                size={18}
                color={palette.transfer}
              />
            </View>
            <View style={styles.headerBody}>
              <Text style={[styles.accordionTitle, { color: palette.text }]}>
                {t('settings.themeTitle')}
              </Text>
              <Text
                style={[styles.accordionSub, { color: palette.textSecondary }]}
                numberOfLines={1}>
                {themeSubLabel}
              </Text>
            </View>
            <Ionicons
              name={expanded === 'theme' ? 'chevron-up' : 'chevron-down'}
              size={20}
              color={palette.textMuted}
            />
          </Pressable>

          {expanded === 'theme' && (
            <View
              style={[
                styles.themeBody,
                { borderTopColor: palette.border },
              ]}>
              <View
                style={[
                  styles.themeSegment,
                  { backgroundColor: palette.surfaceSecondary },
                ]}>
                {(
                  [
                    { key: 'system', label: t('settings.themeSystem') },
                    { key: 'light', label: t('settings.themeLight') },
                    { key: 'dark', label: t('settings.themeDark') },
                  ] as { key: ThemePreference; label: string }[]
                ).map((opt) => {
                  const active = preference === opt.key;
                  return (
                    <Pressable
                      key={opt.key}
                      onPress={() => setPreference(opt.key)}
                      style={[
                        styles.themeOptionBtn,
                        active && { backgroundColor: palette.surface },
                      ]}>
                      <Text
                        style={[
                          styles.themeOptionText,
                          {
                            color: active
                              ? palette.primary
                              : palette.textSecondary,
                          },
                        ]}>
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}
        </View>

        {/* Accordion 0.5: Transaction List Layout */}
        <View
          style={[
            styles.accordionCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}>
          <Pressable
            onPress={() => toggleAccordion(ACCORDION_KEY.txLayout)}
            android_ripple={{
              color: rippleColor,
              borderless: false,
              foreground: true,
            }}
            style={styles.accordionHeader}>
            <View
              style={[
                styles.headerIcon,
                { backgroundColor: palette.primarySoft },
              ]}>
              <Ionicons
                name="list-outline"
                size={18}
                color={palette.primary}
              />
            </View>
            <View style={styles.headerBody}>
              <Text style={[styles.accordionTitle, { color: palette.text }]}>
                {t('settings.txLayoutTitle')}
              </Text>
            </View>
            <Ionicons
              name={
                expanded === ACCORDION_KEY.txLayout
                  ? 'chevron-up'
                  : 'chevron-down'
              }
              size={20}
              color={palette.textMuted}
            />
          </Pressable>

          {expanded === ACCORDION_KEY.txLayout && (
            <View
              style={[
                styles.txLayoutBody,
                { borderTopColor: palette.border },
              ]}>
              <View style={styles.txLayoutSection}>
                <Text
                  style={[
                    styles.columnSelectorLabel,
                    { color: palette.textSecondary },
                  ]}>
                  {t('settings.txLayoutPresetLabel')}
                </Text>
                <View style={styles.txLayoutPresetList}>
                  {TX_LAYOUT_OPTIONS.map((layoutOpt) => {
                    const active = txRowLayout === layoutOpt;
                    const isStacked =
                      layoutOpt === TRANSACTION_ROW_LAYOUT.stacked;
                    const showPreviewNote =
                      txNoteDisplay !== TRANSACTION_NOTE_DISPLAY.hidden;
                    const previewNoteLines =
                      txNoteDisplay === TRANSACTION_NOTE_DISPLAY.singleLine
                        ? 1
                        : undefined;
                    const previewHasMultiLines = isStacked || showPreviewNote;
                    const presetTitle = isStacked
                      ? t('settings.txLayoutStacked')
                      : t('settings.txLayoutInline');

                    return (
                      <Pressable
                        key={layoutOpt}
                        onPress={() => handleChangeTxRowLayout(layoutOpt)}
                        android_ripple={{
                          color: isDark
                            ? 'rgba(255, 255, 255, 0.16)'
                            : palette.primary + '22',
                          borderless: false,
                          foreground: true,
                        }}
                        style={({ pressed }) => [
                          styles.txPresetCard,
                          {
                            backgroundColor: active
                              ? palette.primarySoft
                              : palette.background,
                            borderColor: active
                              ? palette.primary
                              : palette.border,
                            transform: [{ scale: pressed ? 0.985 : 1 }],
                          },
                        ]}>
                        <View style={styles.txPresetHeader}>
                          <Ionicons
                            name={
                              active
                                ? 'checkmark-circle'
                                : 'ellipse-outline'
                            }
                            size={17}
                            color={
                              active ? palette.primary : palette.textMuted
                            }
                          />
                          <Text
                            style={[
                              styles.txPresetTitle,
                              {
                                color: active
                                  ? palette.primary
                                  : palette.text,
                              },
                            ]}>
                            {presetTitle}
                          </Text>
                        </View>

                        <View
                          style={[
                            styles.txPreviewRow,
                            !previewHasMultiLines && styles.txPreviewRowCentered,
                            {
                              backgroundColor: palette.surface,
                              borderColor: active
                                ? palette.primary + '44'
                                : palette.border,
                            },
                          ]}>
                          <View
                            style={[
                              styles.txPreviewBadge,
                              {
                                backgroundColor: palette.expenseSoft,
                              },
                            ]}>
                            <Ionicons
                              name="restaurant-outline"
                              size={14}
                              color={palette.expense}
                            />
                          </View>

                          <View style={styles.txPreviewBody}>
                            <View style={styles.txPreviewTopRow}>
                              <View style={styles.txPreviewTitleRow}>
                                <Text
                                  style={[
                                    styles.txPreviewCategory,
                                    { color: palette.text },
                                  ]}
                                  numberOfLines={1}>
                                  {t('settings.txLayoutPreviewCategory')}
                                </Text>
                                {!isStacked && (
                                  <View
                                    style={[
                                      styles.txPreviewAccountPill,
                                      {
                                        backgroundColor:
                                          palette.surfaceSecondary,
                                      },
                                    ]}>
                                    <Text
                                      style={[
                                        styles.txPreviewAccountText,
                                        { color: palette.textSecondary },
                                      ]}
                                      numberOfLines={1}>
                                      {t('settings.txLayoutPreviewAccount')}
                                    </Text>
                                  </View>
                                )}
                              </View>

                              <Text
                                style={[
                                  styles.txPreviewAmount,
                                  { color: palette.expense },
                                ]}>
                                {formatCurrency(-165)}
                              </Text>
                            </View>

                            {isStacked && (
                              <View
                                style={[
                                  styles.txPreviewAccountPill,
                                  styles.txPreviewAccountPillStacked,
                                  {
                                    backgroundColor:
                                      palette.surfaceSecondary,
                                  },
                                ]}>
                                <Text
                                  style={[
                                    styles.txPreviewAccountText,
                                    { color: palette.textSecondary },
                                  ]}
                                  numberOfLines={1}>
                                  {t('settings.txLayoutPreviewAccount')}
                                </Text>
                              </View>
                            )}

                            {showPreviewNote && (
                              <Text
                                style={[
                                  styles.txPreviewNote,
                                  { color: palette.textSecondary },
                                ]}
                                numberOfLines={previewNoteLines}>
                                {t('settings.txLayoutPreviewNote')}
                              </Text>
                            )}
                          </View>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.txLayoutSection}>
                <Text
                  style={[
                    styles.columnSelectorLabel,
                    { color: palette.textSecondary },
                  ]}>
                  {t('settings.txNoteDisplayLabel')}
                </Text>
                <View
                  style={[
                    styles.themeSegment,
                    { backgroundColor: palette.surfaceSecondary },
                  ]}>
                  {TX_NOTE_DISPLAY_OPTIONS.map((noteOpt) => {
                    const active = txNoteDisplay === noteOpt;
                    const label = (() => {
                      if (noteOpt === TRANSACTION_NOTE_DISPLAY.singleLine) {
                        return t('settings.txNoteSingleLine');
                      }
                      if (noteOpt === TRANSACTION_NOTE_DISPLAY.hidden) {
                        return t('settings.txNoteHidden');
                      }
                      return t('settings.txNoteMultiline');
                    })();
                    return (
                      <Pressable
                        key={noteOpt}
                        onPress={() => handleChangeTxNoteDisplay(noteOpt)}
                        style={[
                          styles.themeOptionBtn,
                          active && { backgroundColor: palette.surface },
                        ]}>
                        <Text
                          style={[
                            styles.themeOptionText,
                            {
                              color: active
                                ? palette.primary
                                : palette.textSecondary,
                            },
                          ]}>
                          {label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>
          )}
        </View>

        {/* Accordion 1: Expense Categories */}
        <View
          style={[
            styles.accordionCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}>
          <Pressable
            onPress={() => toggleAccordion('expense')}
            android_ripple={{
              color: rippleColor,
              borderless: false,
              foreground: true,
            }}
            style={styles.accordionHeader}>
            <View
              style={[
                styles.headerIcon,
                { backgroundColor: palette.expenseSoft },
              ]}>
              <Ionicons
                name="pricetag-outline"
                size={18}
                color={palette.expense}
              />
            </View>
            <View style={styles.headerBody}>
              <Text style={[styles.accordionTitle, { color: palette.text }]}>
                {t('settings.expenseCategories')}
              </Text>
              <Text
                style={[styles.accordionSub, { color: palette.textSecondary }]}
                numberOfLines={1}>
                {t('settings.categoryCountSub', {
                  count: expenseCategories.filter((c) => !c.isHidden).length,
                })}
              </Text>
            </View>
            <Ionicons
              name={expanded === 'expense' ? 'chevron-up' : 'chevron-down'}
              size={20}
              color={palette.textMuted}
            />
          </Pressable>

          {expanded === 'expense' && (
            <CategoryGridSection
              type={CATEGORY_TYPE.expense}
              list={expenseCategories}
              columns={expenseColumns}
              showHidden={showHiddenExpense}
              isSorting={sortingType === CATEGORY_TYPE.expense}
              activeSortId={activeSortId}
              rippleColor={rippleColor}
              onToggleShowHidden={() => setShowHiddenExpense((v) => !v)}
              onChangeColumns={handleChangeCategoryColumns}
              onSelectSortItem={setActiveSortId}
              onMoveCategory={moveCategory}
              onEditCategory={openEditCategory}
              onFinishSorting={finishSorting}
              onAddCategory={openAddCategory}
              onStartSorting={startSorting}
            />
          )}
        </View>

        {/* Accordion 2: Income Categories */}
        <View
          style={[
            styles.accordionCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}>
          <Pressable
            onPress={() => toggleAccordion('income')}
            android_ripple={{
              color: rippleColor,
              borderless: false,
              foreground: true,
            }}
            style={styles.accordionHeader}>
            <View
              style={[
                styles.headerIcon,
                { backgroundColor: palette.incomeSoft },
              ]}>
              <Ionicons name="cash-outline" size={18} color={palette.income} />
            </View>
            <View style={styles.headerBody}>
              <Text style={[styles.accordionTitle, { color: palette.text }]}>
                {t('settings.incomeCategories')}
              </Text>
              <Text
                style={[styles.accordionSub, { color: palette.textSecondary }]}
                numberOfLines={1}>
                {t('settings.categoryCountSub', {
                  count: incomeCategories.filter((c) => !c.isHidden).length,
                })}
              </Text>
            </View>
            <Ionicons
              name={expanded === 'income' ? 'chevron-up' : 'chevron-down'}
              size={20}
              color={palette.textMuted}
            />
          </Pressable>

          {expanded === 'income' && (
            <CategoryGridSection
              type={CATEGORY_TYPE.income}
              list={incomeCategories}
              columns={incomeColumns}
              showHidden={showHiddenIncome}
              isSorting={sortingType === CATEGORY_TYPE.income}
              activeSortId={activeSortId}
              rippleColor={rippleColor}
              onToggleShowHidden={() => setShowHiddenIncome((v) => !v)}
              onChangeColumns={handleChangeCategoryColumns}
              onSelectSortItem={setActiveSortId}
              onMoveCategory={moveCategory}
              onEditCategory={openEditCategory}
              onFinishSorting={finishSorting}
              onAddCategory={openAddCategory}
              onStartSorting={startSorting}
            />
          )}
        </View>

        {/* Accordion 3: Backup & Restore */}
        <View
          style={[
            styles.accordionCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}>
          <Pressable
            onPress={() => toggleAccordion('backup')}
            android_ripple={{
              color: rippleColor,
              borderless: false,
              foreground: true,
            }}
            style={styles.accordionHeader}>
            <View
              style={[
                styles.headerIcon,
                {
                  backgroundColor: isBackupOverdue
                    ? palette.expenseSoft
                    : palette.primarySoft,
                },
              ]}>
              <Ionicons
                name="cloud-download-outline"
                size={18}
                color={isBackupOverdue ? palette.expense : palette.primary}
              />
            </View>
            <View style={styles.headerBody}>
              <Text style={[styles.accordionTitle, { color: palette.text }]}>
                {t('settings.backupTitle')}
              </Text>
              {backupSubLabel !== null && (
                <Text
                  style={[
                    styles.accordionSub,
                    {
                      color: isBackupOverdue
                        ? palette.expense
                        : palette.textSecondary,
                    },
                  ]}
                  numberOfLines={1}>
                  {backupSubLabel}
                </Text>
              )}
            </View>
            <Ionicons
              name={expanded === 'backup' ? 'chevron-up' : 'chevron-down'}
              size={20}
              color={palette.textMuted}
            />
          </Pressable>

          {expanded === 'backup' && (
            <View
              style={[
                styles.backupBody,
                {
                  borderTopColor: palette.border,
                  backgroundColor: palette.surfaceSecondary + '66',
                },
              ]}>
              <View
                style={[
                  styles.backupInnerCard,
                  {
                    backgroundColor: palette.background,
                    borderColor: palette.border,
                  },
                ]}>
                <Pressable
                  disabled={isExportingBackup}
                  onPress={handleExportJson}
                  android_ripple={{
                    color: rippleColor,
                    borderless: false,
                    foreground: true,
                  }}
                  style={[styles.menuRow, isExportingBackup && { opacity: 0.5 }]}>
                  <View
                    style={[
                      styles.menuIcon,
                      { backgroundColor: palette.incomeSoft },
                    ]}>
                    <Ionicons
                      name="share-outline"
                      size={16}
                      color={palette.income}
                    />
                  </View>
                  <View style={styles.menuBody}>
                    <Text style={[styles.menuTitle, { color: palette.text }]}>
                      {t('settings.exportJsonTitle')}
                    </Text>
                    <Text
                      style={[styles.menuSub, { color: palette.textSecondary }]}>
                      {t('settings.exportJsonSub')}
                    </Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={15}
                    color={palette.textMuted}
                  />
                </Pressable>

                <View
                  style={[styles.separator, { backgroundColor: palette.border }]}
                />

                <Pressable
                  onPress={handleImportJson}
                  android_ripple={{
                    color: rippleColor,
                    borderless: false,
                    foreground: true,
                  }}
                  style={styles.menuRow}>
                  <View
                    style={[
                      styles.menuIcon,
                      { backgroundColor: palette.transferSoft },
                    ]}>
                    <Ionicons
                      name="download-outline"
                      size={16}
                      color={palette.transfer}
                    />
                  </View>
                  <View style={styles.menuBody}>
                    <Text style={[styles.menuTitle, { color: palette.text }]}>
                      {t('settings.importJsonTitle')}
                    </Text>
                    <Text
                      style={[styles.menuSub, { color: palette.textSecondary }]}>
                      {t('settings.importJsonSub')}
                    </Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={15}
                    color={palette.textMuted}
                  />
                </Pressable>
              </View>
            </View>
          )}
        </View>

        <Text style={[styles.versionText, { color: palette.textMuted }]}>
          {t('settings.versionLabel', { version: appVersion })}
        </Text>
      </ScrollView>

      {/* Category Editor Modal */}
      <Modal
        visible={iconModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIconModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setIconModalVisible(false)}
          />
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: palette.text }]}>
                {editingCategoryId !== null
                  ? t('settings.editCategoryTitle')
                  : t('settings.addCategoryTitle')}
              </Text>
              <View style={styles.modalHeaderActions}>
                {canDeleteCategory && (
                  <Pressable onPress={handleDeleteCategory} hitSlop={8}>
                    <Ionicons
                      name="trash-outline"
                      size={20}
                      color={palette.expense}
                    />
                  </Pressable>
                )}
                <Pressable onPress={() => setIconModalVisible(false)} hitSlop={8}>
                  <Ionicons
                    name="close"
                    size={22}
                    color={palette.textSecondary}
                  />
                </Pressable>
              </View>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.modalScrollContent}>
              <TextInput
                value={editingName}
                onChangeText={setEditingName}
                placeholder={t('settings.categoryNamePlaceholder')}
                placeholderTextColor={palette.textMuted}
                style={[
                  styles.modalInput,
                  {
                    color: palette.text,
                    backgroundColor: palette.surfaceSecondary,
                    borderColor: palette.border,
                  },
                ]}
              />

              <Text style={[styles.pickerLabel, { color: palette.textSecondary }]}>
                {t('settings.iconPickerLabel')}
              </Text>

              <View style={styles.modalIconGrid}>
                {CATEGORY_ICON_OPTIONS.map((opt) => {
                  const active = selectedIcon === opt.name;
                  return (
                    <View key={opt.name} style={styles.fourColItem}>
                      <Pressable
                        onPress={() => setSelectedIcon(opt.name)}
                        style={[
                          styles.iconCell,
                          {
                            backgroundColor: active
                              ? palette.primarySoft
                              : palette.surfaceSecondary,
                            borderColor: active ? palette.primary : 'transparent',
                          },
                        ]}>
                        <Ionicons
                          name={opt.name}
                          size={22}
                          color={active ? palette.primary : palette.text}
                        />
                        <Text
                          style={[
                            styles.iconCellLabel,
                            {
                              color: active
                                ? palette.primary
                                : palette.textSecondary,
                            },
                          ]}
                          maxFontSizeMultiplier={1.1}
                          numberOfLines={1}>
                          {t(opt.labelKey)}
                        </Text>
                      </Pressable>
                    </View>
                  );
                })}
              </View>

              {editingCategoryId !== null && (
                <View
                  style={[
                    styles.hideSwitchRow,
                    {
                      backgroundColor: palette.surfaceSecondary,
                      borderColor: palette.border,
                    },
                  ]}>
                  <View style={styles.hideSwitchBody}>
                    <Text style={[styles.hideSwitchTitle, { color: palette.text }]}>
                      {t('settings.hideCategoryTitle')}
                    </Text>
                    <Text
                      style={[
                        styles.hideSwitchSub,
                        { color: palette.textSecondary },
                      ]}>
                      {t('settings.hideCategorySub')}
                    </Text>
                  </View>
                  <Switch
                    value={editingIsHidden}
                    onValueChange={setEditingIsHidden}
                    trackColor={{ false: palette.border, true: palette.primary }}
                    thumbColor="#FFFFFF"
                  />
                </View>
              )}
            </ScrollView>

            <Pressable
              onPress={handleSaveCategory}
              style={[
                styles.modalSaveBtn,
                { backgroundColor: palette.primary },
              ]}>
              <Text style={styles.modalSaveText}>{t('common.save')}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal
        visible={importLoadingText !== null}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={noop}>
        <View style={styles.loadingOverlay}>
          <View
            style={[
              styles.loadingCard,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
            ]}>
            <ActivityIndicator size="large" color={palette.primary} />
            <Text style={[styles.loadingText, { color: palette.text }]}>
              {importLoadingText}
            </Text>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default SettingsScreen;

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 36,
    gap: 12,
  },
  accordionCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  accordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 14,
    gap: 12,
  },
  headerIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBody: {
    flex: 1,
    gap: 2,
  },
  accordionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  accordionSub: {
    fontSize: 12,
  },
  accordionBody: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
    paddingBottom: 12,
    gap: 10,
  },
  themeBody: {
    borderTopWidth: StyleSheet.hairlineWidth,
    padding: 12,
  },
  themeSegment: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 3,
  },
  themeOptionBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  themeOptionText: {
    fontSize: 13,
    fontWeight: '700',
  },
  txLayoutBody: {
    borderTopWidth: StyleSheet.hairlineWidth,
    padding: 12,
    gap: 14,
  },
  txLayoutSection: {
    gap: 8,
  },
  txLayoutPresetList: {
    gap: 10,
  },
  txPresetCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    gap: 8,
    overflow: 'hidden',
  },
  txPresetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  txPresetTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  txPreviewRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 9,
    paddingHorizontal: 10,
    gap: 9,
  },
  txPreviewRowCentered: {
    alignItems: 'center',
  },
  txPreviewBadge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txPreviewBody: {
    flex: 1,
    gap: 3,
  },
  txPreviewTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  txPreviewTitleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  txPreviewCategory: {
    fontSize: 12,
    fontWeight: '600',
    flexShrink: 1,
  },
  txPreviewAccountPill: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 5,
  },
  txPreviewAccountPillStacked: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  txPreviewAccountText: {
    fontSize: 10,
    fontWeight: '500',
  },
  txPreviewNote: {
    fontSize: 11,
    lineHeight: 15,
  },
  txPreviewAmount: {
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  columnSelectorWrap: {
    paddingHorizontal: 12,
    gap: 8,
  },
  columnSelectorLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  columnOptionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  columnOptionCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 8,
    alignItems: 'center',
    gap: 7,
    overflow: 'hidden',
  },
  columnOptionTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  columnPreviewBox: {
    width: '100%',
    gap: 4,
  },
  columnPreviewRow: {
    flexDirection: 'row',
    gap: 4,
  },
  columnPreviewCell: {
    flex: 1,
    height: 11,
    borderRadius: 3,
    borderWidth: StyleSheet.hairlineWidth,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 8,
  },
  categoryGridItem: {
    padding: 4,
  },
  fourColItem: {
    width: ICON_GRID_ITEM_WIDTH,
    padding: 4,
  },
  catGridCell: {
    width: '100%',
    height: 76,
    paddingHorizontal: 4,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    overflow: 'hidden',
  },
  catIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catGridLabel: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  addCategoryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    marginHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    overflow: 'hidden',
  },
  categoryFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 12,
  },
  categoryFooterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    overflow: 'hidden',
  },
  addCategoryText: {
    fontSize: 13,
    fontWeight: '700',
  },
  sortListWrap: {
    paddingHorizontal: 12,
    gap: 6,
  },
  rowGroupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 2,
  },
  rowGroupHeaderText: {
    fontSize: 11,
    fontWeight: '700',
  },
  rowGroupLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  sortCatIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sortCatBody: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sortCatName: {
    fontSize: 14,
    fontWeight: '600',
    flexShrink: 1,
  },
  hiddenBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  hiddenBadgeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  sortControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sortBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  backupBody: {
    borderTopWidth: StyleSheet.hairlineWidth,
    padding: 10,
  },
  backupInnerCard: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 12,
    gap: 10,
  },
  menuIcon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuBody: {
    flex: 1,
    gap: 1,
  },
  menuTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  menuSub: {
    fontSize: 11,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 52,
  },
  versionText: {
    textAlign: 'center',
    fontSize: 12,
    marginTop: 8,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  modalSheet: {
    maxHeight: '85%',
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 18,
    gap: 14,
  },
  modalScrollContent: {
    gap: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  modalInput: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
  },
  pickerLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  modalIconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
  },
  iconCell: {
    width: '100%',
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    gap: 4,
  },
  iconCellLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  modalSaveBtn: {
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 2,
  },
  modalSaveText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  hiddenCategoryToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 4,
  },
  hiddenCategoryToggleText: {
    fontSize: 12,
    fontWeight: '500',
  },
  modalHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  hideSwitchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  hideSwitchBody: {
    flex: 1,
    gap: 2,
  },
  hideSwitchTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  hideSwitchSub: {
    fontSize: 11,
  },
  loadingOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  loadingCard: {
    minWidth: 200,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 28,
    paddingVertical: 24,
    alignItems: 'center',
    gap: 14,
  },
  loadingText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
