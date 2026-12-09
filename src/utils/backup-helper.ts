import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { SQLiteDatabase } from 'expo-sqlite';
import { Alert } from 'react-native';

import { exportBackupJson } from '@/db/backup';
import { setSetting } from '@/db/repository';
import { SETTING_KEY } from '@/db/schema';
import { t } from '@/i18n';
import { formatBackupFileName, padTwo } from '@/utils/format';

export const BACKUP_REMINDER_DAYS = 7;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

let isExporting = false;

export interface BackupStatus {
  daysSinceBackup: number | null;
  isOverdue: boolean;
  formattedDate: string | null;
}

export function getBackupStatus(
  lastBackupAt: string | null,
  now: Date = new Date(),
): BackupStatus {
  if (!lastBackupAt) {
    return {
      daysSinceBackup: null,
      isOverdue: true,
      formattedDate: null,
    };
  }

  const parsed = new Date(lastBackupAt);
  if (Number.isNaN(parsed.getTime())) {
    return {
      daysSinceBackup: null,
      isOverdue: true,
      formattedDate: null,
    };
  }

  const parsedDay = new Date(
    parsed.getFullYear(),
    parsed.getMonth(),
    parsed.getDate(),
  );
  const nowDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = Math.max(nowDay.getTime() - parsedDay.getTime(), 0);
  const daysSinceBackup = Math.round(diffMs / MS_PER_DAY);
  const formattedDate = `${parsed.getFullYear()}/${padTwo(parsed.getMonth() + 1)}/${padTwo(parsed.getDate())}`;

  return {
    daysSinceBackup,
    isOverdue: daysSinceBackup >= BACKUP_REMINDER_DAYS,
    formattedDate,
  };
}

export async function recordBackupTimestamp(db: SQLiteDatabase): Promise<void> {
  await setSetting({
    db,
    key: SETTING_KEY.lastBackupAt,
    value: new Date().toISOString(),
  });
}

export async function shareBackupJson(params: {
  db: SQLiteDatabase;
  onAfterBackup?: () => void;
}): Promise<boolean> {
  if (isExporting) return false;
  isExporting = true;
  try {
    const available = await Sharing.isAvailableAsync();
    if (!available) {
      Alert.alert(t('common.error'), t('settings.exportUnavailable'));
      return false;
    }

    // 清除前一次匯出遺留的暫存備份檔（不於 shareAsync 後立刻刪，避免 Android 目標 App 尚未讀完）
    try {
      for (const entry of Paths.cache.list()) {
        if (
          entry instanceof File &&
          entry.name.startsWith('expense-tracker-backup-') &&
          entry.name.endsWith('.json')
        ) {
          entry.delete();
        }
      }
    } catch (cleanupError) {
      console.error('[shareBackupJson] 清理舊備份暫存檔失敗', cleanupError);
    }

    const payload = await exportBackupJson(params.db);
    const fileName = formatBackupFileName(new Date());
    const file = new File(Paths.cache, fileName);
    file.create({ overwrite: true });
    await file.write(JSON.stringify(payload, null, 2));
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      dialogTitle: t('settings.exportJsonTitle'),
    });

    try {
      await recordBackupTimestamp(params.db);
    } catch (timestampError) {
      console.error('[shareBackupJson] 寫入備份時間戳失敗', timestampError);
    }
    params.onAfterBackup?.();
    return true;
  } catch (error) {
    Alert.alert(
      t('settings.exportFailed'),
      error instanceof Error ? error.message : t('common.error'),
    );
    return false;
  } finally {
    isExporting = false;
  }
}
