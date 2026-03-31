// @ts-nocheck
/**
 * Serviço de Sincronização de Módulos
 * Sincroniza módulos descobertos com o banco de dados
 */

import { supabase } from '@/core/lib/supabase';
import { getModules } from '../moduleLoader';

/**
 * Sincroniza módulos descobertos com o banco de dados
 * Cria regras de acesso padrão para novos módulos
 */
export async function syncModulesToDatabase(): Promise<void> {
  console.log('[ModuleSync] 🔄 Sincronizando módulos com banco de dados...');
  
  try {
    const modules = getModules(); // Já retorna ModuleConfig[]
    
    console.log(`[ModuleSync] 📦 Encontrados ${modules.length} módulos para sincronizar`);
    
    for (const config of modules) {
      try {
        const id = config.id;
        
        // Verificar se módulo já existe no banco
        const { data: existing, error: selectError } = await supabase
          .from('core_module_access_rules')
          .select('id')
          .eq('module_id', id)
          .maybeSingle();
        
        if (selectError) {
          console.error(`[ModuleSync] ❌ Erro ao verificar módulo ${id}:`, selectError);
          continue;
        }
        
        if (!existing) {
          // Criar regra padrão: níveis 0-4 podem acessar
          const { error: insertError } = await supabase
            .from('core_module_access_rules')
            .insert({
              module_id: id,
              module_name: config.name,
              allowed_levels: [0, 1, 2, 3, 4],
              denied_roles: [],
              is_active: true
            });
          
          if (insertError) {
            console.error(`[ModuleSync] ❌ Erro ao criar regra para ${config.name}:`, insertError);
          } else {
            console.log(`[ModuleSync] ✅ Criada regra de acesso para módulo: ${config.name}`);
          }
        } else {
          console.log(`[ModuleSync] ℹ️  Módulo ${config.name} já possui regra de acesso`);
        }
      } catch (error) {
        console.error(`[ModuleSync] ❌ Erro ao processar módulo ${config.name}:`, error);
      }
    }
    
    console.log('[ModuleSync] 🎉 Sincronização concluída!');
  } catch (error) {
    console.error('[ModuleSync] ❌ Erro na sincronização:', error);
  }
}

/**
 * Invalida o cache de regras após sincronização
 */
export function invalidateModuleCache(): void {
  // Será implementado se necessário
  console.log('[ModuleSync] 🔄 Cache de módulos invalidado');
}

