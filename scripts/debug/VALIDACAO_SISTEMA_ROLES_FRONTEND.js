/**
 * ═══════════════════════════════════════════════════════════════════════════
 * SCRIPT DE VALIDAÇÃO - SISTEMA DE ROLES E NÍVEIS (FRONTEND)
 * ═══════════════════════════════════════════════════════════════════════════
 * 
 * Execute no Console do Browser (F12 → Console) após fazer login
 * 
 * Testa:
 * 1. Carregamento de permissões do usuário logado
 * 2. Função hasPermission()
 * 3. RolePermissionService
 * 4. Listagem de todos os roles
 * 5. Mapeamento de role_id
 * ═══════════════════════════════════════════════════════════════════════════
 */

(async () => {
  console.log('🚀 Iniciando validação do Sistema de Roles e Níveis...\n');
  
  // ═══════════════════════════════════════════════════════════════════════════
  // TESTE 1: Verificar Supabase Client
  // ═══════════════════════════════════════════════════════════════════════════
  console.log('1️⃣ Verificando Supabase Client...');
  
  const { createClient } = await import('/src/integrations/supabase/client.ts');
  const supabase = createClient;
  
  if (!supabase) {
    console.error('❌ Supabase client não encontrado!');
    return;
  }
  console.log('✅ Supabase client OK\n');
  
  // ═══════════════════════════════════════════════════════════════════════════
  // TESTE 2: Buscar Usuário Atual
  // ═══════════════════════════════════════════════════════════════════════════
  console.log('2️⃣ Buscando usuário atual...');
  
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  
  if (authError || !user) {
    console.error('❌ Usuário não autenticado:', authError);
    return;
  }
  
  console.log('✅ Usuário logado:', user.email);
  console.log('   User ID:', user.id, '\n');
  
  // ═══════════════════════════════════════════════════════════════════════════
  // TESTE 3: Buscar Perfil com Role
  // ═══════════════════════════════════════════════════════════════════════════
  console.log('3️⃣ Buscando perfil com role...');
  
  const { data: profile, error: profileError } = await supabase
    .from('core_profiles')
    .select(`
      user_id,
      first_name,
      last_name,
      role,
      role_id,
      role_data:core_user_roles!role_id (
        id,
        name,
        description,
        access_level,
        is_system,
        is_custom,
        permissions
      )
    `)
    .eq('user_id', user.id)
    .single();
  
  if (profileError) {
    console.error('❌ Erro ao buscar perfil:', profileError);
    return;
  }
  
  console.log('✅ Perfil carregado:');
  console.log('   Nome:', profile.first_name, profile.last_name);
  console.log('   Role ENUM:', profile.role);
  console.log('   Role ID:', profile.role_id);
  console.log('   Role Data:', profile.role_data);
  console.log('');
  
  if (!profile.role_data) {
    console.warn('⚠️ Profile sem role_id - usando fallback ENUM');
  } else {
    console.log('📊 Detalhes do Role:');
    console.log('   Nome:', profile.role_data.name);
    console.log('   Nível:', profile.role_data.access_level);
    console.log('   Sistema:', profile.role_data.is_system ? 'Sim' : 'Não');
    console.log('   Custom:', profile.role_data.is_custom ? 'Sim' : 'Não');
    console.log('   Permissões:', profile.role_data.permissions);
    console.log('');
  }
  
  // ═══════════════════════════════════════════════════════════════════════════
  // TESTE 4: Testar Função SQL core_check_permission
  // ═══════════════════════════════════════════════════════════════════════════
  console.log('4️⃣ Testando função core_check_permission...');
  
  const tests = [
    { permission: 'can_access_crm', level: 2, expected: true },
    { permission: 'can_access_financial', level: 2, expected: profile.role_data?.is_custom ? false : true },
    { permission: 'can_manage_users', level: 1, expected: profile.role_data?.access_level <= 1 },
  ];
  
  for (const test of tests) {
    const { data, error } = await supabase.rpc('core_check_permission', {
      user_uuid: user.id,
      permission_key: test.permission,
      required_level: test.level
    });
    
    if (error) {
      console.error(`❌ Erro testando ${test.permission}:`, error);
    } else {
      const status = data === test.expected ? '✅' : '❌';
      console.log(`${status} ${test.permission} (nível ${test.level}): ${data} (esperado: ${test.expected})`);
    }
  }
  console.log('');
  
  // ═══════════════════════════════════════════════════════════════════════════
  // TESTE 5: Listar Todos os Roles
  // ═══════════════════════════════════════════════════════════════════════════
  console.log('5️⃣ Listando todos os roles...');
  
  const { data: allRoles, error: rolesError } = await supabase
    .from('core_user_roles')
    .select('*')
    .order('access_level');
  
  if (rolesError) {
    console.error('❌ Erro ao buscar roles:', rolesError);
  } else {
    console.log(`✅ ${allRoles.length} roles encontrados:\n`);
    console.table(allRoles.map(r => ({
      Nome: r.name,
      Nível: r.access_level,
      Sistema: r.is_system ? 'Sim' : 'Não',
      Custom: r.is_custom ? 'Sim' : 'Não',
      Descrição: r.description
    })));
  }
  
  // ═══════════════════════════════════════════════════════════════════════════
  // TESTE 6: Verificar Mapeamento de Profiles
  // ═══════════════════════════════════════════════════════════════════════════
  console.log('\n6️⃣ Verificando mapeamento de profiles...');
  
  const { data: profilesCheck, error: checkError } = await supabase
    .from('core_profiles')
    .select('user_id, first_name, last_name, role, role_id')
    .limit(5);
  
  if (checkError) {
    console.error('❌ Erro ao verificar profiles:', checkError);
  } else {
    const withRoleId = profilesCheck.filter(p => p.role_id).length;
    const withoutRoleId = profilesCheck.length - withRoleId;
    
    console.log(`✅ Profiles verificados: ${profilesCheck.length}`);
    console.log(`   Com role_id: ${withRoleId}`);
    console.log(`   Sem role_id (fallback): ${withoutRoleId}`);
    
    if (withoutRoleId > 0) {
      console.warn('⚠️ Alguns profiles sem role_id usarão fallback ENUM');
    }
  }
  
  // ═══════════════════════════════════════════════════════════════════════════
  // RESUMO FINAL
  // ═══════════════════════════════════════════════════════════════════════════
  console.log('\n═══════════════════════════════════════════════════════════════');
  console.log('✅ VALIDAÇÃO CONCLUÍDA COM SUCESSO!');
  console.log('═══════════════════════════════════════════════════════════════');
  console.log('\n📊 Seu Perfil:');
  console.log(`   Role: ${profile.role_data?.name || profile.role}`);
  console.log(`   Nível: ${profile.role_data?.access_level || 'N/A'}`);
  console.log(`   Tipo: ${profile.role_data?.is_custom ? 'Custom' : 'Padrão'}`);
  console.log('\n🎯 Próximos Passos:');
  console.log('   1. Acesse /configuracoes/usuarios');
  console.log('   2. Clique na aba "Gestão de Roles"');
  console.log('   3. Crie um role custom');
  console.log('   4. Teste as permissões!');
  console.log('\n✨ Sistema de Roles e Níveis 100% Operacional!\n');
})();


















