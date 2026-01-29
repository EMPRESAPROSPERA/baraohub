import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import { ModuleColumnConfig } from './ModuleColumnSettings';

interface ModuleTableContextType {
  columns: ModuleColumnConfig[];
  setColumns: (columns: ModuleColumnConfig[]) => void;
  defaultColumns: ModuleColumnConfig[];
  registerTable: (config: { columns: ModuleColumnConfig[]; defaultColumns: ModuleColumnConfig[] }) => void;
}

const ModuleTableContext = createContext<ModuleTableContextType | undefined>(undefined);

export function ModuleTableProvider({ children }: { children: React.ReactNode }) {
  const [columns, setColumnsState] = useState<ModuleColumnConfig[]>([]);
  const [defaultColumns, setDefaultColumns] = useState<ModuleColumnConfig[]>([]);

  const registerTable = useCallback(({ columns: initialColumns, defaultColumns: initialDefaults }: { columns: ModuleColumnConfig[]; defaultColumns: ModuleColumnConfig[] }) => {
    setColumnsState(initialColumns);
    setDefaultColumns(initialDefaults);
  }, []);

  const setColumns = useCallback((newColumns: ModuleColumnConfig[]) => {
    setColumnsState(newColumns);
  }, []);

  const value = useMemo(() => ({
    columns,
    setColumns,
    defaultColumns,
    registerTable
  }), [columns, setColumns, defaultColumns, registerTable]);

  return (
    <ModuleTableContext.Provider value={value}>
      {children}
    </ModuleTableContext.Provider>
  );
}

export function useModuleTable() {
  const context = useContext(ModuleTableContext);
  return context;
}
