import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { type FC, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useIsDark, usePalette } from '@/constants/palette';
import {
  ACCOUNT_TYPE,
  AccountType,
  formatCurrency,
  MOCK_ACCOUNTS,
  MockAccount,
} from '@/data/mock';
import { t } from '@/i18n';

const SORT_DIRECTION = {
  up: -1,
  down: 1,
} as const;

type SortDirection = (typeof SORT_DIRECTION)[keyof typeof SORT_DIRECTION];

const AccountsScreen: FC = () => {
  const palette = usePalette();
  const isDark = useIsDark();
  const [accounts, setAccounts] = useState<MockAccount[]>(() => [
    ...MOCK_ACCOUNTS,
  ]);
  const [showHidden, setShowHidden] = useState(false);
  const [isSorting, setIsSorting] = useState(false);
  const [activeSortId, setActiveSortId] = useState<string | null>(null);

  const hiddenCount = accounts.filter((a) => a.isHidden).length;
  const visibleAccounts = accounts.filter((a) => showHidden || !a.isHidden);
  const generalAccounts = visibleAccounts.filter(
    (a) => a.type === ACCOUNT_TYPE.general,
  );
  const stockAccounts = visibleAccounts.filter(
    (a) => a.type === ACCOUNT_TYPE.stock,
  );
  const creditAccounts = visibleAccounts.filter(
    (a) => a.type === ACCOUNT_TYPE.credit_card,
  );

  const totalGeneral = accounts
    .filter((a) => a.type === ACCOUNT_TYPE.general)
    .reduce((s, a) => s + a.balance, 0);
  const totalStock = accounts
    .filter((a) => a.type === ACCOUNT_TYPE.stock)
    .reduce((s, a) => s + a.balance, 0);
  const totalDebt = accounts
    .filter((a) => a.type === ACCOUNT_TYPE.credit_card)
    .reduce((s, a) => s + a.balance, 0);
  const netWorth = totalGeneral + totalStock + totalDebt;

  function moveAccount(params: {
    type: AccountType;
    id: string;
    direction: SortDirection;
  }) {
    const { type, id, direction } = params;
    setActiveSortId(id);
    setAccounts((prev) => {
      const sameTypeIds = prev
        .filter((a) => a.type === type && (showHidden || !a.isHidden))
        .map((a) => a.id);
      const pos = sameTypeIds.indexOf(id);
      const swapPos = pos + direction;
      if (pos < 0 || swapPos < 0 || swapPos >= sameTypeIds.length) return prev;

      const idxA = prev.findIndex((a) => a.id === sameTypeIds[pos]);
      const idxB = prev.findIndex((a) => a.id === sameTypeIds[swapPos]);
      const next = [...prev];
      [next[idxA], next[idxB]] = [next[idxB], next[idxA]];
      return next;
    });
  }

  function renderAccountRow(params: {
    account: MockAccount;
    idx: number;
    totalInGroup: number;
  }) {
    const { account, idx, totalInGroup } = params;
    const isFirst = idx === 0;
    const isLast = idx === totalInGroup - 1;
    const isFocused = isSorting && activeSortId === account.id;
    const btnRipple = isDark
      ? 'rgba(255, 255, 255, 0.22)'
      : palette.primary + '33';

    const nameColor = (() => {
      if (isFocused) return palette.primary;
      if (account.isHidden) return palette.textMuted;
      return palette.text;
    })();

    const balanceColor = (() => {
      if (account.balance < 0) return palette.expense;
      if (account.isHidden) return palette.textMuted;
      return palette.text;
    })();

    return (
      <View key={account.id}>
        <Pressable
          onPress={() => {
            if (isSorting) {
              setActiveSortId(account.id);
            } else {
              router.push({
                pathname: '/filtered-transactions',
                params: {
                  mode: 'account',
                  title: account.name,
                  amount: String(account.balance),
                },
              });
            }
          }}
          onLongPress={() => {
            if (!isSorting) {
              router.push({
                pathname: '/account-form',
                params: {
                  mode: 'edit',
                  name: account.name,
                  type: account.type,
                  initialBalance: String(account.initialBalance),
                },
              });
            }
          }}
          style={({ pressed }) => [
            styles.accountRow,
            isFocused && {
              backgroundColor: palette.primarySoft,
              borderLeftWidth: 4,
              borderLeftColor: palette.primary,
              paddingLeft: 10,
            },
            { opacity: !isSorting && pressed ? 0.72 : 1 },
          ]}>
          <View style={styles.accountBody}>
            <View style={styles.accountTitleRow}>
              <Text style={[styles.accountName, { color: nameColor }]}>
                {account.name}
              </Text>
              {account.isHidden && (
                <View style={[styles.hiddenBadge, { backgroundColor: palette.surfaceSecondary }]}>
                  <Text style={[styles.hiddenBadgeText, { color: palette.textMuted }]}>
                    {t('accounts.hiddenBadge')}
                  </Text>
                </View>
              )}
            </View>
          </View>

          {isSorting ? (
            <View style={styles.sortControls}>
              <Pressable
                disabled={isFirst}
                onPress={() =>
                  moveAccount({
                    type: account.type,
                    id: account.id,
                    direction: SORT_DIRECTION.up,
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
                    borderColor: isFocused ? palette.primary + '55' : 'transparent',
                    opacity: isFirst ? 0.28 : 1,
                    transform: [{ scale: !isFirst && pressed ? 0.92 : 1 }],
                  },
                ]}>
                <Ionicons
                  name="arrow-up"
                  size={20}
                  color={isFocused ? palette.primary : palette.text}
                />
              </Pressable>
              <Pressable
                disabled={isLast}
                onPress={() =>
                  moveAccount({
                    type: account.type,
                    id: account.id,
                    direction: SORT_DIRECTION.down,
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
                    borderColor: isFocused ? palette.primary + '55' : 'transparent',
                    opacity: isLast ? 0.28 : 1,
                    transform: [{ scale: !isLast && pressed ? 0.92 : 1 }],
                  },
                ]}>
                <Ionicons
                  name="arrow-down"
                  size={20}
                  color={isFocused ? palette.primary : palette.text}
                />
              </Pressable>
            </View>
          ) : (
            <>
              <Text style={[styles.accountBalance, { color: balanceColor }]}>
                {formatCurrency(account.balance)}
              </Text>
              <Ionicons name="chevron-forward" size={16} color={palette.textMuted} />
            </>
          )}
        </Pressable>
        {!isLast && <View style={[styles.separator, { backgroundColor: palette.border }]} />}
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      {/* Top Header */}
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: palette.text }]}>
          {t('accounts.title')}
        </Text>
        <View style={styles.headerActions}>
          <Pressable
            onPress={() => {
              setIsSorting((v) => {
                if (v) setActiveSortId(null);
                return !v;
              });
            }}
            style={({ pressed }) => [
              styles.actionBtn,
              {
                backgroundColor: isSorting
                  ? palette.primary
                  : palette.surfaceSecondary,
                opacity: pressed ? 0.75 : 1,
              },
            ]}>
            <Ionicons
              name={isSorting ? 'checkmark' : 'swap-vertical'}
              size={16}
              color={isSorting ? '#FFFFFF' : palette.text}
            />
            <Text
              style={[
                styles.actionBtnText,
                { color: isSorting ? '#FFFFFF' : palette.text },
              ]}>
              {isSorting ? t('common.done') : t('common.sort')}
            </Text>
          </Pressable>

          {!isSorting && (
            <Pressable
              onPress={() => router.push('/account-form')}
              style={({ pressed }) => [
                styles.actionBtn,
                { backgroundColor: palette.primarySoft, opacity: pressed ? 0.75 : 1 },
              ]}>
              <Ionicons name="add" size={17} color={palette.primary} />
              <Text style={[styles.actionBtnText, { color: palette.primary }]}>
                {t('common.add')}
              </Text>
            </Pressable>
          )}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* Net Worth Hero Card */}
        {!isSorting && (
          <View style={[styles.heroCard, { backgroundColor: palette.primary }]}>
            <Text style={styles.heroCaption}>{t('accounts.netWorth')}</Text>
            <Text style={styles.heroAmount}>{formatCurrency(netWorth)}</Text>

            <View style={styles.heroDivider} />

            <View style={styles.heroStatsList}>
              <View style={styles.heroStatRow}>
                <Text style={styles.heroStatLabel}>
                  {t('accounts.generalGroup')}
                </Text>
                <Text style={styles.heroStatValue}>
                  {formatCurrency(totalGeneral)}
                </Text>
              </View>
              <View style={styles.heroStatRow}>
                <Text style={styles.heroStatLabel}>
                  {t('accounts.stockGroup')}
                </Text>
                <Text style={styles.heroStatValue}>
                  {formatCurrency(totalStock)}
                </Text>
              </View>
              <View style={styles.heroStatRow}>
                <Text style={styles.heroStatLabel}>
                  {t('accounts.creditCardGroup')}
                </Text>
                <Text style={styles.heroStatValue}>
                  {formatCurrency(totalDebt)}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* General Accounts */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: palette.textSecondary }]}>
              {t('accounts.generalGroup')}
            </Text>
          </View>
          <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            {generalAccounts.map((acc, idx) =>
              renderAccountRow({
                account: acc,
                idx,
                totalInGroup: generalAccounts.length,
              }),
            )}
          </View>
        </View>

        {/* Stock Accounts */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: palette.textSecondary }]}>
              {t('accounts.stockGroup')}
            </Text>
          </View>
          <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            {stockAccounts.map((acc, idx) =>
              renderAccountRow({
                account: acc,
                idx,
                totalInGroup: stockAccounts.length,
              }),
            )}
          </View>
        </View>

        {/* Credit Card Accounts */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: palette.textSecondary }]}>
              {t('accounts.creditCardGroup')}
            </Text>
          </View>
          <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            {creditAccounts.map((acc, idx) =>
              renderAccountRow({
                account: acc,
                idx,
                totalInGroup: creditAccounts.length,
              }),
            )}
          </View>
        </View>

        {/* Show Hidden Toggle */}
        {hiddenCount > 0 && (
          <Pressable
            onPress={() => setShowHidden((v) => !v)}
            style={styles.hiddenToggle}>
            <Ionicons
              name={showHidden ? 'eye-off-outline' : 'eye-outline'}
              size={16}
              color={palette.textSecondary}
            />
            <Text style={[styles.hiddenToggleText, { color: palette.textSecondary }]}>
              {showHidden
                ? t('accounts.hideArchived')
                : t('accounts.showArchived', { count: hiddenCount })}
            </Text>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

export default AccountsScreen;

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  actionBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 32,
    gap: 18,
  },
  heroCard: {
    borderRadius: 20,
    padding: 20,
  },
  heroCaption: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 13,
    fontWeight: '600',
  },
  heroAmount: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '800',
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  heroDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.25)',
    marginVertical: 14,
  },
  heroStatsList: {
    gap: 8,
  },
  heroStatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroStatLabel: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 13,
  },
  heroStatValue: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  section: {
    gap: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  card: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 14,
    gap: 12,
  },
  accountBody: {
    flex: 1,
    gap: 2,
  },
  accountTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  accountName: {
    fontSize: 15,
    fontWeight: '600',
    flexShrink: 1,
    paddingRight: 4,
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
  accountBalance: {
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  sortControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sortBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 14,
  },
  hiddenToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  hiddenToggleText: {
    fontSize: 13,
    fontWeight: '500',
  },
});
