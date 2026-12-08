import { SQLiteProvider } from 'expo-sqlite';
import {
  createContext,
  type FC,
  type ReactNode,
  useContext,
  useState,
} from 'react';

import { DB_NAME, initDatabase } from '@/db/schema';
import { noop } from '@/utils/noop';

interface DataSyncContextValue {
  version: number;
  notifyChange: () => void;
}

const DataSyncContext = createContext<DataSyncContextValue | null>(null);

const DataSyncProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [version, setVersion] = useState(0);

  function notifyChange() {
    setVersion((v) => v + 1);
  }

  return (
    <DataSyncContext.Provider value={{ version, notifyChange }}>
      {children}
    </DataSyncContext.Provider>
  );
};

export const AppDatabaseProvider: FC<{ children: ReactNode }> = ({
  children,
}) => {
  return (
    <SQLiteProvider databaseName={DB_NAME} onInit={initDatabase}>
      <DataSyncProvider>{children}</DataSyncProvider>
    </SQLiteProvider>
  );
};

export function useDataSync(): DataSyncContextValue {
  const ctx = useContext(DataSyncContext);
  if (!ctx) {
    return {
      version: 0,
      notifyChange: noop,
    };
  }
  return ctx;
}
