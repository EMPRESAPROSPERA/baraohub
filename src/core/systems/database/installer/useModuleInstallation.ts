/**
 * Hook Gen�rico para Instala��o de M�dulos
 * 
 * Fornece verifica��o, instala��o e corre��o para qualquer m�dulo/subm�dulo.
 * Reutiliz�vel e auto-contido.
 */

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/core/lib/supabase';
import { DatabaseConfig } from '@/core/systems/module-loader/types';
import { 
  verifyFunctions, 
  verifyGrants, 
  verifyIndexes, 
  verifyPolicies, 
  verifyRLS, 
  verifyTriggers,
  verifyTypes
} from './verificationHelpers';

// ------------------------------------------------------------------------------
// SISTEMA DE CACHE COM TTL (Time To Live)
// ------------------------------------------------------------------------------
// 
// O cache � usado apenas para OTIMIZAR carregamento inicial da p�gina.
// IMPORTANTE: A fun��o verify() SEMPRE consulta o banco real, ignorando cache.
// 
// TTL: 5 minutos (300000ms) - Ap�s esse tempo, o cache expira automaticamente
// ------------------------------------------------------------------------------

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutos

interface CachedVerification {
  result: ModuleVerificationResult;
  timestamp: number;
  logs: ModuleInstallationLog[]; // ? Persistir logs tamb�m!
}

const getVerificationStorageKey = (moduleId: string) => `baron-hub-module-verification-${moduleId}`;

const loadSavedVerification = (moduleId: string): { verification: ModuleVerificationResult; logs: ModuleInstallationLog[] } | null => {
  try {
    const saved = localStorage.getItem(getVerificationStorageKey(moduleId));
    if (saved) {
      const cached: unknown = JSON.parse(saved);
      const now = Date.now();
      
      console.log(`[CACHE LOAD] ?? Cache bruto para ${moduleId}:`, cached);
      
      // Compatibilidade com cache antigo (sem timestamp ou logs)
      const timestamp = cached.timestamp || 0;
      const age = now - timestamp;
      
      // Verificar se cache ainda � v�lido (dentro do TTL)
      if (age < CACHE_TTL_MS) {
        console.log(`[CACHE] ? Cache v�lido para ${moduleId} (idade: ${Math.round(age / 1000)}s)`);
        
        // -----------------------------------------------------------
        // FIX: Estrutura do cache
        // -----------------------------------------------------------
        // Formato correto: {result: {...}, logs: [...], timestamp: 123}
        // result = {isInstalled, tablesFound, tablesMissing, tablesWithIssues}
        // -----------------------------------------------------------
        
        let verificationResult: ModuleVerificationResult;
        
        // Se cached.result existe, usar ele (formato novo)
        if (cached.result && typeof cached.result === 'object') {
          verificationResult = cached.result;
        }
        // Sen�o, assume que cached � o resultado (formato muito antigo)
        else if (cached.isInstalled !== undefined) {
          verificationResult = {
            isInstalled: cached.isInstalled,
            tablesFound: cached.tablesFound || [],
            tablesMissing: cached.tablesMissing || [],
            tablesWithIssues: cached.tablesWithIssues || []
          };
        }
        else {
          console.error('[CACHE] ? Formato de cache inv�lido!', cached);
          throw new Error('Cache inv�lido');
        }
        
        const rawLogs = cached.logs || [];
        
        // IMPORTANTE: Converter timestamp de string para Date
        const logs = Array.isArray(rawLogs) ? rawLogs.map((log: unknown) => ({
          ...log,
          timestamp: log.timestamp ? new Date(log.timestamp) : new Date()
        })) : [];
        
        console.log('[CACHE LOAD] ? Dados extra�dos:', {
          verification: verificationResult,
          logsCount: logs.length
        });
        
        return {
          verification: verificationResult,
          logs: logs
        };
      } else {
        console.log(`[CACHE] ? Cache expirado para ${moduleId} (idade: ${Math.round(age / 1000)}s)`);
        localStorage.removeItem(getVerificationStorageKey(moduleId));
        return null;
      }
    }
  } catch (error) {
    console.error('[CACHE] ? Erro ao carregar verifica��o:', error);
    // Se houver erro ao parsear, limpar cache corrompido
    try {
      localStorage.removeItem(getVerificationStorageKey(moduleId));
      console.log('[CACHE] ??? Cache corrompido removido');
    } catch (e) {
      // Ignorar
    }
  }
  return null;
};

