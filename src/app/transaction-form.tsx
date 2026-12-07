import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { type FC, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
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
import {
  MOCK_ACCOUNTS,
  MOCK_EXPENSE_CATEGORIES,
  MOCK_INCOME_CATEGORIES,
  TRANSACTION_TYPE,
  TransactionType,
} from '@/data/mock';
import { t } from '@/i18n';

const ACCOUNT_DRAWER_TARGET = {
  account: 'account',
  toAccount: 'toAccount',
} as const;

type AccountDrawerTarget =
  (typeof ACCOUNT_DRAWER_TARGET)[keyof typeof ACCOUNT_DRAWER_TARGET];

const ACTIVE_ACCOUNTS = MOCK_ACCOUNTS.filter((a) => !a.isHidden);

const TransactionFormScreen: FC = () => {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const { showSnackbar } = useSnackbar();
  const params = useLocalSearchParams<{ mode?: string; id?: string }>();
  const isEditMode = params.mode === 'edit';

  const [type, setType] = useState<TransactionType>(TRANSACTION_TYPE.expense);
  const [date, setDate] = useState(() => new Date());
  const [dateModalVisible, setDateModalVisible] = useState(false);
  const [accountDrawerTarget, setAccountDrawerTarget] =
    useState<AccountDrawerTarget | null>(null);
  const [categoryDrawerVisible, setCategoryDrawerVisible] = useState(false);

  const [amount, setAmount] = useState('518');
  const [account, setAccount] = useState('郵局');
  const [toAccount, setToAccount] = useState('現金');
  const [category, setCategory] = useState('生活用品');
  const [note, setNote] = useState('');

  const categories =
    type === TRANSACTION_TYPE.income
      ? MOCK_INCOME_CATEGORIES
      : MOCK_EXPENSE_CATEGORIES;

  const selectedAccountObj =
    ACTIVE_ACCOUNTS.find((a) => a.name === account) ?? ACTIVE_ACCOUNTS[0];
  const selectedToAccountObj =
    ACTIVE_ACCOUNTS.find((a) => a.name === toAccount) ?? ACTIVE_ACCOUNTS[0];
  const selectedCategoryObj =
    categories.find((c) => c.name === category) ?? categories[0];

  const accentColor = (() => {
    if (type === TRANSACTION_TYPE.expense) return palette.expense;
    if (type === TRANSACTION_TYPE.income) return palette.income;
    return palette.transfer;
  })();

  function handleDelete() {
    Alert.alert(
      t('txForm.deleteDialogTitle'),
      t('txForm.deleteDialogMessage'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: () => {
            router.back();
            showSnackbar({ message: t('txForm.deletedSnackbar') });
          },
        },
      ],
    );
  }

  function handleSave() {
    const savedYear = date.getFullYear();
    const savedMonth = date.getMonth() + 1;
    const savedDay = date.getDate();
    const dateShort = `${savedYear}/${String(savedMonth).padStart(2, '0')}/${String(savedDay).padStart(2, '0')}`;

    // Prototype demo target IDs so user can see scroll-to-item + active highlight
    const demoTargetId = (() => {
      if (params.id) return params.id;
      if (savedYear === 2026 && savedMonth === 11) return 'n4';
      if (savedYear === 2026 && savedMonth === 10) return 'o2';
      return 't9';
    })();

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
            highlightId: demoTargetId,
            jumpTs: String(Date.now()),
          },
        });
      },
    });
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: palette.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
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
        contentContainerStyle={styles.scrollContent}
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
                onPress={() => {
                  setType(item.key);
                  if (item.key === 'income') setCategory(MOCK_INCOME_CATEGORIES[0].name);
                  if (item.key === 'expense') setCategory(MOCK_EXPENSE_CATEGORIES[0].name);
                }}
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
        <View style={[styles.amountCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.amountLabel, { color: palette.textSecondary }]}>
            {t('txForm.amountLabel')}
          </Text>
          <View style={styles.amountInputRow}>
            <Text style={[styles.currencySign, { color: accentColor }]}>$</Text>
            <TextInput
              value={amount}
              onChangeText={setAmount}
              keyboardType="number-pad"
              placeholder="0"
              placeholderTextColor={palette.textMuted}
              style={[styles.amountInput, { color: accentColor }]}
            />
          </View>
        </View>

        {/* Selector Group Card: Date + Account + (ToAccount or Category) */}
        <View
          style={[
            styles.groupCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}>
          {/* Date */}
          <Pressable
            onPress={() => setDateModalVisible(true)}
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
            onPress={() => setAccountDrawerTarget('account')}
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
              <Text style={[styles.rowValue, { color: palette.text }]}>
                {selectedAccountObj.name}
              </Text>
              <Ionicons name="chevron-forward" size={16} color={palette.textMuted} />
            </View>
          </Pressable>

          <View style={[styles.rowDivider, { backgroundColor: palette.border }]} />

          {/* To Account (Transfer) OR Category (Expense/Income) */}
          {type === 'transfer' ? (
            <Pressable
              onPress={() => setAccountDrawerTarget('toAccount')}
              style={({ pressed }) => [
                styles.selectorRow,
                { opacity: pressed ? 0.72 : 1 },
              ]}>
              <Text style={[styles.rowLabel, { color: palette.textSecondary }]}>
                {t('txForm.toAccountLabel')}
              </Text>
              <View style={styles.rowValueWrap}>
                <Text style={[styles.rowValue, { color: palette.text }]}>
                  {selectedToAccountObj.name}
                </Text>
                <Ionicons name="chevron-forward" size={16} color={palette.textMuted} />
              </View>
            </Pressable>
          ) : (
            <Pressable
              onPress={() => setCategoryDrawerVisible(true)}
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
                <Text style={[styles.rowValue, { color: palette.text }]}>
                  {selectedCategoryObj.name}
                </Text>
                <Ionicons name="chevron-forward" size={16} color={palette.textMuted} />
              </View>
            </Pressable>
          )}
        </View>

        {/* Note */}
        <View style={[styles.fieldCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>
            {t('txForm.noteLabel')}
          </Text>
          <TextInput
            value={note}
            onChangeText={setNote}
            multiline
            textAlignVertical="top"
            style={[styles.noteInput, { color: palette.text }]}
          />
        </View>
      </ScrollView>

      {/* Bottom Save Bar */}
      <View
        style={[
          styles.footer,
          {
            backgroundColor: palette.surface,
            borderTopColor: palette.border,
            paddingBottom: Math.max(insets.bottom, 12),
          },
        ]}>
        <Pressable
          onPress={handleSave}
          style={({ pressed }) => [
            styles.saveBtn,
            { backgroundColor: palette.primary, opacity: pressed ? 0.85 : 1 },
          ]}>
          <Text style={styles.saveBtnText}>{t('common.save')}</Text>
        </Pressable>
      </View>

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
        accounts={ACTIVE_ACCOUNTS}
        selectedName={
          accountDrawerTarget === 'toAccount' ? toAccount : account
        }
        onSelect={(name) => {
          if (accountDrawerTarget === 'toAccount') {
            setToAccount(name);
          } else {
            setAccount(name);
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
        categories={categories}
        selectedName={category}
        onSelect={setCategory}
        onClose={() => setCategoryDrawerVisible(false)}
      />
    </KeyboardAvoidingView>
  );
};

export default TransactionFormScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 24,
    gap: 14,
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
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  noteInput: {
    fontSize: 15,
    lineHeight: 22,
    minHeight: 72,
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
