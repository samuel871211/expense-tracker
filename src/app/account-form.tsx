import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { type FC, useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSnackbar } from '@/components/snackbar-provider';
import { usePalette } from '@/constants/palette';
import { useDataSync } from '@/db/provider';
import {
  countAccountTransactions,
  createAccount,
  deleteAccount,
  getAccountById,
  updateAccount,
} from '@/db/repository';
import { ACCOUNT_TYPE, type AccountType } from '@/db/types';
import { t } from '@/i18n';

const AccountFormScreen: FC = () => {
  const db = useSQLiteContext();
  const { notifyChange } = useDataSync();
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const { showSnackbar } = useSnackbar();
  const params = useLocalSearchParams<{
    mode?: string;
    id?: string;
  }>();

  const editId = params.id ? Number(params.id) : null;
  const isEditMode = params.mode === 'edit' && editId !== null && Number.isInteger(editId);

  const [accountType, setAccountType] = useState<AccountType>(
    ACCOUNT_TYPE.general,
  );
  const [name, setName] = useState('');
  const [initialBalance, setInitialBalance] = useState('0');
  const [isHidden, setIsHidden] = useState(false);
  const [canDelete, setCanDelete] = useState(false);
  const [initialSnapshot, setInitialSnapshot] = useState<{
    type: AccountType;
    name: string;
    initialBalance: string;
    isHidden: boolean;
  } | null>(null);

  // 編輯模式掛載時從外部 SQLite 非同步載入既有帳戶資料與關聯交易筆數
  useEffect(() => {
    if (!isEditMode || editId === null) return;
    let active = true;
    Promise.all([
      getAccountById(db, editId),
      countAccountTransactions(db, editId),
    ])
      .then(([acc, txCount]) => {
        if (!active || !acc) return;
        setAccountType(acc.type);
        setName(acc.name);
        setInitialBalance(String(acc.initialBalance));
        setIsHidden(acc.isHidden);
        setCanDelete(txCount === 0);
        setInitialSnapshot({
          type: acc.type,
          name: acc.name.trim(),
          initialBalance: String(acc.initialBalance),
          isHidden: acc.isHidden,
        });
      })
      .catch((error) => {
        console.error('[AccountFormScreen] 載入帳戶資料失敗', error);
        if (active) Alert.alert(t('common.error'), t('common.loadError'));
      });
    return () => {
      active = false;
    };
  }, [db, isEditMode, editId]);

  const isDirty = (() => {
    if (!isEditMode) return true;
    if (!initialSnapshot) return false;
    const normalizedBalance = initialBalance.trim().replace(/,/g, '') || '0';
    return (
      accountType !== initialSnapshot.type ||
      name.trim() !== initialSnapshot.name ||
      normalizedBalance !== initialSnapshot.initialBalance ||
      isHidden !== initialSnapshot.isHidden
    );
  })();

  async function handleSave() {
    const trimmedName = name.trim();
    if (trimmedName.length === 0) {
      Alert.alert(t('common.error'), t('accountForm.nameRequired'));
      return;
    }

    const cleanedBalance = initialBalance.trim().replace(/,/g, '');
    if (cleanedBalance !== '' && !/^-?\d+$/.test(cleanedBalance)) {
      Alert.alert(t('common.error'), t('accountForm.balanceInvalid'));
      return;
    }
    const parsedBalance = cleanedBalance === '' ? 0 : Number(cleanedBalance);
    if (!Number.isSafeInteger(parsedBalance)) {
      Alert.alert(t('common.error'), t('accountForm.balanceInvalid'));
      return;
    }

    try {
      if (isEditMode && editId !== null) {
        await updateAccount({
          db,
          id: editId,
          name: trimmedName,
          type: accountType,
          initialBalance: parsedBalance,
          isHidden,
        });
      } else {
        await createAccount({
          db,
          name: trimmedName,
          type: accountType,
          initialBalance: parsedBalance,
        });
      }
      notifyChange();
      const label = trimmedName.replace(/\n/g, '');
      router.back();
      showSnackbar({
        message: isEditMode
          ? t('accountForm.savedUpdated', { name: label })
          : t('accountForm.savedAdded', { name: label }),
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : '';
      if (msg.includes('UNIQUE')) {
        Alert.alert(t('common.error'), t('accountForm.nameDuplicate'));
      } else {
        Alert.alert(t('common.error'), msg || t('common.error'));
      }
    }
  }

  function handleDelete() {
    if (!isEditMode || editId === null || !canDelete) return;
    const label = name.trim().replace(/\n/g, '');
    Alert.alert(
      t('accountForm.deleteDialogTitle'),
      t('accountForm.deleteDialogMessage', { name: label }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteAccount(db, editId);
              notifyChange();
              router.back();
              showSnackbar({
                message: t('accountForm.deletedSnackbar', { name: label }),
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

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: palette.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen
        options={{
          title: isEditMode
            ? t('accountForm.editTitle')
            : t('accountForm.addTitle'),
          headerRight: canDelete
            ? () => (
                <Pressable onPress={handleDelete} hitSlop={10}>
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
        {/* Account Type Segmented Control */}
        <View
          style={[
            styles.typeBar,
            { backgroundColor: palette.surfaceSecondary },
          ]}>
          {(
            [
              { key: 'general', label: t('accounts.generalGroup') },
              { key: 'stock', label: t('accounts.stockGroup') },
              { key: 'credit_card', label: t('accounts.creditCardGroup') },
            ] as const
          ).map((item) => {
            const active = accountType === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => setAccountType(item.key)}
                style={[
                  styles.typeBtn,
                  active && { backgroundColor: palette.surface },
                ]}>
                <Text
                  style={[
                    styles.typeBtnText,
                    {
                      color: active ? palette.primary : palette.textSecondary,
                    },
                  ]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Account Name (supports \n) */}
        <View
          style={[
            styles.fieldCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}>
          <View style={styles.labelRow}>
            <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>
              {t('accountForm.nameLabel')}
            </Text>
            <Text style={[styles.fieldHint, { color: palette.textMuted }]}>
              {t('accountForm.nameMultilineHint')}
            </Text>
          </View>
          <TextInput
            value={name}
            onChangeText={setName}
            multiline
            textAlignVertical="top"
            style={[styles.nameInput, { color: palette.text }]}
          />
        </View>

        {/* Initial Balance */}
        <View
          style={[
            styles.fieldCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}>
          <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>
            {t('accountForm.initialBalanceLabel')}
          </Text>
          <View style={styles.amountRow}>
            <Text style={[styles.currencySign, { color: palette.textSecondary }]}>
              $
            </Text>
            <TextInput
              value={initialBalance}
              onChangeText={setInitialBalance}
              keyboardType="numbers-and-punctuation"
              placeholder="0"
              placeholderTextColor={palette.textMuted}
              style={[styles.amountInput, { color: palette.text }]}
            />
          </View>
        </View>

        {/* Hide Account Toggle (Edit Mode) */}
        {isEditMode && (
          <View
            style={[
              styles.switchCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}>
            <View style={styles.switchBody}>
              <Text style={[styles.switchTitle, { color: palette.text }]}>
                {t('accountForm.hideTitle')}
              </Text>
              <Text
                style={[styles.switchSub, { color: palette.textSecondary }]}>
                {t('accountForm.hideSub')}
              </Text>
            </View>
            <Switch
              value={isHidden}
              onValueChange={setIsHidden}
              trackColor={{ false: palette.border, true: palette.primary }}
              thumbColor="#FFFFFF"
            />
          </View>
        )}
      </ScrollView>

      {/* Bottom Save Bar */}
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
    </KeyboardAvoidingView>
  );
};

export default AccountFormScreen;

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
  fieldCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    gap: 8,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  fieldHint: {
    fontSize: 11,
  },
  nameInput: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
    minHeight: 44,
    paddingVertical: 2,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  currencySign: {
    fontSize: 22,
    fontWeight: '700',
  },
  amountInput: {
    flex: 1,
    fontSize: 26,
    fontWeight: '800',
    paddingVertical: 0,
    fontVariant: ['tabular-nums'],
  },
  switchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    gap: 12,
  },
  switchBody: {
    flex: 1,
    gap: 3,
  },
  switchTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  switchSub: {
    fontSize: 12,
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
