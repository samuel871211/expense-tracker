import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { type ComponentRef, type FC, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Keyboard,
  type KeyboardEvent,
  type LayoutChangeEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  DatePickerModal,
  formatDateWithWeekday,
} from '@/components/date-picker-modal';
import {
  AccountPickerDrawer,
  CategoryPickerDrawer,
} from '@/components/picker-drawer';
import { useSnackbar } from '@/components/snackbar-provider';
import { usePalette } from '@/constants/palette';
import { useDataSync } from '@/db/provider';
import {
  createTransaction,
  deleteTransaction,
  getAccountsWithBalances,
  getCategories,
  getSetting,
  getTransactionById,
  updateTransaction,
} from '@/db/repository';
import { SETTING_KEY } from '@/db/schema';
import {
  type Account,
  CATEGORY_TYPE,
  type Category,
  type CategoryGridColumns,
  DEFAULT_CATEGORY_GRID_COLUMNS,
  parseCategoryGridColumns,
  TRANSACTION_TYPE,
  type TransactionType,
} from '@/db/types';
import { t } from '@/i18n';
import {
  formatAmountInput,
  padTwo,
  parseIsoDate,
  toIsoDate,
} from '@/utils/format';

const ACCOUNT_DRAWER_TARGET = {
  account: 'account',
  toAccount: 'toAccount',
} as const;

type AccountDrawerTarget =
  (typeof ACCOUNT_DRAWER_TARGET)[keyof typeof ACCOUNT_DRAWER_TARGET];

const TEXT_INPUT_FIELD = {
  amount: 'amount',
  note: 'note',
} as const;

type TextInputField =
  (typeof TEXT_INPUT_FIELD)[keyof typeof TEXT_INPUT_FIELD];

