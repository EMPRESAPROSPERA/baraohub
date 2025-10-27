// 
// SCRIPT DE VALIDAÇÃO FINAL - Execute no Console (F12)
// 

async function validacaoFinal() {
  const { supabase } = await import('/src/integrations/supabase/client.ts');
  
  console.log('%c', 'color: cyan; font-weight: bold');
  console.log('%c  VALIDAÇÃO FINAL - CORE DATABASE', 'color: cyan; font-weight: bold');
  console.log('%c\n', 'color: cyan; font-weight: bold');
  
  // 1. Testar se admin vê todos os usuários
  console.log('%c1 Testando acesso a TODOS os usuários:', 'color: yellow; font-weight: bold');
  const { data: usuarios, error: erroUsuarios } = await supabase
    .from('core_profiles')
    .select('email, first_name, last_name, role, status')
    .order('email');
  
  if (erroUsuarios) {
    console.error('    ERRO:', erroUsuarios);
  } else {
    console.log(\    SUCCESS! \ usuários encontrados:\);
    usuarios.forEach(u => {
      console.log(\      - \ (\) - \\);
    });
  }
  
  console.log('');
  
  // 2. Testar empresas
  console.log('%c2 Testando empresas:', 'color: yellow; font-weight: bold');
  const { data: empresas, error: erroEmpresas } = await supabase
    .from('core_hub_companies')
    .select('legal_name, code, status');
  
  if (erroEmpresas) {
    console.error('    ERRO:', erroEmpresas);
  } else {
    console.log(\    SUCCESS! \ empresas:\);
    empresas.forEach(e => {
      console.log(\      - \ (\)\);
    });
  }
  
  console.log('');
  
  // 3. Testar logs
  console.log('%c3 Testando audit logs:', 'color: yellow; font-weight: bold');
  const { count: totalLogs } = await supabase
    .from('core_audit_logs')
    .select('*', { count: 'exact', head: true });
  
  console.log(\    SUCCESS! \ logs no sistema\);
  
  console.log('');
  console.log('%c', 'color: cyan; font-weight: bold');
  console.log('%c  VALIDAÇÃO COMPLETA!', 'color: green; font-weight: bold');
  console.log('%c', 'color: cyan; font-weight: bold');
}

// Executar
validacaoFinal();