const saveVerification = (moduleId: string, verification: ModuleVerificationResult | null, logs: ModuleInstallationLog[] = []) => {
  try {
    if (verification && verification.tablesFound && verification.tablesMissing) {
      // -----------------------------------------------------------
      // GARANTIR estrutura correta do cache
      // -----------------------------------------------------------
      // result: {isInstalled, tablesFound, tablesMissing, tablesWithIssues}
      // logs: [{timestamp, type, message}, ...]
      // timestamp: Date.now()
      // -----------------------------------------------------------
      
      const cached: CachedVerification = {
        result: {
          isInstalled: verification.isInstalled,
          tablesFound: verification.tablesFound,
          tablesMissing: verification.tablesMissing,
          tablesWithIssues: verification.tablesWithIssues
        },
        timestamp: Date.now(),
        logs: logs
      };
      
      const storageKey = getVerificationStorageKey(moduleId);
      localStorage.setItem(storageKey, JSON.stringify(cached));
      
      console.log(`[CACHE SAVE] ?? Salvando para ${moduleId}:`);
      console.log(`  ? ${logs.length} log(s)`);
      console.log(`  ? Tabelas encontradas:`, verification.tablesFound);
      console.log(`  ? Tabelas faltando:`, verification.tablesMissing);
      console.log(`  ? Estrutura:`, {
        'result.tablesFound': cached.result.tablesFound,
        'result.tablesMissing': cached.result.tablesMissing,
        'logs.length': cached.logs.length
      });
      console.log(`  ? Key: ${storageKey}`);
    } else if (verification === null) {
      localStorage.removeItem(getVerificationStorageKey(moduleId));
      console.log(`[CACHE] ??? Cache removido para ${moduleId}`);
    } else {
      console.warn(`[CACHE] ?? Tentativa de salvar verifica��o incompleta ignorada para ${moduleId}`);
    }
  } catch (error) {
    console.error('[CACHE] ? Erro ao salvar verifica��o:', error);
  }
};

// ------------------------------------------------------------------------------
// ESTRUTURA COMPLETA DE VERIFICA��O
// ------------------------------------------------------------------------------
// 
// Verifica TODOS os aspectos de uma migration SQL:
// - Tabelas e colunas
// - RLS (Row Level Security) e Policies
// - �ndices
// - Triggers
// - Fun��es PostgreSQL
// - ENUMs e Types customizados
// - Grants (permiss�es)
// ------------------------------------------------------------------------------

export interface ModuleVerificationResult {
  isInstalled: boolean;
  
  // Tabelas
  tablesFound: string[];
  tablesMissing: string[];
  tablesWithIssues: Array<{ table: string; missingColumns: string[] }>;
  
  // RLS e Policies
  rlsStatus?: {
    tablesWithRLS: string[];
    tablesWithoutRLS: string[];
    policiesFound: Array<{ table: string; policy: string }>;
    policiesMissing: Array<{ table: string; expected: string }>;
  };
  
  // �ndices
  indexesStatus?: {
    indexesFound: Array<{ table: string; name: string }>;
    indexesMissing: Array<{ table: string; name: string }>;
  };
  
  // Triggers
  triggersStatus?: {
    triggersFound: Array<{ table: string; name: string }>;
    triggersMissing: Array<{ table: string; name: string }>;
  };
  
  // Fun��es PostgreSQL
  functionsStatus?: {
    functionsFound: string[];
    functionsMissing: string[];
  };
  
  // ENUMs e Types
  typesStatus?: {
    typesFound: string[];
    typesMissing: string[];
  };
  
  // Grants (permiss�es)
  grantsStatus?: {
    tablesWithGrants: string[];
    tablesWithoutGrants: string[];
    missingPrivileges: Array<{ table: string; privilege: string }>;
  };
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
  const [verification, setVerification] = useState<ModuleVerificationResult | null>(() => {
    const saved = loadSavedVerification(moduleId);
    return saved ? saved.verification : null;
  });

  const addLog = useCallback((type: ModuleInstallationLog['type'], message: string) => {
    const log: ModuleInstallationLog = {
      timestamp: new Date(),
      type,
      message
    };
    setLogs(prev => [...prev, log]);
  }, []);