const TransactionFormScreen: FC = () => {
  const db = useSQLiteContext();
  const { notifyChange } = useDataSync();
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const { showSnackbar } = useSnackbar();
  const params = useLocalSearchParams<{ mode?: string; id?: string }>();
  const editId = params.id ? Number(params.id) : null;
  const isEditMode =
    params.mode === 'edit' && editId !== null && Number.isInteger(editId);

  const [allAccounts, setAllAccounts] = useState<Account[]>([]);
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [expenseCategoryColumns, setExpenseCategoryColumns] =
    useState<CategoryGridColumns>(DEFAULT_CATEGORY_GRID_COLUMNS);
  const [incomeCategoryColumns, setIncomeCategoryColumns] =
    useState<CategoryGridColumns>(DEFAULT_CATEGORY_GRID_COLUMNS);

  const [type, setType] = useState<TransactionType>(TRANSACTION_TYPE.expense);
  const [date, setDate] = useState(() => new Date());
  const [dateModalVisible, setDateModalVisible] = useState(false);
  const [accountDrawerTarget, setAccountDrawerTarget] =
    useState<AccountDrawerTarget | null>(null);
  const [categoryDrawerVisible, setCategoryDrawerVisible] = useState(false);

  const [amount, setAmount] = useState('');
  const [accountId, setAccountId] = useState<number | null>(null);
  const [toAccountId, setToAccountId] = useState<number | null>(null);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const [focusedInput, setFocusedInput] = useState<TextInputField | null>(null);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const [keyboardOverlap, setKeyboardOverlap] = useState(0);
  const baseContainerHeightRef = useRef(0);
  const currentContainerHeightRef = useRef(0);
  const isKeyboardVisibleRef = useRef(false);
  const scrollViewRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const amountInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const noteInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [initialSnapshot, setInitialSnapshot] = useState<{
    type: TransactionType;
    isoDate: string;
    amount: string;
    accountId: number;
    toAccountId: number | null;
    categoryId: number | null;
    note: string;
  } | null>(null);

  // 表單掛載時從外部 SQLite 非同步載入帳戶清單、類別清單與編輯中的交易資料
  useEffect(() => {
    let active = true;
    Promise.all([
      getAccountsWithBalances(db),
      getCategories(db),
      isEditMode && editId !== null
        ? getTransactionById(db, editId)
        : Promise.resolve(null),
      getSetting(db, SETTING_KEY.expenseCategoryColumns),
      getSetting(db, SETTING_KEY.incomeCategoryColumns),
    ])
      .then(([accounts, categories, existing, rawExpenseCols, rawIncomeCols]) => {
        if (!active) return;
        setAllAccounts(accounts);
        setAllCategories(categories);
        setExpenseCategoryColumns(parseCategoryGridColumns(rawExpenseCols));
        setIncomeCategoryColumns(parseCategoryGridColumns(rawIncomeCols));

        const activeAccounts = accounts.filter((a) => !a.isHidden);

        if (isEditMode && !existing) {
          router.back();
          return;
        }

        if (existing) {
          setType(existing.type);
          setDate(parseIsoDate(existing.date));
          setAmount(formatAmountInput(String(existing.amount)));
          setAccountId(existing.accountId);
          setToAccountId(
            existing.toAccountId ??
              activeAccounts.find((a) => a.id !== existing.accountId)?.id ??
              activeAccounts[0]?.id ??
              null,
          );
          setCategoryId(existing.categoryId);
          setNote(existing.note);
          setInitialSnapshot({
            type: existing.type,
            isoDate: existing.date,
            amount: String(existing.amount),
            accountId: existing.accountId,
            toAccountId: existing.toAccountId,
            categoryId: existing.categoryId,
            note: existing.note.trim(),
          });
        }
      })
      .catch((error) => {
        console.error('[TransactionFormScreen] 載入表單資料失敗', error);
        if (active) Alert.alert(t('common.error'), t('common.loadError'));
      });

    return () => {
      active = false;
    };
  }, [db, isEditMode, editId]);

  const activeAccounts = allAccounts.filter((a) => !a.isHidden);
  const activeCategories = allCategories.filter(
    (c) =>
      !c.isHidden &&
      c.type ===
        (type === TRANSACTION_TYPE.income
          ? CATEGORY_TYPE.income
          : CATEGORY_TYPE.expense),
  );

  const selectedAccountObj =
    allAccounts.find((a) => a.id === accountId) ?? null;
  const selectedToAccountObj =
    allAccounts.find((a) => a.id === toAccountId) ?? null;
  const selectedCategoryObj =
    allCategories.find((c) => c.id === categoryId) ?? null;

  const accentColor = (() => {
    if (type === TRANSACTION_TYPE.expense) return palette.expense;
    if (type === TRANSACTION_TYPE.income) return palette.income;
    return palette.transfer;
  })();

  const isDirty = (() => {
    if (!isEditMode) return true;
    if (!initialSnapshot) return false;
    const normalizedAmount = amount.trim().replace(/,/g, '');
    const normalizedNote = note.trim();
    if (type !== initialSnapshot.type) return true;
    if (toIsoDate(date) !== initialSnapshot.isoDate) return true;
    if (normalizedAmount !== initialSnapshot.amount) return true;
    if (accountId !== initialSnapshot.accountId) return true;
    if (type === TRANSACTION_TYPE.transfer) {
      if (toAccountId !== initialSnapshot.toAccountId) return true;
    } else if (categoryId !== initialSnapshot.categoryId) {
      return true;
    }
    return normalizedNote !== initialSnapshot.note;
  })();

  const isAmountFocused = focusedInput === TEXT_INPUT_FIELD.amount;
  const isNoteFocused = focusedInput === TEXT_INPUT_FIELD.note;
  const isNoteFloating = isNoteFocused && isKeyboardVisible;

  // 監聽系統鍵盤顯示與收合事件，計算鍵盤覆蓋高度
  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    function handleKeyboardShow(event: KeyboardEvent) {
      isKeyboardVisibleRef.current = true;
      setIsKeyboardVisible(true);

      const imeHeight =
        Platform.OS === 'android'
          ? event.endCoordinates.height + insets.bottom
          : event.endCoordinates.height;

      const systemShrink =
        baseContainerHeightRef.current > 0 &&
        currentContainerHeightRef.current > 0
          ? Math.max(
              0,
              baseContainerHeightRef.current -
                currentContainerHeightRef.current,
            )
          : 0;

      setKeyboardOverlap(Math.max(0, imeHeight - systemShrink));
    }

    function handleKeyboardHide() {
      isKeyboardVisibleRef.current = false;
      setIsKeyboardVisible(false);
      setKeyboardOverlap(0);
      noteInputRef.current?.blur();
    }

    const showSub = Keyboard.addListener(showEvent, handleKeyboardShow);
    const hideSub = Keyboard.addListener(hideEvent, handleKeyboardHide);

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [insets.bottom]);

  function handleContainerLayout(event: LayoutChangeEvent) {
    const nextHeight = event.nativeEvent.layout.height;
    currentContainerHeightRef.current = nextHeight;
    if (!isKeyboardVisibleRef.current && nextHeight > 0) {
      baseContainerHeightRef.current = nextHeight;
    }
  }

  // 備註浮貼於鍵盤上方時，自動捲動至表單底部確保備註欄位貼齊鍵盤上緣
  // Android 原生 EditText focus 與鍵盤展開動畫完成後會觸發自動捲動至第一行游標，
  // 因此在動畫結束後再次呼叫 scrollToEnd 確保完整露出備註卡片底緣
  useEffect(() => {
    if (!isNoteFloating) return;
    const frameId = requestAnimationFrame(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    });
    const timerId = setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 250);
    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(timerId);
    };
  }, [isNoteFloating, keyboardOverlap]);

  function dismissInputs() {
    setFocusedInput(null);
    amountInputRef.current?.blur();
    noteInputRef.current?.blur();
    Keyboard.dismiss();
  }

  function handleOpenDateModal() {
    dismissInputs();
    setDateModalVisible(true);
  }

  function handleOpenAccountDrawer(target: AccountDrawerTarget) {
    dismissInputs();
    setAccountDrawerTarget(target);
  }

  function handleOpenCategoryDrawer() {
    dismissInputs();
    setCategoryDrawerVisible(true);
  }

  function handleFocusAmountInput() {
    amountInputRef.current?.focus();
  }

  function handleFocusNoteInput() {
    noteInputRef.current?.focus();
  }

  function handleAmountChange(text: string) {
    setAmount(formatAmountInput(text));
  }

  function handleTypeChange(nextType: TransactionType) {
    dismissInputs();
    setType(nextType);
    if (nextType === TRANSACTION_TYPE.transfer) return;
    const nextCats = allCategories.filter(
      (c) => !c.isHidden && c.type === nextType,
    );
    const matchesNextType = nextCats.some((c) => c.id === categoryId);
    if (!matchesNextType) {
      setCategoryId(null);
    }
  }

  function handleDelete() {
    if (!isEditMode || editId === null) return;
    Alert.alert(
      t('txForm.deleteDialogTitle'),
      t('txForm.deleteDialogMessage'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteTransaction(db, editId);
              notifyChange();
              router.back();
              showSnackbar({ message: t('txForm.deletedSnackbar') });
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

  async function handleSave() {
    const parsedAmount = Number(amount.trim().replace(/,/g, ''));
    if (!Number.isSafeInteger(parsedAmount) || parsedAmount <= 0) {
      Alert.alert(t('common.error'), t('txForm.amountInvalid'));
      return;
    }
    if (accountId === null) {
      Alert.alert(t('common.error'), t('txForm.accountRequired'));
      return;
    }

    let finalToAccountId: number | null = null;
    let finalCategoryId: number | null = null;

    if (type === TRANSACTION_TYPE.transfer) {
      if (toAccountId === null) {
        Alert.alert(t('common.error'), t('txForm.toAccountRequired'));
        return;
      }
      if (toAccountId === accountId) {
        Alert.alert(t('common.error'), t('txForm.sameAccountError'));
        return;
      }
      finalToAccountId = toAccountId;
    } else {
      if (categoryId === null) {
        Alert.alert(t('common.error'), t('txForm.categoryRequired'));
        return;
      }
      finalCategoryId = categoryId;
    }

    const isoDate = toIsoDate(date);
    const savedYear = date.getFullYear();
    const savedMonth = date.getMonth() + 1;
    const savedDay = date.getDate();
    const dateShort = `${savedYear}/${padTwo(savedMonth)}/${padTwo(savedDay)}`;

    try {
      let savedId: number;
      if (isEditMode && editId !== null) {
        await updateTransaction({
          db,
          id: editId,
          date: isoDate,
          type,
          accountId,
          toAccountId: finalToAccountId,
          categoryId: finalCategoryId,
          amount: parsedAmount,
          note: note.trim(),
        });
        savedId = editId;
      } else {
        savedId = await createTransaction({
          db,
          date: isoDate,
          type,
          accountId,
          toAccountId: finalToAccountId,
          categoryId: finalCategoryId,
          amount: parsedAmount,
          note: note.trim(),
        });
      }

      notifyChange();
      router.back();
      showSnackbar({
        message: t('txForm.savedSnackbar', { date: dateShort }),
        actionLabel: t('common.view'),
        onAction: () => {
          router.navigate({
            pathname: '/',
            params: {
              jumpYear: String(savedYear),
              jumpMonth: String(savedMonth),
              highlightId: String(savedId),
              jumpTs: String(Date.now()),
            },
          });
        },
      });
    } catch (error) {
      Alert.alert(
        t('common.error'),
        error instanceof Error ? error.message : t('common.error'),
      );
    }
  }

  return (
    <View
      onLayout={handleContainerLayout}
      style={[
        styles.container,
        {
          backgroundColor: palette.background,
          paddingBottom: isNoteFloating ? keyboardOverlap : 0,
        },
      ]}>
      <Stack.Screen
        options={{
          title: isEditMode ? t('txForm.editTitle') : t('txForm.addTitle'),
          headerRight: isEditMode
            ? () => (
                <Pressable
                  onPress={handleDelete}
                  hitSlop={10}
                  style={({ pressed }) => ({
                    padding: 6,
                    opacity: pressed ? 0.55 : 1,
                  })}>
                  <Ionicons
                    name="trash-outline"
                    size={21}
                    color={palette.expense}
                  />
                </Pressable>
              )
            : undefined,
        }}
      />
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={[
          styles.scrollContent,
          isNoteFloating && styles.scrollContentFloatingNote,
        ]}
        onLayout={() => {
          if (isNoteFloating) {
            scrollViewRef.current?.scrollToEnd({ animated: false });
          }
        }}
        onContentSizeChange={() => {
          if (isNoteFloating) {
            scrollViewRef.current?.scrollToEnd({ animated: false });
          }
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        {/* Type Segmented Control */}
        <View style={[styles.typeBar, { backgroundColor: palette.surfaceSecondary }]}>
          {(
            [
              { key: 'expense', label: t('common.expense') },
              { key: 'income', label: t('common.income') },
              { key: 'transfer', label: t('common.transfer') },
            ] as const
          ).map((item) => {
            const active = type === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => handleTypeChange(item.key)}
                style={[
                  styles.typeBtn,
                  active && { backgroundColor: palette.surface },
                ]}>
                <Text
                  style={[
                    styles.typeBtnText,
                    { color: active ? accentColor : palette.textSecondary },
                  ]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Amount Card */}
        <Pressable
          onPress={handleFocusAmountInput}
          style={[
            styles.amountCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}>
          <Text style={[styles.amountLabel, { color: palette.textSecondary }]}>
            {t('txForm.amountLabel')}
          </Text>
          <View style={styles.amountInputRow}>
            <Text style={[styles.currencySign, { color: accentColor }]}>$</Text>
            <TextInput
              ref={amountInputRef}
              value={amount}
              onChangeText={handleAmountChange}
              onFocus={() => setFocusedInput(TEXT_INPUT_FIELD.amount)}
              onBlur={() =>
                setFocusedInput((prev) =>
                  prev === TEXT_INPUT_FIELD.amount ? null : prev,
                )
              }
              keyboardType="number-pad"
              placeholder="0"
              placeholderTextColor={palette.textMuted}
              style={[styles.amountInput, { color: accentColor }]}
            />
          </View>
          {isAmountFocused && (
            <View
              pointerEvents="none"
              style={[styles.cardFocusBorder, { borderColor: palette.primary }]}
            />
          )}
        </Pressable>

        {/* Selector Group Card: Date + Account + (ToAccount or Category) */}
        <View
          style={[
            styles.groupCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}>
          {/* Date */}
          <Pressable
            onPress={handleOpenDateModal}
            style={({ pressed }) => [
              styles.selectorRow,
              { opacity: pressed ? 0.72 : 1 },
            ]}>
            <Text style={[styles.rowLabel, { color: palette.textSecondary }]}>
              {t('txForm.dateLabel')}
            </Text>
            <View style={styles.rowValueWrap}>
              <Ionicons name="calendar-outline" size={18} color={palette.primary} />
              <Text style={[styles.rowValue, { color: palette.text }]}>
                {formatDateWithWeekday(date)}
              </Text>
              <Ionicons name="chevron-forward" size={16} color={palette.textMuted} />
            </View>
          </Pressable>

          <View style={[styles.rowDivider, { backgroundColor: palette.border }]} />

          {/* Account / From Account */}
          <Pressable
            onPress={() => handleOpenAccountDrawer(ACCOUNT_DRAWER_TARGET.account)}
            style={({ pressed }) => [
              styles.selectorRow,
              { opacity: pressed ? 0.72 : 1 },
            ]}>
            <Text style={[styles.rowLabel, { color: palette.textSecondary }]}>
              {type === 'transfer'
                ? t('txForm.fromAccountLabel')
                : t('txForm.accountLabel')}
            </Text>
            <View style={styles.rowValueWrap}>
              <Text
                style={[
                  styles.rowValue,
                  {
                    color: selectedAccountObj
                      ? palette.text
                      : palette.textMuted,
                  },
                ]}>
                {selectedAccountObj
                  ? selectedAccountObj.name.replace(/\n/g, '')
                  : t('txForm.selectPlaceholder')}
              </Text>
              <Ionicons name="chevron-forward" size={16} color={palette.textMuted} />
            </View>
          </Pressable>

          <View style={[styles.rowDivider, { backgroundColor: palette.border }]} />

          {/* To Account (Transfer) OR Category (Expense/Income) */}
          {type === 'transfer' ? (
            <Pressable
              onPress={() =>
                handleOpenAccountDrawer(ACCOUNT_DRAWER_TARGET.toAccount)
              }
              style={({ pressed }) => [
                styles.selectorRow,
                { opacity: pressed ? 0.72 : 1 },
              ]}>
              <Text style={[styles.rowLabel, { color: palette.textSecondary }]}>
                {t('txForm.toAccountLabel')}
              </Text>
              <View style={styles.rowValueWrap}>
                <Text
                  style={[
                    styles.rowValue,
                    {
                      color: selectedToAccountObj
                        ? palette.text
                        : palette.textMuted,
                    },
                  ]}>
                  {selectedToAccountObj
                    ? selectedToAccountObj.name.replace(/\n/g, '')
                    : t('txForm.selectPlaceholder')}
                </Text>
                <Ionicons name="chevron-forward" size={16} color={palette.textMuted} />
              </View>
            </Pressable>
          ) : (
            <Pressable
              onPress={handleOpenCategoryDrawer}
              style={({ pressed }) => [
                styles.selectorRow,
                { opacity: pressed ? 0.72 : 1 },
              ]}>
              <Text style={[styles.rowLabel, { color: palette.textSecondary }]}>
                {type === 'expense'
                  ? t('txForm.expenseCategoryLabel')
                  : t('txForm.incomeCategoryLabel')}
              </Text>
              <View style={styles.rowValueWrap}>
                {selectedCategoryObj && (
                  <View
                    style={[
                      styles.catMiniIcon,
                      { backgroundColor: selectedCategoryObj.color + '20' },
                    ]}>
                    <Ionicons
                      name={selectedCategoryObj.icon}
                      size={16}
                      color={selectedCategoryObj.color}
                    />
                  </View>
                )}
                <Text
                  style={[
                    styles.rowValue,
                    {
                      color: selectedCategoryObj
                        ? palette.text
                        : palette.textMuted,
                    },
                  ]}>
                  {selectedCategoryObj
                    ? selectedCategoryObj.name
                    : t('txForm.selectPlaceholder')}
                </Text>
                <Ionicons name="chevron-forward" size={16} color={palette.textMuted} />
              </View>
            </Pressable>
          )}
        </View>

        {/* Note */}
        <Pressable
          onPress={handleFocusNoteInput}
          style={[
            styles.fieldCard,
            isNoteFloating && styles.noteCardFloating,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}>
          <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>
            {t('txForm.noteLabel')}
          </Text>
          <TextInput
            ref={noteInputRef}
            value={note}
            onChangeText={setNote}
            onFocus={() => setFocusedInput(TEXT_INPUT_FIELD.note)}
            onBlur={() =>
              setFocusedInput((prev) =>
                prev === TEXT_INPUT_FIELD.note ? null : prev,
              )
            }
            multiline
            textAlignVertical="top"
            style={[styles.noteInput, { color: palette.text }]}
          />
          {isNoteFocused && (
            <View
              pointerEvents="none"
              style={[styles.cardFocusBorder, { borderColor: palette.primary }]}
            />
          )}
        </Pressable>
      </ScrollView>

      {/* Bottom Save Bar */}
      {!isNoteFloating && (
        <View
          style={[
            styles.footer,
            {
              backgroundColor: palette.surface,
              borderTopColor: palette.border,
              paddingBottom: insets.bottom + 12,
            },
          ]}>
          <Pressable
            disabled={!isDirty}
            onPress={handleSave}
            style={({ pressed }) => [
              styles.saveBtn,
              {
                backgroundColor: palette.primary,
                opacity: !isDirty ? 0.4 : pressed ? 0.85 : 1,
              },
            ]}>
            <Text style={styles.saveBtnText}>{t('common.save')}</Text>
          </Pressable>
        </View>
      )}

      <DatePickerModal
        visible={dateModalVisible}
        value={date}
        onSelect={setDate}
        onClose={() => setDateModalVisible(false)}
      />

      <AccountPickerDrawer
        visible={accountDrawerTarget !== null}
        title={
          accountDrawerTarget === 'toAccount'
            ? t('txForm.pickToAccountTitle')
            : type === 'transfer'
              ? t('txForm.pickFromAccountTitle')
              : t('txForm.pickAccountTitle')
        }
        accounts={(() => {
          if (type !== TRANSACTION_TYPE.transfer) return activeAccounts;
          if (accountDrawerTarget === ACCOUNT_DRAWER_TARGET.toAccount) {
            return activeAccounts.filter((a) => a.id !== accountId);
          }
          if (accountDrawerTarget === ACCOUNT_DRAWER_TARGET.account) {
            return activeAccounts.filter((a) => a.id !== toAccountId);
          }
          return activeAccounts;
        })()}
        selectedId={
          accountDrawerTarget === 'toAccount' ? toAccountId : accountId
        }
        onSelect={(id) => {
          if (accountDrawerTarget === 'toAccount') {
            setToAccountId(id);
          } else {
            setAccountId(id);
          }
        }}
        onClose={() => setAccountDrawerTarget(null)}
      />

      <CategoryPickerDrawer
        visible={categoryDrawerVisible}
        title={
          type === 'expense'
            ? t('txForm.pickExpenseCategoryTitle')
            : t('txForm.pickIncomeCategoryTitle')
        }
        categories={activeCategories}
        columns={
          type === TRANSACTION_TYPE.income
            ? incomeCategoryColumns
            : expenseCategoryColumns
        }
        selectedId={categoryId}
        onSelect={setCategoryId}
        onClose={() => setCategoryDrawerVisible(false)}
      />
    </View>
  );
};

export default TransactionFormScreen;

const SECTION_GAP = 14;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 24,
    gap: SECTION_GAP,
  },
  scrollContentFloatingNote: {
    flexGrow: 1,
    paddingBottom: 0,
  },
  typeBar: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 4,
  },
  typeBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: 'center',
  },
  typeBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  amountCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    gap: 6,
  },
  cardFocusBorder: {
    ...StyleSheet.absoluteFill,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  amountLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  amountInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  currencySign: {
    fontSize: 28,
    fontWeight: '800',
  },
  amountInput: {
    flex: 1,
    fontSize: 34,
    fontWeight: '800',
    paddingVertical: 0,
    fontVariant: ['tabular-nums'],
  },
  groupCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  selectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  rowLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  rowValueWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rowValue: {
    fontSize: 15,
    fontWeight: '600',
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 14,
  },
  catMiniIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    gap: 8,
  },
  noteCardFloating: {
    marginTop: 'auto',
    marginBottom: SECTION_GAP,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  noteInput: {
    fontSize: 15,
    lineHeight: 22,
    minHeight: 72,
    maxHeight: 160,
    paddingVertical: 4,
  },
  footer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  saveBtn: {
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
