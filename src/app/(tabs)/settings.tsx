import { Ionicons } from '@expo/vector-icons';
import { type FC, useState } from 'react';
import {
  Alert,
  LayoutAnimation,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CATEGORY_ICON_OPTIONS, IoniconName } from '@/constants/icons';
import {
  ThemePreference,
  useIsDark,
  usePalette,
  useThemeMode,
} from '@/constants/palette';
import {
  MOCK_EXPENSE_CATEGORIES,
  MOCK_INCOME_CATEGORIES,
  MockCategory,
} from '@/data/mock';
import { t } from '@/i18n';

const ACCORDION_KEY = {
  theme: 'theme',
  expense: 'expense',
  income: 'income',
  backup: 'backup',
} as const;

type AccordionKey = (typeof ACCORDION_KEY)[keyof typeof ACCORDION_KEY];

const SettingsScreen: FC = () => {
  const palette = usePalette();
  const isDark = useIsDark();
  const { preference, setPreference } = useThemeMode();
  const [expanded, setExpanded] = useState<AccordionKey | null>(null);
  const [iconModalVisible, setIconModalVisible] = useState(false);
  const [editingName, setEditingName] = useState('');
  const [selectedIcon, setSelectedIcon] =
    useState<IoniconName>('restaurant-outline');

  const rippleColor = isDark
    ? 'rgba(255, 255, 255, 0.14)'
    : 'rgba(0, 0, 0, 0.08)';

  function toggleAccordion(key: AccordionKey) {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded((prev) => (prev === key ? null : key));
  }

  function showPlaceholder(title: string, desc: string) {
    Alert.alert(title, desc);
  }

  function openCategoryEditor(
    name = '',
    icon: IoniconName = 'restaurant-outline',
  ) {
    setEditingName(name);
    setSelectedIcon(icon);
    setIconModalVisible(true);
  }

  function renderCategoryGrid(
    list: readonly MockCategory[],
    addLabel: string,
  ) {
    return (
    <View style={[styles.accordionBody, { borderTopColor: palette.border }]}>
      <View style={styles.fourColGrid}>
        {list.map((cat) => (
          <View key={cat.id} style={styles.fourColItem}>
            <Pressable
              onPress={() => openCategoryEditor(cat.name, cat.icon)}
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

      <Pressable
        onPress={() => openCategoryEditor()}
        android_ripple={{
          color: palette.primary + '22',
          borderless: false,
          foreground: true,
        }}
        style={({ pressed }) => [
          styles.addCategoryBtn,
          {
            backgroundColor: palette.primarySoft,
            opacity: pressed ? 0.8 : 1,
          },
        ]}>
        <Ionicons name="add" size={18} color={palette.primary} />
        <Text style={[styles.addCategoryText, { color: palette.primary }]}>
          {addLabel}
        </Text>
      </Pressable>
    </View>
    );
  }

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
                {preference === 'system'
                  ? t('settings.themeSystem')
                  : preference === 'light'
                    ? t('settings.themeLight')
                    : t('settings.themeDark')}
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
                  count: MOCK_EXPENSE_CATEGORIES.length,
                })}
              </Text>
            </View>
            <Ionicons
              name={expanded === 'expense' ? 'chevron-up' : 'chevron-down'}
              size={20}
              color={palette.textMuted}
            />
          </Pressable>

          {expanded === 'expense' &&
            renderCategoryGrid(
              MOCK_EXPENSE_CATEGORIES,
              t('settings.addExpenseCategory'),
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
                  count: MOCK_INCOME_CATEGORIES.length,
                })}
              </Text>
            </View>
            <Ionicons
              name={expanded === 'income' ? 'chevron-up' : 'chevron-down'}
              size={20}
              color={palette.textMuted}
            />
          </Pressable>

          {expanded === 'income' &&
            renderCategoryGrid(
              MOCK_INCOME_CATEGORIES,
              t('settings.addIncomeCategory'),
            )}
        </View>

        {/* Accordion 3: Import & Backup */}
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
                { backgroundColor: palette.primarySoft },
              ]}>
              <Ionicons
                name="cloud-download-outline"
                size={18}
                color={palette.primary}
              />
            </View>
            <View style={styles.headerBody}>
              <Text style={[styles.accordionTitle, { color: palette.text }]}>
                {t('settings.backupTitle')}
              </Text>
              <Text
                style={[styles.accordionSub, { color: palette.textSecondary }]}
                numberOfLines={1}>
                {t('settings.backupSub')}
              </Text>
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
                  onPress={() =>
                    showPlaceholder(
                      t('settings.importCsvTitle'),
                      t('settings.importCsvDesc'),
                    )
                  }
                  android_ripple={{
                    color: rippleColor,
                    borderless: false,
                    foreground: true,
                  }}
                  style={styles.menuRow}>
                  <View
                    style={[
                      styles.menuIcon,
                      { backgroundColor: palette.primarySoft },
                    ]}>
                    <Ionicons
                      name="document-text-outline"
                      size={16}
                      color={palette.primary}
                    />
                  </View>
                  <View style={styles.menuBody}>
                    <Text style={[styles.menuTitle, { color: palette.text }]}>
                      {t('settings.importCsvTitle')}
                    </Text>
                    <Text
                      style={[styles.menuSub, { color: palette.textSecondary }]}>
                      {t('settings.importCsvSub')}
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
                  onPress={() =>
                    showPlaceholder(
                      t('settings.exportJsonTitle'),
                      t('settings.exportJsonDesc'),
                    )
                  }
                  android_ripple={{
                    color: rippleColor,
                    borderless: false,
                    foreground: true,
                  }}
                  style={styles.menuRow}>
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
                  onPress={() =>
                    showPlaceholder(
                      t('settings.importJsonTitle'),
                      t('settings.importJsonDesc'),
                    )
                  }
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
          {t('settings.versionLabel')}
        </Text>
      </ScrollView>

      {/* Category Icon Picker Preview Modal */}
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
                {editingName
                  ? t('settings.editCategoryTitle')
                  : t('settings.addCategoryTitle')}
              </Text>
              <Pressable onPress={() => setIconModalVisible(false)} hitSlop={8}>
                <Ionicons
                  name="close"
                  size={22}
                  color={palette.textSecondary}
                />
              </Pressable>
            </View>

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

            <Pressable
              onPress={() => setIconModalVisible(false)}
              style={[
                styles.modalSaveBtn,
                { backgroundColor: palette.primary },
              ]}>
              <Text style={styles.modalSaveText}>{t('common.done')}</Text>
            </Pressable>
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
  fourColGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 8,
  },
  fourColItem: {
    width: '25%',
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
  addCategoryText: {
    fontSize: 13,
    fontWeight: '700',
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
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 18,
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
});