  // Salvar verifica��o + logs no localStorage quando verifica��o completa
  useEffect(() => {
    // S� SALVAR se tem verifica��o v�lida (n�o null/undefined)
    if (verification && verification.tablesFound && verification.tablesMissing) {
      saveVerification(moduleId, verification, logs);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [verification]);

  // -----------------------------------------------------------
  // VERIFICA��O MANUAL APENAS
  // -----------------------------------------------------------
  // 
  // A verifica��o autom�tica foi REMOVIDA para:
  // 1. Evitar mistura de logs entre m�dulos
  // 2. Dar controle total ao usu�rio
  // 3. Reduzir requisi��es desnecess�rias ao Supabase
  //
  // O usu�rio deve clicar em "Verificar" para iniciar
  // -----------------------------------------------------------
  
  // RESETAR COMPLETAMENTE ao trocar de m�dulo
  useEffect(() => {
    console.log('\n+-------------------------------------------------------+');
    console.log(`�  TROCAR M�DULO: ${moduleId}                          `);
    console.log('+-------------------------------------------------------+');
    console.log(`[MODULE] ?? M�dulo alterado para: ${moduleId} (${moduleName})`);
    console.log(`[MODULE] ??? RESETANDO estado do m�dulo anterior...\n`);
    
    // 1. LIMPAR TUDO primeiro
    console.log('[MODULE] 1?? Limpando estado...');
    setVerification(null);
    setLogs([]);
    setMigrations(databaseConfig.migrations.map(m => ({
      id: m.id,
      name: m.name,
      description: m.description,
      category: m.category,
      status: 'pending' as const
    })));
    setCurrentStep(0);
    setIsRunning(false);
    console.log('[MODULE] ? Estado limpo\n');
    
    // 2. Depois carregar cache do m�dulo ATUAL (se existir)
    console.log(`[MODULE] 2?? Buscando cache de: ${moduleId}...`);
    const storageKey = getVerificationStorageKey(moduleId);
    console.log(`[MODULE]    Storage Key: ${storageKey}`);
    
    const cached = loadSavedVerification(moduleId);
    if (cached) {
      console.log(`[CACHE] ? CACHE ENCONTRADO para ${moduleId}!`);
      console.log(`  ? Logs carregados: ${cached.logs?.length || 0}`);
      console.log(`  ? Verifica��o carregada:`, cached.verification);
      
      // -----------------------------------------------------------
      // BUG FIX: cached.verification pode conter {verification, logs}
      // duplicado devido a bug anterior no c�digo
      // -----------------------------------------------------------
      
      let finalVerification = cached.verification;
      let finalLogs = cached.logs || [];
      
      // Se cached.verification tem outro campo 'verification' dentro = duplicado!
      if (cached.verification && 'verification' in cached.verification) {
        console.warn(`[CACHE] ?? Estrutura duplicada detectada! Corrigindo...`);
        const inner = (cached.verification as unknown).verification;
        finalVerification = inner;
        finalLogs = (cached.verification as unknown).logs || cached.logs || [];
      }
      
      console.log(`  ? Tabelas encontradas:`, finalVerification?.tablesFound);
      console.log(`  ? Tabelas faltando:`, finalVerification?.tablesMissing);
      console.log(`  ? Logs finais:`, finalLogs?.length);
      
      if (finalVerification && typeof finalVerification === 'object') {
        console.log(`\n[MODULE] 3?? Aplicando cache ao estado...`);
        setVerification(finalVerification);
        setLogs(finalLogs);
        
        console.log(`[MODULE] ? Estado RESTAURADO!`);
        console.log(`  ? verification.tablesFound:`, finalVerification.tablesFound);
        console.log(`  ? logs.length:`, finalLogs.length);
      } else {
        console.error(`[CACHE] ? Estrutura inv�lida mesmo ap�s corre��o!`, {cached, finalVerification});
      }
    } else {
      console.log(`[CACHE] ?? SEM CACHE para ${moduleId}`);
      console.log(`[CACHE]    Estado ficar� vazio at� clicar em "Verificar"`);
    }
    
    console.log(`\n[MODULE] ? Troca de m�dulo completa - ${moduleId} isolado\n`);
    
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moduleId]);

  const verify = useCallback(async (): Promise<ModuleVerificationResult> => {
    console.log('\n-------------------------------------------------------');
    console.log(`[VERIFY] ?? NOVA VERIFICA��O: ${moduleName}`);
    console.log('-------------------------------------------------------');
    console.log(`[VERIFY] ?? ModuleID: ${moduleId}`);
    console.log(`[VERIFY] ?? Tabelas esperadas (${databaseConfig.tables?.length || 0}):`, databaseConfig.tables);
    console.log(`[VERIFY] ?? IGNORANDO CACHE - Consultando Supabase diretamente`);
    console.log('-------------------------------------------------------\n');
    
    // RESETAR COMPLETAMENTE antes de nova verifica��o
    setLogs([]);
    setVerification(null);
    setIsRunning(true);
    
    addLog('info', `?? Verificando instala��o do m�dulo ${moduleName}...`);

    try {
      const expectedTables = databaseConfig.tables || [];
      
      if (expectedTables.length === 0) {
        console.error(`[VERIFY] ? ERRO: databaseConfig.tables est� vazio!`);
        addLog('error', '? Configura��o inv�lida: sem tabelas definidas');
        throw new Error('databaseConfig.tables est� vazio');
      }
      const tablesFound: string[] = [];
      const tablesMissing: string[] = [];
      const tablesWithIssues: Array<{ table: string; missingColumns: string[] }> = [];

      console.log(`[VERIFY] ?? Verificando ${expectedTables.length} tabelas:`, expectedTables);

      // VERIFICA��O ULTRA-RIGOROSA: Consultar information_schema diretamente
      // Este m�todo � 100% confi�vel pois consulta o cat�logo do PostgreSQL
      console.log(`[VERIFY] ?? Usando information_schema para verifica��o rigorosa...`);
      
      try {
        // Consultar TODAS as tabelas de uma vez usando PostgreSQL information_schema
        const tableListStr = expectedTables.map(t => `'${t}'`).join(',');
        
        const { data: schemaData, error: schemaError } = await supabase.rpc('exec_sql', {
          sql: `
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public' 
              AND table_name IN (${tableListStr})
            ORDER BY table_name;
          `
        });

        if (schemaError) {
          // Se exec_sql n�o existe, fallback para m�todo antigo
          console.warn(`[VERIFY] ?? RPC exec_sql n�o dispon�vel, usando m�todo alternativo`);
          console.warn(`[VERIFY] ?? Para verifica��o mais confi�vel, instale: supabase/migrations/000_exec_sql_function.sql`);
          addLog('warning', '?? Fun��o exec_sql n�o encontrada, usando verifica��o alternativa...');
          addLog('info', '?? Para verifica��o 100% confi�vel, instale a fun��o exec_sql (ver documenta��o)');
          
          // FALLBACK: Verificar cada tabela individualmente
          for (const tableName of expectedTables) {
            console.log(`[VERIFY] ?? Verificando tabela: ${tableName}...`);
            
            try {
              const { error, count } = await supabase
                .from(tableName)
                .select('*', { count: 'exact', head: true });

              if (error) {
                console.error(`[VERIFY] ? Tabela ${tableName} - ERRO:`, error);
                
                // Diferenciar tipos de erro
                const errorCode = error.code || '';
                const errorMsg = error.message || '';
                
                if (errorMsg.includes('does not exist') || errorCode === '42P01' || errorCode === 'PGRST204') {
                  // Tabela realmente n�o existe
                  console.error(`[VERIFY] ?? ${tableName} - N�O EXISTE (c�digo: ${errorCode})`);
                  tablesMissing.push(tableName);
                  addLog('warning', `?? ${tableName} - n�o encontrada no banco`);
                } else if (errorMsg.includes('permission denied') || errorCode === '42501' || errorCode === 'PGRST301') {
                  // Problema de permiss�o ou RLS
                  console.error(`[VERIFY] ?? ${tableName} - SEM PERMISS�O (RLS ou GRANTS) - c�digo: ${errorCode}`);
                  tablesMissing.push(tableName);
                  addLog('error', `? ${tableName} - sem permiss�o (RLS/GRANTS) - c�digo: ${errorCode}`);
                } else {
                  // Outro erro
                  console.error(`[VERIFY] ? ${tableName} - ERRO DESCONHECIDO: ${errorMsg} (c�digo: ${errorCode})`);
                  tablesMissing.push(tableName);
                  addLog('error', `? ${tableName} - erro: ${errorMsg.substring(0, 50)}`);
                }
              } else {
                console.log(`[VERIFY] ? Tabela ${tableName} - EXISTE (${count ?? 0} registros)`);
                tablesFound.push(tableName);
                addLog('success', `? ${tableName} - OK`);
              }
            } catch (err: unknown) {
              console.error(`[VERIFY] ? Exception ao verificar ${tableName}:`, err);
              tablesMissing.push(tableName);
              addLog('error', `? ${tableName} - exception: ${err.message || 'desconhecido'}`);
            }
          }
        } else {
          // exec_sql funcionou - processar resultado
          console.log(`[VERIFY] ?? Resultado BRUTO do information_schema:`, JSON.stringify(schemaData, null, 2));
          
          let existingTables: string[] = [];
          
          // Tentar extrair lista de tabelas de v�rios formatos poss�veis
          if (schemaData && typeof schemaData === 'object') {
            // Formato 1: {success: true, data: [{table_name: 'x'}, ...]}
            if ('success' in schemaData && 'data' in schemaData) {
              if (!schemaData.success) {
                throw new Error((schemaData as unknown).error || 'Erro ao consultar information_schema');
              }
              const dataArray = (schemaData as unknown).data;
              if (Array.isArray(dataArray)) {
                existingTables = dataArray.map((row: unknown) => row.table_name).filter(Boolean);
              } else if (dataArray === null) {
                // data: null significa query executou mas sem resultados
                console.warn(`[VERIFY] ?? exec_sql retornou data: null (nenhuma tabela encontrada)`);
                existingTables = [];
              }
            }
            // Formato 2: {success: true} sem data (query executou mas sem SELECT)
            else if ('success' in schemaData && !('data' in schemaData)) {
              console.warn(`[VERIFY] ?? exec_sql retornou success:true mas SEM campo data`);
              console.warn(`[VERIFY] ?? Usando fallback: verifica��o individual por tabela`);
              addLog('info', `?? exec_sql incompleto - usando verifica��o individual...`);
              // For�ar fallback
              throw new Error('FALLBACK');
            }
            // Formato 3: Direto array [{table_name: 'x'}, ...]
            else if (Array.isArray(schemaData)) {
              existingTables = schemaData.map((row: unknown) => row.table_name).filter(Boolean);
            }
          }
          
          console.log(`[VERIFY] ?? Tabelas extra�das do information_schema:`, existingTables);
          console.log(`[VERIFY] ?? Total encontrado: ${existingTables.length}/${expectedTables.length}`);
          
          if (existingTables.length === 0) {
            console.warn(`[VERIFY] ?? information_schema retornou vazio - usando fallback autom�tico`);
            addLog('info', `?? Usando verifica��o individual de tabelas...`);
            
            // For�ar fallback para ter certeza
            throw new Error('FALLBACK'); // C�digo especial para fallback
          }
          
          for (const tableName of expectedTables) {
            if (existingTables.includes(tableName)) {
              console.log(`[VERIFY] ? Tabela ${tableName} - CONFIRMADA no information_schema`);
              tablesFound.push(tableName);
              addLog('success', `? ${tableName} - OK`);
            } else {
              console.error(`[VERIFY] ? Tabela ${tableName} - N�O EXISTE no information_schema`);
              tablesMissing.push(tableName);
              addLog('warning', `?? ${tableName} - n�o encontrada`);
            }
          }
        }
      } catch (err: unknown) {
        // Se for erro de FALLBACK intencional, n�o mostrar como erro
        if (err.message === 'FALLBACK') {
          console.log(`[VERIFY] ?? Usando fallback autom�tico (exec_sql incompleto)`);
          // J� logou mensagem info acima
        } else {
          console.error(`[VERIFY] ? Erro ao consultar information_schema:`, err);
          addLog('warning', `?? Verifica��o via information_schema falhou: ${err.message}`);
          addLog('info', '?? Usando verifica��o individual como fallback...');
        }
        
        // FALLBACK FINAL: Verificar cada tabela individualmente COM RIGOR
        
        for (const tableName of expectedTables) {
          console.log(`[VERIFY FALLBACK] ?? Verificando ${tableName}...`);
          
          try {
            // Verifica��o rigorosa: fazer SELECT real e verificar response completo
            const response = await supabase
              .from(tableName)
              .select('*', { count: 'exact', head: true });

            const { error, count, status, statusText, data } = response;
            
            console.log(`[VERIFY FALLBACK] ?? ${tableName} - RESPONSE COMPLETO:`, {
              hasError: !!error,
              errorCode: error?.code,
              errorMessage: error?.message,
              errorDetails: error?.details,
              errorHint: error?.hint,
              status,
              statusText,
              count,
              data
            });

            // -----------------------------------------------------------
            // VERIFICA��O ULTRA-RIGOROSA (Fix do Bug do Supabase Client)
            // -----------------------------------------------------------
            // 
            // BUG: Supabase client transforma HTTP 404 em 204 com error: null
            // quando usa head: true
            // 
            // SOLU��O: Verificar count + status combinados
            // -----------------------------------------------------------
            
            let tableExists = false;
            let errorReason = '';

            // CASO 1: count � null E status � 204 = TABELA N�O EXISTE
            // (Supabase transformou 404 em 204)
            if (count === null && status === 204) {
              console.error(`[VERIFY FALLBACK] ? ${tableName} - N�O EXISTE (count: null, status: 204)`);
              errorReason = 'tabela n�o existe (404?204)';
              tableExists = false;
            }
            // CASO 2: Tem error expl�cito
            else if (error) {
              console.error(`[VERIFY FALLBACK] ? ${tableName} - ERRO:`, error);
              errorReason = error.code || error.message || 'erro';
              tableExists = false;
            }
            // CASO 3: Status HTTP 4xx/5xx
            else if (status && status >= 400) {
              console.error(`[VERIFY FALLBACK] ? ${tableName} - HTTP ${status}`);
              errorReason = `HTTP ${status}`;
              tableExists = false;
            }
            // CASO 4: count !== null OU status 200 = TABELA EXISTE
            else if (count !== null || status === 200) {
              console.log(`[VERIFY FALLBACK] ? ${tableName} - EXISTE (count: ${count ?? 0}, HTTP ${status})`);
              tableExists = true;
            }
            // CASO 5: Situa��o indefinida (ser conservador)
            else {
              console.warn(`[VERIFY FALLBACK] ?? ${tableName} - SITUA��O INDEFINIDA`, {count, status, error});
              errorReason = 'indefinido';
              tableExists = false;
            }

            // Adicionar ao resultado
            if (tableExists) {
              tablesFound.push(tableName);
              addLog('success', `? ${tableName} - OK`);
            } else {
              tablesMissing.push(tableName);
              addLog('warning', `?? ${tableName} - n�o encontrada (${errorReason})`);
            }
          } catch (e: unknown) {
            console.error(`[VERIFY FALLBACK] ? ${tableName} - EXCEPTION:`, e);
            tablesMissing.push(tableName);
            addLog('warning', `?? ${tableName} - n�o encontrada (exception)`);
          }
        }
      }

      // -----------------------------------------------------------
      // VERIFICA��O COMPLETA (se configurado no databaseConfig)
      // -----------------------------------------------------------
      
      let rlsStatus, indexesStatus, triggersStatus, functionsStatus, typesStatus, grantsStatus;
      
      // Obter configura��o de verifica��o (se existir)
      const verificationConfig = (databaseConfig as unknown).verification;
      
      console.log(`[VERIFY] ?? Verifica��o Completa Configurada?`, !!verificationConfig);
      if (verificationConfig) {
        console.log(`[VERIFY] ?? Config de verifica��o:`, {
          types: verificationConfig.types?.length || 0,
          functions: verificationConfig.functions?.length || 0,
          indexes: verificationConfig.indexes?.length || 0,
          triggers: verificationConfig.triggers?.length || 0,
          rlsRequired: verificationConfig.rlsRequired?.length || 0,
          policies: verificationConfig.policies?.length || 0,
          grants: verificationConfig.grants?.length || 0
        });
      }
      
      if (verificationConfig && tablesFound.length > 0) {
        addLog('info', '');
        addLog('info', '?? Executando verifica��o completa...');
        
        // 1. Verificar RLS e Policies
        if (verificationConfig.rlsRequired || verificationConfig.policies) {
          console.log('[VERIFY] ?? Verificando RLS e Policies...');
          addLog('info', '?? Verificando RLS e Policies...');
          
          const rls = await verifyRLS(verificationConfig.rlsRequired || tablesFound);
          const policies = verificationConfig.policies ? 
            await verifyPolicies(verificationConfig.policies) : 
            { policiesFound: [], policiesMissing: [] };
          
          rlsStatus = {
            tablesWithRLS: rls.tablesWithRLS,
            tablesWithoutRLS: rls.tablesWithoutRLS,
            policiesFound: policies.policiesFound,
            policiesMissing: policies.policiesMissing
          };
          
          addLog('success', `  ? RLS: ${rls.tablesWithRLS.length}/${verificationConfig.rlsRequired?.length || 0} tabelas`);
          if (rls.tablesWithoutRLS.length > 0) {
            addLog('warning', `  ?? Sem RLS: ${rls.tablesWithoutRLS.join(', ')}`);
          }
        }
        
        // 2. Verificar �ndices
        if (verificationConfig.indexes && verificationConfig.indexes.length > 0) {
          console.log('[VERIFY] ?? Verificando �ndices...');
          addLog('info', '?? Verificando �ndices...');
          
          const indexes = await verifyIndexes(verificationConfig.indexes);
          indexesStatus = indexes;
          
          addLog('success', `  ? �ndices: ${indexes.indexesFound.length}/${verificationConfig.indexes.length}`);
          if (indexes.indexesMissing.length > 0) {
            addLog('warning', `  ?? Faltando: ${indexes.indexesMissing.map(i => `${i.table}.${i.name}`).join(', ')}`);
          }
        }
        
        // 3. Verificar Triggers
        if (verificationConfig.triggers && verificationConfig.triggers.length > 0) {
          console.log('[VERIFY] ? Verificando Triggers...');
          addLog('info', '? Verificando Triggers...');
          
          const triggers = await verifyTriggers(verificationConfig.triggers);
          triggersStatus = triggers;
          
          addLog('success', `  ? Triggers: ${triggers.triggersFound.length}/${verificationConfig.triggers.length}`);
          if (triggers.triggersMissing.length > 0) {
            addLog('warning', `  ?? Faltando: ${triggers.triggersMissing.map(t => `${t.table}.${t.name}`).join(', ')}`);
          }
        }
        
        // 4. Verificar Fun��es
        if (verificationConfig.functions && verificationConfig.functions.length > 0) {
          console.log('[VERIFY] ?? Verificando Fun��es PostgreSQL...');
          addLog('info', '?? Verificando Fun��es PostgreSQL...');
          
          const functions = await verifyFunctions(verificationConfig.functions);
          functionsStatus = functions;
          
          addLog('success', `  ? Fun��es: ${functions.functionsFound.length}/${verificationConfig.functions.length}`);
          if (functions.functionsMissing.length > 0) {
            addLog('warning', `  ?? Faltando: ${functions.functionsMissing.join(', ')}`);
          }
        }
        
        // 5. Verificar Types/ENUMs
        if (verificationConfig.types && verificationConfig.types.length > 0) {
          console.log('[VERIFY] ?? Verificando ENUMs e Types...');
          addLog('info', '?? Verificando ENUMs e Types...');
          
          const types = await verifyTypes(verificationConfig.types);
          typesStatus = types;
          
          addLog('success', `  ? Types: ${types.typesFound.length}/${verificationConfig.types.length}`);
          if (types.typesMissing.length > 0) {
            addLog('warning', `  ?? Faltando: ${types.typesMissing.join(', ')}`);
          }
        }
        
        // 6. Verificar Grants
        if (verificationConfig.grants && verificationConfig.grants.length > 0) {
          console.log('[VERIFY] ?? Verificando Grants/Permiss�es...');
          addLog('info', '?? Verificando Grants/Permiss�es...');
          
          const grants = await verifyGrants(verificationConfig.grants);
          grantsStatus = grants;
          
          addLog('success', `  ? Grants OK: ${grants.tablesWithGrants.length} tabelas`);
          if (grants.missingPrivileges.length > 0) {
            addLog('warning', `  ?? Permiss�es faltando: ${grants.missingPrivileges.length}`);
          }
        }
        
        addLog('info', '');
      }

      // Determinar se est� completamente instalado
      const allVerificationsPass = (
        tablesMissing.length === 0 &&
        tablesWithIssues.length === 0 &&
        (!rlsStatus || rlsStatus.tablesWithoutRLS.length === 0) &&
        (!indexesStatus || indexesStatus.indexesMissing.length === 0) &&
        (!triggersStatus || triggersStatus.triggersMissing.length === 0) &&
        (!functionsStatus || functionsStatus.functionsMissing.length === 0) &&
        (!typesStatus || typesStatus.typesMissing.length === 0) &&
        (!grantsStatus || grantsStatus.missingPrivileges.length === 0)
      );

      const result: ModuleVerificationResult = {
        isInstalled: allVerificationsPass,
        tablesFound,
        tablesMissing,
        tablesWithIssues,
        rlsStatus,
        indexesStatus,
        triggersStatus,
        functionsStatus,
        typesStatus,
        grantsStatus
      };

      console.log(`\n[VERIFY] ?? RESULTADO FINAL DO M�DULO ${moduleId}:`);
      console.log(`  isInstalled:`, allVerificationsPass);
      console.log(`  tablesFound (${tablesFound.length}):`, tablesFound);
      console.log(`  tablesMissing (${tablesMissing.length}):`, tablesMissing);
      console.log(`  tablesWithIssues (${tablesWithIssues.length}):`, tablesWithIssues);
      if (rlsStatus) console.log(`  RLS sem configurar:`, rlsStatus.tablesWithoutRLS);
      if (indexesStatus) console.log(`  �ndices faltando:`, indexesStatus.indexesMissing);
      if (triggersStatus) console.log(`  Triggers faltando:`, triggersStatus.triggersMissing);
      if (functionsStatus) console.log(`  Fun��es faltando:`, functionsStatus.functionsMissing);
      if (typesStatus) console.log(`  Types faltando:`, typesStatus.typesMissing);
      if (grantsStatus) console.log(`  Grants faltando:`, grantsStatus.missingPrivileges.length);
      console.log(`[VERIFY] ${allVerificationsPass ? '? INSTALADO COMPLETO' : '? INSTALA��O INCOMPLETA'}\n`);

      setVerification(result);
      setIsRunning(false);

      if (allVerificationsPass) {
        addLog('success', '');
        addLog('success', `? ${moduleName} INSTALADO COMPLETAMENTE!`);
        addLog('success', `   Todas as verifica��es passaram!`);
      } else {
        addLog('warning', '');
        addLog('warning', `?? ${moduleName} com instala��o INCOMPLETA`);
        addLog('info', `   Tabelas: ${tablesFound.length}/${expectedTables.length}`);
        if (rlsStatus && rlsStatus.tablesWithoutRLS.length > 0) {
          addLog('warning', `   RLS faltando em: ${rlsStatus.tablesWithoutRLS.length} tabela(s)`);
        }
        if (indexesStatus && indexesStatus.indexesMissing.length > 0) {
          addLog('warning', `   �ndices faltando: ${indexesStatus.indexesMissing.length}`);
        }
        if (triggersStatus && triggersStatus.triggersMissing.length > 0) {
          addLog('warning', `   Triggers faltando: ${triggersStatus.triggersMissing.length}`);
        }
        if (functionsStatus && functionsStatus.functionsMissing.length > 0) {
          addLog('warning', `   Fun��es faltando: ${functionsStatus.functionsMissing.length}`);
        }
        if (typesStatus && typesStatus.typesMissing.length > 0) {
          addLog('warning', `   Types faltando: ${typesStatus.typesMissing.length}`);
        }
        if (grantsStatus && grantsStatus.missingPrivileges.length > 0) {
          addLog('warning', `   Grants faltando: ${grantsStatus.missingPrivileges.length}`);
        }
      }

      return result;
    } catch (error: unknown) {
      console.error(`[VERIFY] ? ERRO CR�TICO na verifica��o:`, error);
      addLog('error', `? Erro na verifica��o: ${error.message}`);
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

  // Validar pr�-requisitos antes de instalar
  const validatePrerequisites = useCallback(async (dependencies: string[]): Promise<boolean> => {
    if (!dependencies || dependencies.length === 0) {
      return true; // Sem depend�ncias = OK
    }

    console.log(`[PREREQ] ?? Validando ${dependencies.length} pr�-requisito(s)...`);
    addLog('info', `?? Validando pr�-requisitos (${dependencies.length})...`);

    const missingDeps: string[] = [];

    for (const depId of dependencies) {
      // Verificar se depend�ncia est� no cache como instalada
      const depCache = loadSavedVerification(depId);
      
      if (depCache && depCache.verification.isInstalled) {
        console.log(`[PREREQ] ? ${depId} - OK (instalado)`);
        addLog('success', `  ? ${depId} - instalado`);
      } else {
        console.error(`[PREREQ] ? ${depId} - N�O instalado`);
        addLog('error', `  ? ${depId} - n�o instalado`);
        missingDeps.push(depId);
      }
    }

    if (missingDeps.length > 0) {
      addLog('error', '');
      addLog('error', '?? PR�-REQUISITOS N�O ATENDIDOS!');
      addLog('error', `? Instale primeiro: ${missingDeps.join(', ')}`);
      addLog('info', '');
      return false;
    }

    addLog('success', '? Todos os pr�-requisitos atendidos!');
    addLog('info', '');
    return true;
  }, [addLog]);

  // Instalar m�dulo automaticamente
  const install = useCallback(async (dependencies: string[] = []): Promise<void> => {
    console.log(`[INSTALL] ?? Iniciando instala��o autom�tica de ${moduleName}`);
    
    // LIMPAR LOGS anteriores
    setLogs([]);
    
    addLog('info', `?? Iniciando instala��o do ${moduleName}...`);
    addLog('info', '');

    // Validar pr�-requisitos PRIMEIRO
    if (dependencies.length > 0) {
      const prereqOk = await validatePrerequisites(dependencies);
      if (!prereqOk) {
        addLog('error', '? Instala��o CANCELADA - pr�-requisitos n�o atendidos');
        return; // Parar instala��o
      }
    }

    setIsRunning(true);

    try {
      const totalMigrations = databaseConfig.migrations.length;
      
      for (let i = 0; i < databaseConfig.migrations.length; i++) {
        const migration = databaseConfig.migrations[i];
        const migrationNum = i + 1;
        
        console.log(`[INSTALL] ?? [${migrationNum}/${totalMigrations}] Executando migration ${migration.id}: ${migration.name}`);
        addLog('info', `\n?? [${migrationNum}/${totalMigrations}] Migration ${migration.id}: ${migration.name}`);
        addLog('info', `   ${migration.description}`);
        
        setCurrentStep(i);
        
        // Atualizar status da migration
        setMigrations(prev => prev.map(m => 
          m.id === migration.id ? { ...m, status: 'running' as const } : m
        ));

        try {
          // Executar via exec_sql
          const { data, error } = await supabase.rpc('exec_sql', {
            sql: migration.sqlContent
          });

          if (error) {
            throw new Error(`Erro RPC: ${error.message}`);
          }

          if (data && typeof data === 'object' && 'success' in data) {
            if (!data.success) {
              throw new Error((data as unknown).error || 'Erro ao executar migration');
            }
          }

          // Sucesso!
          console.log(`[INSTALL] ? Migration ${migration.id} executada com sucesso!`);
          addLog('success', `   ? Migration ${migration.id} executada com sucesso!`);
          
          setMigrations(prev => prev.map(m => 
            m.id === migration.id ? { ...m, status: 'success' as const } : m
          ));

        } catch (migError: unknown) {
          console.error(`[INSTALL] ? Erro na migration ${migration.id}:`, migError);
          addLog('error', `   ? Erro: ${migError.message}`);
          
          setMigrations(prev => prev.map(m => 
            m.id === migration.id ? { ...m, status: 'error' as const, error: migError.message } : m
          ));
          
          // Verificar se � erro de fun��o inexistente
          if (migError.message && migError.message.includes('exec_sql')) {
            addLog('error', '');
            addLog('error', '?? FUN��O exec_sql N�O ENCONTRADA!');
            addLog('info', '?? Instale a fun��o executando: CORRIGIR_EXEC_SQL.sql');
            addLog('info', '?? Arquivo: supabase/migrations/000_exec_sql_function.sql');
          }
          
          throw migError; // Parar instala��o
        }

        // Delay entre migrations
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      // Instala��o completa!
      addLog('success', '');
      addLog('success', '---------------------------------------');
      addLog('success', `?? ${moduleName} INSTALADO COM SUCESSO!`);
      addLog('success', '---------------------------------------');
      
      // Re-verificar automaticamente
      addLog('info', '');
      addLog('info', '?? Re-verificando instala��o...');
      await new Promise(resolve => setTimeout(resolve, 1000));
      await verify();

    } catch (error: unknown) {
      console.error(`[INSTALL] ? Instala��o falhou:`, error);
      addLog('error', `\n? Instala��o falhou: ${error.message}`);
    } finally {
      setIsRunning(false);
    }
  }, [moduleName, databaseConfig, addLog, verify]);

  return {
    migrations,
    currentStep,
    logs,
    isRunning,
    verification,
    verify,
    clearLogs,
    install, // ? NOVO!
    moduleId,
    moduleName,
    databaseConfig
  };
}



