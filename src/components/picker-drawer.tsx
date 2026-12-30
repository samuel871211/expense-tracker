import { Ionicons } from '@expo/vector-icons';
import { type FC, useEffect, useRef } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCategoryGrid } from '@/constants/category-grid';
import { getAccountTypeVisual } from '@/constants/icons';
import { useIsDark, usePalette } from '@/constants/palette';
import { ACCOUNT_TYPE, type Account, type AccountType, type Category } from '@/db/types';
import { t } from '@/i18n';

const CLOSE_DELAY_MS = 140;

function useDelayedClose(onClose: () => void) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 元件卸載時清除延遲關閉抽屜的 timer，避免卸載後仍觸發 onClose
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      onClose();
    }, CLOSE_DELAY_MS);
  };
}

interface AccountPickerDrawerProps {
  visible: boolean;
  title: string;
  accounts: readonly Account[];
  selectedId: number | null;
  onSelect: (accountId: number) => void;
  onClose: () => void;
}

export const AccountPickerDrawer: FC<AccountPickerDrawerProps> = ({
  visible,
  title,
  accounts,
  selectedId,
  onSelect,
  onClose,
}) => {
  const palette = usePalette();
  const isDark = useIsDark();
  const insets = useSafeAreaInsets();
  const closeWithDelay = useDelayedClose(onClose);

  const general = accounts.filter((a) => a.type === ACCOUNT_TYPE.general);
  const stock = accounts.filter((a) => a.type === ACCOUNT_TYPE.stock);
  const credit = accounts.filter((a) => a.type === ACCOUNT_TYPE.credit_card);

  function renderGroup(params: {
    groupTitle: string;
    list: readonly Account[];
    type: AccountType;
  }) {
    const { groupTitle, list, type } = params;
    const { icon, color: accentColor } = getAccountTypeVisual(type, palette);
    return (
      <View style={styles.group}>
        <View style={styles.groupHeader}>
          <Ionicons name={icon} size={15} color={accentColor} />
          <Text style={[styles.groupTitle, { color: palette.textSecondary }]}>
            {groupTitle}
          </Text>
        </View>
        <View style={styles.gridRow}>
          {list.map((acc) => {
            const active = acc.id === selectedId;
            return (
              <View key={acc.id} style={styles.threeColItem}>
                <Pressable
                  onPress={() => {
                    onSelect(acc.id);
                    closeWithDelay();
                  }}
                  android_ripple={{
                    color: isDark
                      ? 'rgba(255, 255, 255, 0.2)'
                      : accentColor + '33',
                    borderless: false,
                    foreground: true,
                  }}
                  style={({ pressed }) => [
                    styles.accountCell,
                    {
                      backgroundColor: active
                        ? accentColor + '1C'
                        : palette.background,
                      borderColor: active ? accentColor : palette.border,
                      transform: [{ scale: pressed ? 0.94 : 1 }],
                    },
                  ]}>
                  <View
                    style={[
                      styles.accountIconWrap,
                      { backgroundColor: accentColor + '1A' },
                    ]}>
                    <Ionicons name={icon} size={16} color={accentColor} />
                  </View>
                  <Text
                    style={[
                      styles.accountCellLabel,
                      { color: active ? accentColor : palette.text },
                    ]}
                    maxFontSizeMultiplier={1.15}
                    numberOfLines={2}>
                    {acc.name}
                  </Text>
                </Pressable>
              </View>
            );
          })}
        </View>
      </View>
    );
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <View style={styles.modalRoot}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View
          style={[
            styles.drawer,
            {
              backgroundColor: palette.surface,
              paddingBottom: Math.max(insets.bottom, 16),
            },
          ]}>
          <View style={styles.handleWrap}>
            <View
              style={[styles.handle, { backgroundColor: palette.border }]}
            />
          </View>
          <View style={styles.drawerHeader}>
            <Text style={[styles.drawerTitle, { color: palette.text }]}>
              {title}
            </Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={22} color={palette.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}>
            {general.length > 0 &&
              renderGroup({
                groupTitle: t('accounts.generalGroup'),
                list: general,
                type: ACCOUNT_TYPE.general,
              })}
            {stock.length > 0 &&
              renderGroup({
                groupTitle: t('accounts.stockGroup'),
                list: stock,
                type: ACCOUNT_TYPE.stock,
              })}
            {credit.length > 0 &&
              renderGroup({
                groupTitle: t('accounts.creditCardGroup'),
                list: credit,
                type: ACCOUNT_TYPE.credit_card,
              })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

interface CategoryPickerDrawerProps {
  visible: boolean;
  title: string;
  categories: readonly Category[];
  selectedId: number | null;
  onSelect: (categoryId: number) => void;
  onClose: () => void;
}

export const CategoryPickerDrawer: FC<CategoryPickerDrawerProps> = ({
  visible,
  title,
  categories,
  selectedId,
  onSelect,
  onClose,
}) => {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const { columns: gridColumns } = useCategoryGrid();
  const gridItemWidth = `${100 / gridColumns}%` as const;
  const closeWithDelay = useDelayedClose(onClose);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <View style={styles.modalRoot}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View
          style={[
            styles.drawer,
            {
              backgroundColor: palette.surface,
              paddingBottom: Math.max(insets.bottom, 16),
            },
          ]}>
          <View style={styles.handleWrap}>
            <View
              style={[styles.handle, { backgroundColor: palette.border }]}
            />
          </View>
          <View style={styles.drawerHeader}>
            <Text style={[styles.drawerTitle, { color: palette.text }]}>
              {title}
            </Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={22} color={palette.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.catScrollContent}
            showsVerticalScrollIndicator={false}>
            <View style={styles.gridRow}>
              {categories.map((cat) => {
                const active = cat.id === selectedId;
                return (
                  <View
                    key={cat.id}
                    style={[styles.gridItem, { width: gridItemWidth }]}>
                    <Pressable
                      onPress={() => {
                        onSelect(cat.id);
                        closeWithDelay();
                      }}
                      android_ripple={{
                        color: cat.color + '33',
                        borderless: false,
                        foreground: true,
                      }}
                      style={({ pressed }) => [
                        styles.gridCell,
                        {
                          backgroundColor: active
                            ? cat.color + '20'
                            : palette.background,
                          borderColor: active ? cat.color : palette.border,
                          transform: [{ scale: pressed ? 0.94 : 1 }],
                        },
                      ]}>
                      <View
                        style={[
                          styles.catIconWrap,
                          {
                            backgroundColor: active
                              ? cat.color
                              : cat.color + '1F',
                          },
                        ]}>
                        <Ionicons
                          name={cat.icon}
                          size={20}
                          color={active ? '#FFFFFF' : cat.color}
                        />
                      </View>
                      <Text
                        style={[
                          styles.cellLabel,
                          { color: active ? cat.color : palette.text },
                        ]}
                        maxFontSizeMultiplier={1.1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.8}
                        numberOfLines={2}>
                        {cat.name}
                      </Text>
                    </Pressable>
                  </View>
                );
              })}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.42)',
  },
  drawer: {
    maxHeight: '76%',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 16,
  },
  handleWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 6,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  drawerTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  scrollContent: {
    paddingTop: 6,
    paddingBottom: 16,
    gap: 14,
  },
  catScrollContent: {
    paddingTop: 6,
    paddingBottom: 16,
  },
  group: {
    gap: 8,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 4,
  },
  groupTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  gridRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
  },
  threeColItem: {
    width: '33.3333%',
    padding: 4,
  },
  gridItem: {
    padding: 4,
  },
  accountCell: {
    width: '100%',
    height: 88,
    paddingHorizontal: 6,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    overflow: 'hidden',
  },
  accountIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountCellLabel: {
    width: '100%',
    fontSize: 15,
    lineHeight: 19,
    fontWeight: '700',
    textAlign: 'center',
  },
  gridCell: {
    width: '100%',
    height: 86,
    paddingHorizontal: 4,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    overflow: 'hidden',
  },
  catIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellLabel: {
    width: '100%',
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
});
