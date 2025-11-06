// ============================================================================
// TESTE DIRETO: Por que settings retorna sucesso se não existe?
// ============================================================================
// Execute no Console do Navegador (F12) e me envie TODA a saída
// ============================================================================

(async () => {
  console.clear();
  console.log('═══════════════════════════════════════════════════════');
  console.log('🔍 TESTE ULTRA-RIGOROSO: Tabela settings');
  console.log('═══════════════════════════════════════════════════════\n');

  // Teste 1: HEAD request
  console.log('📋 TESTE 1: HEAD request (usado pelo sistema)');
  console.log('─────────────────────────────────────────────────────');
  
  const response1 = await supabase
    .from('settings')
    .select('*', { count: 'exact', head: true });

  console.log('Resposta COMPLETA:', response1);
  console.log('  error:', response1.error);
  console.log('  count:', response1.count);
  console.log('  status:', response1.status);
  console.log('  statusText:', response1.statusText);
  console.log('  data:', response1.data);
  
  if (response1.error) {
    console.error('  ❌ TEM ERRO!');
    console.error('    Código:', response1.error.code);
    console.error('    Mensagem:', response1.error.message);
    console.error('    Details:', response1.error.details);
  } else {
    console.warn('  ⚠️ SEM ERRO (mas tabela não existe!)');
  }

  // Teste 2: Verificar no Network DevTools
  console.log('\n📋 TESTE 2: SELECT real (não HEAD)');
  console.log('─────────────────────────────────────────────────────');
  
  const response2 = await supabase
    .from('settings')
    .select('*')
    .limit(1);

  console.log('Resposta COMPLETA:', response2);
  console.log('  error:', response2.error);
  console.log('  data:', response2.data);
  console.log('  status:', response2.status);
  
  if (response2.error) {
    console.error('  ❌ TEM ERRO!');
    console.error('    Código:', response2.error.code);
    console.error('    Mensagem:', response2.error.message);
  } else {
    console.warn('  ⚠️ SEM ERRO (mas tabela não existe!)');
  }

  // Teste 3: Verificar NETWORK do navegador
  console.log('\n📋 INSTRUÇÕES ADICIONAIS:');
  console.log('─────────────────────────────────────────────────────');
  console.log('1. Abra aba NETWORK (Rede) no DevTools');
  console.log('2. Execute o código novamente');
  console.log('3. Procure por requisições para /rest/v1/settings');
  console.log('4. Clique na requisição e veja:');
  console.log('   - Status Code (deve ser 404 se não existe)');
  console.log('   - Response (corpo da resposta)');
  console.log('   - Headers');
  console.log('\n5. ME ENVIE:');
  console.log('   - Status Code da requisição');
  console.log('   - Response body');
  console.log('   - Toda saída deste teste acima');

  console.log('\n═══════════════════════════════════════════════════════');
  console.log('🎯 FIM DO TESTE');
  console.log('═══════════════════════════════════════════════════════');
})();

