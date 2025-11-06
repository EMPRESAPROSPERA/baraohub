// 
//  TESTE DIRETO - Execute no Console do Navegador (F12)
// 
// Copie e cole este código no console do navegador na página do instalador

(async () => {
  console.log(' Testando exec_sql...\n');
  
  // Importar supabase
  const { supabase } = await import('/src/integrations/supabase/client.ts');
  
  console.log(' Cliente Supabase carregado');
  console.log('   URL:', supabase.supabaseUrl);
  
  // Teste 1: RPC direto
  console.log('\n1 Testando RPC exec_sql:');
  try {
    const result = await supabase.rpc('exec_sql', {
      sql: 'SELECT 1 as numero'
    });
    
    console.log('   Resultado:', result);
    
    if (result.error) {
      console.error('    ERRO:', result.error);
      console.error('      code:', result.error.code);
      console.error('      message:', result.error.message);
      console.error('      details:', result.error.details);
      console.error('      hint:', result.error.hint);
    } else {
      console.log('    SUCESSO:', result.data);
    }
  } catch (e) {
    console.error('    Exception:', e);
  }
  
  // Teste 2: Verificar funções disponíveis
  console.log('\n2 Listando funções exec*:');
  try {
    const { data, error } = await supabase
      .from('pg_proc')
      .select('proname, pg_get_function_arguments(oid)')
      .ilike('proname', 'exec%');
    
    if (error) {
      console.log('   (Não pode listar pg_proc - normal)');
    } else {
      console.log('   Funções encontradas:', data);
    }
  } catch (e) {
    console.log('   (Erro ao listar - esperado)');
  }
  
  console.log('\n');
  console.log(' COPIE TODO O OUTPUT ACIMA E ME ENVIE!');
  console.log('\n');
})();
