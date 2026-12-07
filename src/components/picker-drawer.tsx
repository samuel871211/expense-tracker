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

import { useIsDark, usePalette } from '@/constants/palette';
import { ACCOUNT_TYPE, MockAccount, MockCategory } from '@/data/mock';
import { t } from '@/i18n';

const CLOSE_DELAY_MS = 140;

function useDelayedClose(onClose: () => void) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
  accounts: readonly MockAccount[];
  selectedName: string;
  onSelect: (accountName: string) => void;
  onClose: () => void;
}

export const AccountPickerDrawer: FC<AccountPickerDrawerProps> = ({
  visible,
  title,
  accounts,
  selectedName,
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

  function renderGroup(groupTitle: string, list: readonly MockAccount[]) {
    return (
    <View style={styles.group}>
      <Text style={[styles.groupTitle, { color: palette.textSecondary }]}>
        {groupTitle}
      </Text>
      <View style={styles.gridRow}>
        {list.map((acc) => {
          const active = acc.name === selectedName;
          return (
            <View key={acc.id} style={styles.threeColItem}>
              <Pressable
                onPress={() => {
                  onSelect(acc.name);
                  closeWithDelay();
                }}
                android_ripple={{
                  color: isDark
                    ? 'rgba(255, 255, 255, 0.2)'
                    : palette.primary + '33',
                  borderless: false,
                  foreground: true,
                }}
                style={({ pressed }) => [
                  styles.accountCell,
                  {
                    backgroundColor: active
                      ? palette.primarySoft
                      : palette.background,
                    borderColor: active ? palette.primary : palette.border,
                    transform: [{ scale: pressed ? 0.94 : 1 }],
                  },
                ]}>
                <Text
                  style={[
                    styles.accountCellLabel,
                    { color: active ? palette.primary : palette.text },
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
            {general.length > 0 && renderGroup(t('accounts.generalGroup'), general)}
            {stock.length > 0 && renderGroup(t('accounts.stockGroup'), stock)}
            {credit.length > 0 && renderGroup(t('accounts.creditCardGroup'), credit)}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

interface CategoryPickerDrawerProps {
  visible: boolean;
  title: string;
  categories: readonly MockCategory[];
  selectedName: string;
  onSelect: (categoryName: string) => void;
  onClose: () => void;
}

export const CategoryPickerDrawer: FC<CategoryPickerDrawerProps> = ({
  visible,
  title,
  categories,
  selectedName,
  onSelect,
  onClose,
}) => {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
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
                const active = cat.name === selectedName;
                return (
                  <View key={cat.id} style={styles.fourColItem}>
                    <Pressable
                      onPress={() => {
                        onSelect(cat.name);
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
                        maxFontSizeMultiplier={1.15}
                        numberOfLines={1}>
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
    gap: 6,
  },
  groupTitle: {
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 4,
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
  fourColItem: {
    width: '25%',
    padding: 4,
  },
  accountCell: {
    width: '100%',
    height: 52,
    paddingHorizontal: 6,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  accountCellLabel: {
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '600',
    textAlign: 'center',
  },
  gridCell: {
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
  cellLabel: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
});
