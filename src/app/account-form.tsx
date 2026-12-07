import { router, Stack, useLocalSearchParams } from 'expo-router';
import { type FC, useState } from 'react';
import {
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
import { ACCOUNT_TYPE, AccountType } from '@/data/mock';
import { t } from '@/i18n';

const AccountFormScreen: FC = () => {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const { showSnackbar } = useSnackbar();
  const params = useLocalSearchParams<{
    mode?: string;
    name?: string;
    type?: string;
    initialBalance?: string;
  }>();

  const isEditMode = params.mode === 'edit';
  const [accountType, setAccountType] = useState<AccountType>(
    params.type === ACCOUNT_TYPE.credit_card ||
      params.type === ACCOUNT_TYPE.stock
      ? params.type
      : ACCOUNT_TYPE.general,
  );
  const [name, setName] = useState(params.name ?? '');
  const [initialBalance, setInitialBalance] = useState(
    params.initialBalance ?? '0',
  );
  const [isHidden, setIsHidden] = useState(false);

  function handleSave() {
    const label = name.trim().replace(/\n/g, '') || t('accountForm.defaultName');
    router.back();
    showSnackbar({
      message: isEditMode
        ? t('accountForm.savedUpdated', { name: label })
        : t('accountForm.savedAdded', { name: label }),
    });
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
              keyboardType="numeric"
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
