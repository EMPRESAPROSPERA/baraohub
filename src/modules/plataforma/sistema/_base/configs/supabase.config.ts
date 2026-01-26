/**
 * Configuração Específica - Supabase deste Projeto
 * 
 * Apenas DADOS específicos, toda UI vem do core/settings-system
 * 
 * Suporta DUAL MODE: Lovable (automático) ou Custom (manual)
 */

import { SettingConfig } from '@/core/modules/settings-system';
import { supabase } from '@/integrations/supabase/client';
import { getLovableConfig, isLovableConfigAvailable } from './lovable-loader';

/**
 * Configuração do Supabase DESTE projeto
 * 
 * Usa o sistema genérico do core, apenas define os campos específicos
 */
export const supabaseSettingConfig: SettingConfig = {
  id: 'supabase_database',
  category: 'sistema',
  title: 'Supabase Database',
  description: 'Configurações de conexão com o banco de dados Supabase',
  
  // ✨ NOVO: Suporte a Dual Mode (Lovable + Custom)
  dualMode: {
    mode: 'lovable', // Padrão: usa Lovable
    lovableConfig: getLovableConfig(),
    customConfig: undefined // Será carregado do banco
  },
  
  // Função para carregar config do Lovable
  lovableSource: getLovableConfig,
  
  fields: [
    {
      name: 'url',
      type: 'url',
      label: 'URL do Projeto',
      description: 'Encontre em: Supabase Dashboard → Settings → API',
      placeholder: 'https://seu-projeto.supabase.co',
      required: true
    },
    {
      name: 'project_ref',
      type: 'text',
      label: 'Project Reference',
      description: 'Extraído automaticamente da URL',
      placeholder: 'seu-projeto-ref'
    },
    {
      name: 'anon_key',
      type: 'password',
      label: 'Chave Anônima (anon/public)',
      description: 'Usada no frontend para operações públicas',
      placeholder: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
      required: true
    },
    {
      name: 'service_role_key',
      type: 'password',
      label: 'Chave Service Role',
      description: '⚠️ Esta chave tem acesso total. Use apenas em Edge Functions.',
      placeholder: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
    },
    {
      name: 'enabled',
      type: 'boolean',
      label: 'Conexão Ativa',
      description: 'Ativar/desativar conexão com Supabase',
      defaultValue: true
    }
  ],
  
  // Valores padrão ESPECÍFICOS deste projeto
  defaultValues: {
    url: 'https://apuamoerskotzllteudx.supabase.co',
    project_ref: 'apuamoerskotzllteudx',
    anon_key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFwdWFtb2Vyc2tvdHpsbHRldWR4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTEyMjkwNzIsImV4cCI6MjA2NjgwNTA3Mn0.tPVSBAfBtsahm7drkj3LUDdJY1T-EPBY2ZO8mHNw8ZQ',
    service_role_key: '',
    enabled: true
  },
  
  // Função de teste específica do Supabase
  onTest: async (values) => {
    const results = {
      database: false,
      auth: false,
      storage: false,
      realtime: false
    };

    try {
      // Testar database
      try {
        const { error } = await supabase.from('vw_core_settings').select('id').limit(1);
        results.database = !error;
      } catch {}

      // Testar auth
      try {
        const { data: { user }, error } = await supabase.auth.getUser();
        results.auth = !error && !!user;
      } catch {}

      // Testar storage
      try {
        const { error } = await supabase.storage.listBuckets();
        results.storage = !error;
      } catch {}

      // Testar realtime
      try {
        const channel = supabase.channel('test-connection');
        await channel.subscribe();
        results.realtime = true;
        await supabase.removeChannel(channel);
      } catch {}

      const allPassed = Object.values(results).every(r => r);
      
      return {
        success: allPassed,
        message: allPassed 
          ? 'Todos os serviços conectados!' 
          : 'Alguns serviços falharam',
        details: results
      };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Erro no teste',
        details: results
      };
    }
  }
};

