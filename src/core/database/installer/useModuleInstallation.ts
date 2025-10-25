/**
 * Hook Genérico para Instalação de Módulos
 * 
 * Fornece verificação, instalação e correção para qualquer módulo/submódulo.
 * Reutilizável e auto-contido.
 */

import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { DatabaseConfig } from '@/core/module-loader/types';

export interface ModuleVerificationResult {
  isInstalled: boolean;
  tablesFound: string[];
  tablesMissing: string[];
  tablesWithIssues: Array<{ table: string; missingColumns: string[] }>;
}

export interface ModuleInstallationLog {
  timestamp: Date;
  type: 'info' | 'success' | 'error' | 'warning';
  message: string;
}

interface Migration {
  id: string;
  name: string;
  description: string;
  category: string;
  status: 'pending' | 'running' | 'success' | 'error' | 'skipped';
  error?: string;
}

export function useModuleInstallation(
  moduleId: string,
  moduleName: string,
  databaseConfig: DatabaseConfig
) {
  const [migrations, setMigrations] = useState<Migration[]>(() =>
    databaseConfig.migrations.map(m => ({
      id: m.id,
      name: m.name,
      description: m.description,
      category: m.category,
      status: 'pending' as const
    }))
  );
  
  const [currentStep, setCurrentStep] = useState(0);
  const [logs, setLogs] = useState<ModuleInstallationLog[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [verification, setVerification] = useState<ModuleVerificationResult | null>(null);

  const addLog = useCallback((type: ModuleInstallationLog['type'], message: string) => {
    const log: ModuleInstallationLog = {
      timestamp: new Date(),
      type,
      message
    };
    setLogs(prev => [...prev, log]);
  }, []);

  const verify = useCallback(async (): Promise<ModuleVerificationResult> => {
    addLog('info', `🔍 Verificando instalação do módulo ${moduleName}...`);
    setIsRunning(true);

    try {
      const expectedTables = databaseConfig.tables || [];
      const tablesFound: string[] = [];
      const tablesMissing: string[] = [];
      const tablesWithIssues: Array<{ table: string; missingColumns: string[] }> = [];

      for (const tableName of expectedTables) {
        try {
          // Tentar fazer SELECT COUNT(*) para verificar se tabela existe
          const { error } = await supabase
            .from(tableName)
            .select('*', { count: 'exact', head: true });

          if (error) {
            if (error.message.includes('does not exist')) {
              tablesMissing.push(tableName);
              addLog('warning', `⚠️ ${tableName} - não encontrada`);
            } else {
              addLog('error', `❌ Erro ao verificar ${tableName}: ${error.message}`);
            }
          } else {
            tablesFound.push(tableName);
            addLog('success', `✅ ${tableName} - OK`);
          }
        } catch (err: any) {
          tablesMissing.push(tableName);
          addLog('warning', `⚠️ ${tableName} - não encontrada`);
        }
      }

      const isFullyInstalled = tablesMissing.length === 0 && tablesWithIssues.length === 0;

      const result: ModuleVerificationResult = {
        isInstalled: isFullyInstalled,
        tablesFound,
        tablesMissing,
        tablesWithIssues
      };

      setVerification(result);
      setIsRunning(false);

      if (isFullyInstalled) {
        addLog('success', `✅ ${moduleName} INSTALADO! ${tablesFound.length}/${expectedTables.length} tabelas.`);
      } else {
        addLog('warning', `⚠️ ${moduleName} NÃO instalado. ${tablesFound.length}/${expectedTables.length} tabelas encontradas.`);
      }

      return result;
    } catch (error: any) {
      addLog('error', `❌ Erro na verificação: ${error.message}`);
      setIsRunning(false);
      
      const result: ModuleVerificationResult = {
        isInstalled: false,
        tablesFound: [],
        tablesMissing: databaseConfig.tables || [],
        tablesWithIssues: []
      };
      
      setVerification(result);
      return result;
    }
  }, [moduleId, moduleName, databaseConfig, addLog]);

  const clearLogs = useCallback(() => {
    setLogs([]);
  }, []);

  return {
    migrations,
    currentStep,
    logs,
    isRunning,
    verification,
    verify,
    clearLogs,
    moduleId,
    moduleName,
    databaseConfig
  };
}



