import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { ModuleColumnConfig, ModuleTableSettings } from './ModuleColumnSettings';

interface ModuleTableContextType {
  columns: ModuleColumnConfig[];
  setColumns: (columns: ModuleColumnConfig[], settings?: ModuleTableSettings) => void;
  defaultColumns: ModuleColumnConfig[];
  tableSettings: ModuleTableSettings;
  registerTable: (config: { 
    columns: ModuleColumnConfig[]; 
    defaultColumns: ModuleColumnConfig[];
    settings?: ModuleTableSettings;
  }) => void;
}

const ModuleTableContext = createContext<ModuleTableContextType | undefined>(undefined);

export function ModuleTableProvider({ children, storageKey }: { children: React.ReactNode, storageKey?: string }) {
  const [columns, setColumnsState] = useState<ModuleColumnConfig[]>([]);
  const [defaultColumns, setDefaultColumns] = useState<ModuleColumnConfig[]>([]);
  const [tableSettings, setTableSettings] = useState<ModuleTableSettings>({
    rowHeightMode: 'dynamic',
    headerHeightMode: 'fixed'
  });

  const registerTable = useCallback(({ 
    columns: initialColumns, 
    defaultColumns: initialDefaults,
    settings: initialSettings
  }: { 
    columns: ModuleColumnConfig[]; 
    defaultColumns: ModuleColumnConfig[];
    settings?: ModuleTableSettings;
  }) => {
    // Load persisted settings if they exist
    let finalColumns = initialColumns;
    let finalSettings = initialSettings || {
      rowHeightMode: 'dynamic',
      headerHeightMode: 'fixed'
    };

    if (storageKey) {
      try {
        const saved = localStorage.getItem(`table_settings_${storageKey}`);
        if (saved) {
          const { columns: savedCols, tableSettings: savedSettings } = JSON.parse(saved);
          
          if (savedCols) {
            // Merge saved visibility/order with current columns
            finalColumns = initialDefaults.map(def => {
              const savedCol = savedCols.find((sc: unknown) => sc.id === def.id);
              return savedCol ? { ...def, ...savedCol } : def;
            });
            
            // Reorder based on saved order
            const savedOrder = savedCols.map((sc: unknown) => sc.id);
            finalColumns.sort((a, b) => {
              const idxA = savedOrder.indexOf(a.id);
              const idxB = savedOrder.indexOf(b.id);
              if (idxA === -1 && idxB === -1) return 0;
              if (idxA === -1) return 1;
              if (idxB === -1) return -1;
              return idxA - idxB;
            });
          }
          
          if (savedSettings) {
            finalSettings = { ...finalSettings, ...savedSettings };
          }
        }
      } catch (e) {
        console.error('Failed to load table settings', e);
      }
    }

    setColumnsState(finalColumns);
    setDefaultColumns(initialDefaults);
    setTableSettings(finalSettings);
  }, [storageKey]);

  const setColumns = useCallback((newColumns: ModuleColumnConfig[], newSettings?: ModuleTableSettings) => {
    setColumnsState(newColumns);
    if (newSettings) setTableSettings(newSettings);

    if (storageKey) {
      localStorage.setItem(`table_settings_${storageKey}`, JSON.stringify({
        columns: newColumns,
        tableSettings: newSettings || tableSettings
      }));
    }
  }, [storageKey, tableSettings]);

  const value = useMemo(() => ({
    columns,
    setColumns,
    defaultColumns,
    tableSettings,
    registerTable
  }), [columns, setColumns, defaultColumns, tableSettings, registerTable]);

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
