/**
 * Hook Genérico para Instalação de Módulos
 * 
 * Fornece verificação, instalação e correção para qualquer módulo/submódulo.
 * Reutilizável e auto-contido.
 */

import { useState, useCallback, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { DatabaseConfig } from '@/core/module-loader/types';

// Funções de persistência no localStorage
const getVerificationStorageKey = (moduleId: string) => `baron-hub-module-verification-${moduleId}`;

const loadSavedVerification = (moduleId: string): ModuleVerificationResult | null => {
  try {
    const saved = localStorage.getItem(getVerificationStorageKey(moduleId));
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (error) {
    console.error('Erro ao carregar verificação salva do módulo:', error);
  }
  return null;
};

const saveVerification = (moduleId: string, verification: ModuleVerificationResult | null) => {
  try {
    if (verification) {
      localStorage.setItem(getVerificationStorageKey(moduleId), JSON.stringify(verification));
    } else {
      localStorage.removeItem(getVerificationStorageKey(moduleId));
    }
  } catch (error) {
    console.error('Erro ao salvar verificação do módulo:', error);
  }
};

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
  const [verification, setVerification] = useState<ModuleVerificationResult | null>(
    () => loadSavedVerification(moduleId)
  );

  const addLog = useCallback((type: ModuleInstallationLog['type'], message: string) => {
    const log: ModuleInstallationLog = {
      timestamp: new Date(),
      type,
      message
    };
    setLogs(prev => [...prev, log]);
  }, []);

  // Salvar verificação no localStorage sempre que mudar
  useEffect(() => {
    saveVerification(moduleId, verification);
  }, [verification, moduleId]);

  // Executar verificação automática ao carregar se não houver verificação salva
  useEffect(() => {
    const autoVerify = async () => {
      if (!verification && !isRunning) {
        try {
          await verify();
        } catch (error) {
          console.error('Erro na verificação automática do módulo:', error);
        }
      }
    };
    
    autoVerify();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moduleId]); // Executa quando módulo muda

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



