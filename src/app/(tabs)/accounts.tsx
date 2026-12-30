import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { type ComponentRef, type FC, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getAccountTypeVisual } from '@/constants/icons';
import { useIsDark, usePalette } from '@/constants/palette';
import { useDataSync } from '@/db/provider';
import { getAccountsWithBalances, reorderAccounts } from '@/db/repository';
import { ACCOUNT_TYPE, type Account, type AccountType } from '@/db/types';
import { useLanguage } from '@/i18n/provider';
import { formatCurrency } from '@/utils/format';

const SORT_DIRECTION = {
  up: -1,
  down: 1,
} as const;

type SortDirection = (typeof SORT_DIRECTION)[keyof typeof SORT_DIRECTION];

const AccountsScreen: FC = () => {
  const db = useSQLiteContext();
  const { version, notifyChange } = useDataSync();
  const palette = usePalette();
  const isDark = useIsDark();
  const { t } = useLanguage();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [showHidden, setShowHidden] = useState(false);
  const [isSorting, setIsSorting] = useState(false);
  const [activeSortId, setActiveSortId] = useState<number | null>(null);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const sectionYRef = useRef<Partial<Record<AccountType, number>>>({});

  // 與外部 SQLite 同步：掛載或資料異動時非同步重新查詢帳戶與即時餘額
  useEffect(() => {
    let active = true;
    getAccountsWithBalances(db)
      .then((rows) => {
        if (active) setAccounts(rows);
      })
      .catch((error) => {
        console.error('[AccountsScreen] 載入帳戶失敗', error);
        if (active) Alert.alert(t('common.error'), t('common.loadError'));
      });
    return () => {
      active = false;
    };
  }, [db, version]);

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
    id: number;
    direction: SortDirection;
  }) {
    const { type, id, direction } = params;
    setActiveSortId(id);

    const sameTypeIds = accounts
      .filter((a) => a.type === type && (showHidden || !a.isHidden))
      .map((a) => a.id);
    const pos = sameTypeIds.indexOf(id);
    const swapPos = pos + direction;
    if (pos < 0 || swapPos < 0 || swapPos >= sameTypeIds.length) return;

    const idxA = accounts.findIndex((a) => a.id === sameTypeIds[pos]);
    const idxB = accounts.findIndex((a) => a.id === sameTypeIds[swapPos]);
    const next = [...accounts];
    [next[idxA], next[idxB]] = [next[idxB], next[idxA]];

    setAccounts(next);
    reorderAccounts(
      db,
      next.map((a) => a.id),
    )
      .then(notifyChange)
      .catch((error) => {
        console.error('[AccountsScreen] 儲存帳戶排序失敗', error);
        Alert.alert(t('common.error'), t('common.loadError'));
        notifyChange();
      });
  }

  function toggleSortMode() {
    if (isSorting) {
      setIsSorting(false);
      setActiveSortId(null);
      return;
    }
    setIsSorting(true);
  }

  function openEditFromManageMode(id: number) {
    router.push({
      pathname: '/account-form',
      params: {
        mode: 'edit',
        id: String(id),
      },
    });
  }

  function scrollToSection(type: AccountType) {
    const y = sectionYRef.current[type];
    if (y === undefined) return;
    scrollRef.current?.scrollTo({ y: Math.max(y - 8, 0), animated: true });
  }

  function renderAccountRow(params: {
    account: Account;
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
    const { icon: typeIcon, color: typeColor } = getAccountTypeVisual(
      account.type,
      palette,
    );
    const iconTint = account.isHidden ? palette.textMuted : typeColor;
    const iconBg = account.isHidden
      ? palette.surfaceSecondary
      : typeColor + '1A';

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
                  accountId: String(account.id),
                  title: account.name,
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
                  id: String(account.id),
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
          <View style={[styles.accountIconWrap, { backgroundColor: iconBg }]}>
            <Ionicons name={typeIcon} size={17} color={iconTint} />
          </View>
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
                onPress={() => openEditFromManageMode(account.id)}
                android_ripple={{
                  color: btnRipple,
                  borderless: false,
                  foreground: true,
                }}
                style={({ pressed }) => [
                  styles.sortBtn,
                  {
                    backgroundColor: palette.primarySoft,
                    borderColor: 'transparent',
                    transform: [{ scale: pressed ? 0.92 : 1 }],
                  },
                ]}>
                <Ionicons
                  name="create-outline"
                  size={19}
                  color={palette.primary}
                />
              </Pressable>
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
          {accounts.length > 0 && (
            <Pressable
              onPress={toggleSortMode}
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
                name="options-outline"
                size={16}
                color={isSorting ? '#FFFFFF' : palette.text}
              />
              <Text
                style={[
                  styles.actionBtnText,
                  { color: isSorting ? '#FFFFFF' : palette.text },
                ]}>
                {t('common.manage')}
              </Text>
            </Pressable>
          )}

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
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* Net Worth Hero Card */}
        {!isSorting && (
          <View style={[styles.heroCard, { backgroundColor: palette.primary }]}>
            <View style={styles.heroStatsList}>
              <Pressable
                disabled={generalAccounts.length === 0}
                onPress={() => scrollToSection(ACCOUNT_TYPE.general)}
                style={({ pressed }) => [
                  styles.heroStatRow,
                  { opacity: pressed ? 0.65 : 1 },
                ]}>
                <View style={styles.heroStatLabelWrap}>
                  <Text style={styles.heroStatLabel}>
                    {t('accounts.generalGroup')}
                  </Text>
                  {generalAccounts.length > 0 && (
                    <Ionicons
                      name="chevron-down"
                      size={13}
                      color="rgba(255,255,255,0.68)"
                    />
                  )}
                </View>
                <View style={styles.heroStatRight}>
                  <Text style={styles.heroStatOperator} />
                  <Text style={styles.heroStatValue}>
                    {formatCurrency(totalGeneral)}
                  </Text>
                </View>
              </Pressable>
              <Pressable
                disabled={stockAccounts.length === 0}
                onPress={() => scrollToSection(ACCOUNT_TYPE.stock)}
                style={({ pressed }) => [
                  styles.heroStatRow,
                  { opacity: pressed ? 0.65 : 1 },
                ]}>
                <View style={styles.heroStatLabelWrap}>
                  <Text style={styles.heroStatLabel}>
                    {t('accounts.stockGroup')}
                  </Text>
                  {stockAccounts.length > 0 && (
                    <Ionicons
                      name="chevron-down"
                      size={13}
                      color="rgba(255,255,255,0.68)"
                    />
                  )}
                </View>
                <View style={styles.heroStatRight}>
                  <Text style={styles.heroStatOperator}>
                    {totalStock < 0 ? '−' : '+'}
                  </Text>
                  <Text style={styles.heroStatValue}>
                    {formatCurrency(Math.abs(totalStock))}
                  </Text>
                </View>
              </Pressable>
              <Pressable
                disabled={creditAccounts.length === 0}
                onPress={() => scrollToSection(ACCOUNT_TYPE.credit_card)}
                style={({ pressed }) => [
                  styles.heroStatRow,
                  { opacity: pressed ? 0.65 : 1 },
                ]}>
                <View style={styles.heroStatLabelWrap}>
                  <Text style={styles.heroStatLabel}>
                    {t('accounts.creditCardGroup')}
                  </Text>
                  {creditAccounts.length > 0 && (
                    <Ionicons
                      name="chevron-down"
                      size={13}
                      color="rgba(255,255,255,0.68)"
                    />
                  )}
                </View>
                <View style={styles.heroStatRight}>
                  <Text style={styles.heroStatOperator}>
                    {totalDebt < 0 ? '−' : '+'}
                  </Text>
                  <Text style={styles.heroStatValue}>
                    {formatCurrency(Math.abs(totalDebt))}
                  </Text>
                </View>
              </Pressable>
            </View>

            <View style={styles.heroDivider} />

            <View style={styles.heroTotalRow}>
              <Text style={styles.heroCaption}>{t('accounts.netWorth')}</Text>
              <Text style={styles.heroAmount}>{formatCurrency(netWorth)}</Text>
            </View>
          </View>
        )}

        {accounts.length === 0 && (
          <View style={styles.emptyWrap}>
            <Text style={[styles.emptyText, { color: palette.textMuted }]}>
              {t('accounts.emptyAll')}
            </Text>
          </View>
        )}

        {/* General Accounts */}
        {generalAccounts.length > 0 && (
          <View
            style={styles.section}
            onLayout={(e) => {
              sectionYRef.current[ACCOUNT_TYPE.general] =
                e.nativeEvent.layout.y;
            }}>
            <View style={styles.sectionHeader}>
              <Ionicons
                name={getAccountTypeVisual(ACCOUNT_TYPE.general, palette).icon}
                size={15}
                color={getAccountTypeVisual(ACCOUNT_TYPE.general, palette).color}
              />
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
        )}

        {/* Stock Accounts */}
        {stockAccounts.length > 0 && (
          <View
            style={styles.section}
            onLayout={(e) => {
              sectionYRef.current[ACCOUNT_TYPE.stock] = e.nativeEvent.layout.y;
            }}>
            <View style={styles.sectionHeader}>
              <Ionicons
                name={getAccountTypeVisual(ACCOUNT_TYPE.stock, palette).icon}
                size={15}
                color={getAccountTypeVisual(ACCOUNT_TYPE.stock, palette).color}
              />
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
        )}

        {/* Credit Card Accounts */}
        {creditAccounts.length > 0 && (
          <View
            style={styles.section}
            onLayout={(e) => {
              sectionYRef.current[ACCOUNT_TYPE.credit_card] =
                e.nativeEvent.layout.y;
            }}>
            <View style={styles.sectionHeader}>
              <Ionicons
                name={getAccountTypeVisual(ACCOUNT_TYPE.credit_card, palette).icon}
                size={15}
                color={getAccountTypeVisual(ACCOUNT_TYPE.credit_card, palette).color}
              />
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
        )}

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
    color: 'rgba(255,255,255,0.92)',
    fontSize: 15,
    fontWeight: '700',
  },
  heroAmount: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  heroTotalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.35)',
    marginVertical: 12,
  },
  heroStatsList: {
    gap: 8,
  },
  heroStatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  heroStatLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  heroStatRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroStatOperator: {
    width: 14,
    textAlign: 'center',
    color: 'rgba(255,255,255,0.78)',
    fontSize: 15,
    fontWeight: '700',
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
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 4,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  card: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  accountIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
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
  emptyWrap: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
  },
});
