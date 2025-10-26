// ============================================================================
// TESTE NO CONSOLE DO NAVEGADOR (F12)
// ============================================================================
// 
// Copie e cole TODO este código no Console do navegador
// Depois me envie a saída completa!
// ============================================================================

(async () => {
  console.log('═══════════════════════════════════════════════════════');
  console.log('🔍 DIAGNÓSTICO DE CONEXÃO SUPABASE');
  console.log('═══════════════════════════════════════════════════════\n');

  // 1. Verificar se Supabase client está disponível
  if (typeof supabase === 'undefined') {
    console.error('❌ ERRO: Cliente Supabase não está disponível!');
    console.log('Tente: import { supabase } from "@/integrations/supabase/client"');
    return;
  }

  console.log('✅ Cliente Supabase disponível\n');

  // 2. Verificar configuração do cliente
  console.log('─────────────────────────────────────────────────────');
  console.log('📋 CONFIGURAÇÃO DO CLIENTE SUPABASE');
  console.log('─────────────────────────────────────────────────────');
  
  try {
    // Tentar pegar a URL base
    const url = supabase.supabaseUrl || supabase.url || 'N/A';
    console.log('URL:', url);
  } catch (e) {
    console.log('URL: Não disponível');
  }

  // 3. Testar acesso a profiles
  console.log('\n─────────────────────────────────────────────────────');
  console.log('🔎 TESTE 1: Tabela "profiles"');
  console.log('─────────────────────────────────────────────────────');
  
  try {
    const { data, error, count, status, statusText } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true });

    console.log('Status HTTP:', status || 'N/A');
    console.log('Status Text:', statusText || 'N/A');
    console.log('Count:', count);
    console.log('Data:', data);
    
    if (error) {
      console.error('❌ ERRO:');
      console.error('  Mensagem:', error.message);
      console.error('  Código:', error.code);
      console.error('  Details:', error.details);
      console.error('  Hint:', error.hint);
      console.error('  Objeto completo:', error);
    } else {
      console.log('✅ SUCESSO! Tabela profiles acessível');
    }
  } catch (err) {
    console.error('💀 EXCEPTION:', err);
  }

  // 4. Testar acesso a settings
  console.log('\n─────────────────────────────────────────────────────');
  console.log('🔎 TESTE 2: Tabela "settings"');
  console.log('─────────────────────────────────────────────────────');
  
  try {
    const { data, error, count, status, statusText } = await supabase
      .from('settings')
      .select('*', { count: 'exact', head: true });

    console.log('Status HTTP:', status || 'N/A');
    console.log('Status Text:', statusText || 'N/A');
    console.log('Count:', count);
    console.log('Data:', data);
    
    if (error) {
      console.error('❌ ERRO:');
      console.error('  Mensagem:', error.message);
      console.error('  Código:', error.code);
      console.error('  Details:', error.details);
      console.error('  Hint:', error.hint);
      console.error('  Objeto completo:', error);
    } else {
      console.log('✅ SUCESSO! Tabela settings acessível');
    }
  } catch (err) {
    console.error('💀 EXCEPTION:', err);
  }

  // 5. Testar se exec_sql existe
  console.log('\n─────────────────────────────────────────────────────');
  console.log('🔎 TESTE 3: Função "exec_sql"');
  console.log('─────────────────────────────────────────────────────');
  
  try {
    const { data, error } = await supabase.rpc('exec_sql', {
      sql: "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN ('profiles', 'settings') ORDER BY table_name;"
    });

    if (error) {
      console.error('❌ Função exec_sql NÃO existe ou erro ao executar');
      console.error('  Mensagem:', error.message);
      console.error('  Código:', error.code);
    } else {
      console.log('✅ Função exec_sql EXISTE!');
      console.log('Resultado:', JSON.stringify(data, null, 2));
      
      // Tentar extrair lista de tabelas
      if (data && typeof data === 'object') {
        if ('data' in data && Array.isArray(data.data)) {
          const tabelas = data.data.map(row => row.table_name);
          console.log('📋 Tabelas encontradas via exec_sql:', tabelas);
        } else if (Array.isArray(data)) {
          const tabelas = data.map(row => row.table_name);
          console.log('📋 Tabelas encontradas via exec_sql:', tabelas);
        }
      }
    }
  } catch (err) {
    console.error('💀 EXCEPTION:', err);
  }

  // 6. Verificar usuário autenticado
  console.log('\n─────────────────────────────────────────────────────');
  console.log('👤 TESTE 4: Usuário Autenticado');
  console.log('─────────────────────────────────────────────────────');
  
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    
    if (error) {
      console.error('❌ Erro ao pegar usuário:', error.message);
    } else if (user) {
      console.log('✅ Usuário autenticado:');
      console.log('  ID:', user.id);
      console.log('  Email:', user.email);
      console.log('  Role:', user.role);
    } else {
      console.warn('⚠️ Nenhum usuário autenticado');
    }
  } catch (err) {
    console.error('💀 EXCEPTION:', err);
  }

  // 7. Testar query direta a profiles
  console.log('\n─────────────────────────────────────────────────────');
  console.log('🔎 TESTE 5: SELECT direto em profiles');
  console.log('─────────────────────────────────────────────────────');
  
  try {
    const { data, error, count } = await supabase
      .from('profiles')
      .select('id, email, role', { count: 'exact' })
      .limit(5);

    if (error) {
      console.error('❌ ERRO ao fazer SELECT:');
      console.error('  Mensagem:', error.message);
      console.error('  Código:', error.code);
      console.error('  Details:', error.details);
    } else {
      console.log('✅ SELECT funcionou!');
      console.log('  Total de registros:', count);
      console.log('  Primeiros 5:', data);
    }
  } catch (err) {
    console.error('💀 EXCEPTION:', err);
  }

  console.log('\n═══════════════════════════════════════════════════════');
  console.log('🎯 FIM DO DIAGNÓSTICO');
  console.log('═══════════════════════════════════════════════════════');
  console.log('\n📋 COPIE TODA A SAÍDA ACIMA E ME ENVIE!');
})();

