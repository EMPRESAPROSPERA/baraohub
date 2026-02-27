/**
 * Helpers para Verificação Completa de Módulos
 * 
 * Funções para verificar TODOS os aspectos de uma migration SQL:
 * - RLS e Policies
 * - Índices  
 * - Triggers
 * - Funções PostgreSQL
 * - ENUMs e Types
 * - Grants
 */

import { supabase } from '@/core/lib/supabase';

// ══════════════════════════════════════════════════════════════════════════════
// VERIFICAÇÃO DE RLS (Row Level Security)
// ══════════════════════════════════════════════════════════════════════════════

export async function verifyRLS(tables: string[]): Promise<{
  tablesWithRLS: string[];
  tablesWithoutRLS: string[];
}> {
  const tablesWithRLS: string[] = [];
  const tablesWithoutRLS: string[] = [];

  const sql = `
    SELECT 
      tablename,
      rowsecurity as rls_enabled
    FROM pg_tables
    WHERE schemaname = 'public'
      AND tablename IN (${tables.map(t => `'${t}'`).join(',')})
  `;

  try {
    const { data, error } = await supabase.rpc('exec_sql', { sql });

    if (error || !data || !data.success || !data.data) {
      console.warn('[RLS VERIFY] ⚠️ Não foi possível verificar RLS');
      return { tablesWithRLS: [], tablesWithoutRLS: [] };
    }

    const rows = data.data || [];
    
    rows.forEach((row: unknown) => {
      if (row.rls_enabled) {
        tablesWithRLS.push(row.tablename);
      } else {
        tablesWithoutRLS.push(row.tablename);
      }
    });

    return { tablesWithRLS, tablesWithoutRLS };
  } catch (err) {
    console.error('[RLS VERIFY] ❌ Erro:', err);
    return { tablesWithRLS: [], tablesWithoutRLS: [] };
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// VERIFICAÇÃO DE POLICIES
// ══════════════════════════════════════════════════════════════════════════════

export async function verifyPolicies(expectedPolicies: Array<{ table: string; name: string }>): Promise<{
  policiesFound: Array<{ table: string; policy: string }>;
  policiesMissing: Array<{ table: string; expected: string }>;
}> {
  const policiesFound: Array<{ table: string; policy: string }> = [];
  const policiesMissing: Array<{ table: string; expected: string }> = [];

  // Buscar todas as policies das tabelas esperadas
  const tables = [...new Set(expectedPolicies.map(p => p.table))];
  
  const sql = `
    SELECT 
      tablename,
      policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (${tables.map(t => `'${t}'`).join(',')})
  `;

  try {
    const { data, error } = await supabase.rpc('exec_sql', { sql });

    if (error || !data || !data.success) {
      console.warn('[POLICIES VERIFY] ⚠️ Não foi possível verificar policies');
      return { policiesFound: [], policiesMissing: expectedPolicies.map(p => ({ table: p.table, expected: p.name })) };
    }

    const existingPolicies = (data.data || []).map((row: unknown) => ({
      table: row.tablename,
      policy: row.policyname
    }));

    // Verificar cada policy esperada
    expectedPolicies.forEach(expected => {
      const found = existingPolicies.find(
        p => p.table === expected.table && p.policy === expected.name
      );

      if (found) {
        policiesFound.push({ table: expected.table, policy: expected.name });
      } else {
        policiesMissing.push({ table: expected.table, expected: expected.name });
      }
    });

    return { policiesFound, policiesMissing };
  } catch (err) {
    console.error('[POLICIES VERIFY] ❌ Erro:', err);
    return { policiesFound: [], policiesMissing: expectedPolicies.map(p => ({ table: p.table, expected: p.name })) };
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// VERIFICAÇÃO DE ÍNDICES
// ══════════════════════════════════════════════════════════════════════════════

export async function verifyIndexes(expectedIndexes: Array<{ table: string; name: string }>): Promise<{
  indexesFound: Array<{ table: string; name: string }>;
  indexesMissing: Array<{ table: string; name: string }>;
}> {
  const indexesFound: Array<{ table: string; name: string }> = [];
  const indexesMissing: Array<{ table: string; name: string }> = [];

  const tables = [...new Set(expectedIndexes.map(i => i.table))];
  
  const sql = `
    SELECT 
      tablename,
      indexname
    FROM pg_indexes
    WHERE schemaname = 'public'
      AND tablename IN (${tables.map(t => `'${t}'`).join(',')})
  `;

  try {
    const { data, error } = await supabase.rpc('exec_sql', { sql });

    if (error || !data || !data.success) {
      console.warn('[INDEXES VERIFY] ⚠️ Não foi possível verificar índices');
      return { indexesFound: [], indexesMissing: expectedIndexes };
    }

    const existingIndexes = (data.data || []).map((row: unknown) => ({
      table: row.tablename,
      name: row.indexname
    }));

    expectedIndexes.forEach(expected => {
      const found = existingIndexes.find(idx => idx.name === expected.name && idx.table === expected.table);
      if (found) {
        indexesFound.push(expected);
      } else {
        indexesMissing.push(expected);
      }
    });

    return { indexesFound, indexesMissing };
  } catch (err) {
    console.error('[INDEXES VERIFY] ❌ Erro:', err);
    return { indexesFound: [], indexesMissing: expectedIndexes };
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// VERIFICAÇÃO DE TRIGGERS
// ══════════════════════════════════════════════════════════════════════════════

export async function verifyTriggers(expectedTriggers: Array<{ table: string; name: string }>): Promise<{
  triggersFound: Array<{ table: string; name: string }>;
  triggersMissing: Array<{ table: string; name: string }>;
}> {
  const triggersFound: Array<{ table: string; name: string }> = [];
  const triggersMissing: Array<{ table: string; name: string }> = [];

  const tables = [...new Set(expectedTriggers.map(t => t.table))];
  
  const sql = `
    SELECT 
      event_object_table as tablename,
      trigger_name
    FROM information_schema.triggers
    WHERE event_object_schema = 'public'
      AND event_object_table IN (${tables.map(t => `'${t}'`).join(',')})
  `;

  try {
    const { data, error } = await supabase.rpc('exec_sql', { sql });

    if (error || !data || !data.success) {
      console.warn('[TRIGGERS VERIFY] ⚠️ Não foi possível verificar triggers');
      return { triggersFound: [], triggersMissing: expectedTriggers };
    }

    const existingTriggers = (data.data || []).map((row: unknown) => ({
      table: row.tablename,
      name: row.trigger_name
    }));

    expectedTriggers.forEach(expected => {
      const found = existingTriggers.find(trg => trg.name === expected.name && trg.table === expected.table);
      if (found) {
        triggersFound.push(expected);
      } else {
        triggersMissing.push(expected);
      }
    });

    return { triggersFound, triggersMissing };
  } catch (err) {
    console.error('[TRIGGERS VERIFY] ❌ Erro:', err);
    return { triggersFound: [], triggersMissing: expectedTriggers };
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// VERIFICAÇÃO DE FUNÇÕES POSTGRESQL
// ══════════════════════════════════════════════════════════════════════════════

export async function verifyFunctions(expectedFunctions: string[]): Promise<{
  functionsFound: string[];
  functionsMissing: string[];
}> {
  const functionsFound: string[] = [];
  const functionsMissing: string[] = [];

  const sql = `
    SELECT 
      proname as function_name
    FROM pg_proc
    WHERE proname IN (${expectedFunctions.map(f => `'${f}'`).join(',')})
      AND pg_function_is_visible(oid)
  `;

  try {
    const { data, error } = await supabase.rpc('exec_sql', { sql });

    if (error || !data || !data.success) {
      console.warn('[FUNCTIONS VERIFY] ⚠️ Não foi possível verificar funções');
      return { functionsFound: [], functionsMissing: expectedFunctions };
    }

    const existingFunctions = (data.data || []).map((row: unknown) => row.function_name);

    expectedFunctions.forEach(expected => {
      if (existingFunctions.includes(expected)) {
        functionsFound.push(expected);
      } else {
        functionsMissing.push(expected);
      }
    });

    return { functionsFound, functionsMissing };
  } catch (err) {
    console.error('[FUNCTIONS VERIFY] ❌ Erro:', err);
    return { functionsFound: [], functionsMissing: expectedFunctions };
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// VERIFICAÇÃO DE ENUMS E TYPES
// ══════════════════════════════════════════════════════════════════════════════

export async function verifyTypes(expectedTypes: string[]): Promise<{
  typesFound: string[];
  typesMissing: string[];
}> {
  const typesFound: string[] = [];
  const typesMissing: string[] = [];

  const sql = `
    SELECT 
      typname as type_name
    FROM pg_type
    WHERE typname IN (${expectedTypes.map(t => `'${t}'`).join(',')})
      AND typnamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
  `;

  try {
    const { data, error } = await supabase.rpc('exec_sql', { sql });

    if (error || !data || !data.success) {
      console.warn('[TYPES VERIFY] ⚠️ Não foi possível verificar types');
      return { typesFound: [], typesMissing: expectedTypes };
    }

    const existingTypes = (data.data || []).map((row: unknown) => row.type_name);

    expectedTypes.forEach(expected => {
      if (existingTypes.includes(expected)) {
        typesFound.push(expected);
      } else {
        typesMissing.push(expected);
      }
    });

    return { typesFound, typesMissing };
  } catch (err) {
    console.error('[TYPES VERIFY] ❌ Erro:', err);
    return { typesFound: [], typesMissing: expectedTypes };
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// VERIFICAÇÃO DE GRANTS (PERMISSÕES)
// ══════════════════════════════════════════════════════════════════════════════

export async function verifyGrants(expectedGrants: Array<{ table: string; privileges: string[] }>): Promise<{
  tablesWithGrants: string[];
  tablesWithoutGrants: string[];
  missingPrivileges: Array<{ table: string; privilege: string }>;
}> {
  const tablesWithGrants: string[] = [];
  const tablesWithoutGrants: string[] = [];
  const missingPrivileges: Array<{ table: string; privilege: string }> = [];

  const tables = [...new Set(expectedGrants.map(g => g.table))];
  
  const sql = `
    SELECT 
      table_name,
      privilege_type
    FROM information_schema.role_table_grants
    WHERE table_schema = 'public'
      AND table_name IN (${tables.map(t => `'${t}'`).join(',')})
      AND grantee = 'authenticated'
  `;

  try {
    const { data, error } = await supabase.rpc('exec_sql', { sql });

    if (error || !data || !data.success) {
      console.warn('[GRANTS VERIFY] ⚠️ Não foi possível verificar grants');
      return { tablesWithGrants: [], tablesWithoutGrants: tables, missingPrivileges: [] };
    }

    const existingGrants = data.data || [];

    expectedGrants.forEach(expected => {
      const tableGrants = existingGrants.filter((row: unknown) => row.table_name === expected.table);
      const tablePrivileges = tableGrants.map((row: unknown) => row.privilege_type);

      let allGrantsPresent = true;

      expected.privileges.forEach(priv => {
        if (!tablePrivileges.includes(priv)) {
          missingPrivileges.push({ table: expected.table, privilege: priv });
          allGrantsPresent = false;
        }
      });

      if (allGrantsPresent && expected.privileges.length > 0) {
        tablesWithGrants.push(expected.table);
      } else {
        if (!tablesWithoutGrants.includes(expected.table)) {
          tablesWithoutGrants.push(expected.table);
        }
      }
    });

    return { tablesWithGrants, tablesWithoutGrants, missingPrivileges };
  } catch (err) {
    console.error('[GRANTS VERIFY] ❌ Erro:', err);
    return { tablesWithGrants: [], tablesWithoutGrants: tables, missingPrivileges: [] };
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// VERIFICAÇÃO DE TABELAS DO DESIGN SYSTEM
// ══════════════════════════════════════════════════════════════════════════════

export interface DesignSystemVerificationResult {
  table: string;
  exists: boolean;
  hasRLS: boolean;
  rowCount: number;
  error?: string;
}

/**
 * Verifica se todas as tabelas do Design System foram criadas corretamente
 */
export async function verifyDesignSystemTables(): Promise<DesignSystemVerificationResult[]> {
  const tables = [
    'core_hub_design_themes',
    'core_hub_design_tokens',
    'core_hub_design_presets',
    'core_hub_design_components',
    'core_hub_user_theme_preferences',
    'core_hub_design_system_settings',
  ];

  const results: DesignSystemVerificationResult[] = [];

  for (const table of tables) {
    try {
      // Verificar se tabela existe e contar registros
      const { data, error } = await supabase
        .from(table)
        .select('id', { count: 'exact', head: false })
        .limit(1);

      if (error) {
        results.push({
          table,
          exists: false,
          hasRLS: false,
          rowCount: 0,
          error: error.message,
        });
        continue;
      }

      // Verificar RLS
      const { tablesWithRLS } = await verifyRLS([table]);
      const hasRLS = tablesWithRLS.includes(table);

      // Contar total de registros
      const { count } = await supabase
        .from(table)
        .select('*', { count: 'exact', head: true });

      results.push({
        table,
        exists: true,
        hasRLS,
        rowCount: count || 0,
      });
    } catch (err) {
      results.push({
        table,
        exists: false,
        hasRLS: false,
        rowCount: 0,
        error: err instanceof Error ? err.message : 'Erro desconhecido',
      });
    }
  }

  return results;
}

/**
 * Verifica se o Design System está completamente instalado
 */
export async function verifyDesignSystemComplete(): Promise<{
  isComplete: boolean;
  tablesOk: number;
  tablesTotal: number;
  details: DesignSystemVerificationResult[];
}> {
  const details = await verifyDesignSystemTables();
  const tablesTotal = details.length;
  const tablesOk = details.filter(r => r.exists && r.hasRLS).length;
  const isComplete = tablesOk === tablesTotal;

  return {
    isComplete,
    tablesOk,
    tablesTotal,
    details,
  };
}

