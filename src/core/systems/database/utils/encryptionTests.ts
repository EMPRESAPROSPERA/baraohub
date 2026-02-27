/**
 * Testes de Criptografia para Credenciais Supabase
 * 
 * Execute este arquivo para testar se a criptografia está funcionando corretamente.
 */

import { 
  decryptCredentials, 
  decryptValue, 
  encryptCredentials, 
  encryptValue,
  getEncryptionKey 
} from './supabaseEncryption';

/**
 * Testa criptografia básica de um valor
 */
export async function testBasicEncryption(): Promise<{
  success: boolean;
  message: string;
  details?: unknown;
}> {
  try {
    const originalValue = 'teste-senha-secreta-123';
    const key = getEncryptionKey();
    
    console.log('[Test] Criptografando valor...');
    const encrypted = await encryptValue(originalValue, key);
    
    if (encrypted === originalValue) {
      return {
        success: false,
        message: 'Erro: Valor não foi criptografado (criptografia pode não estar disponível)',
      };
    }
    
    console.log('[Test] Descriptografando valor...');
    const decrypted = await decryptValue(encrypted, key);
    
    if (decrypted !== originalValue) {
      return {
        success: false,
        message: 'Erro: Valor descriptografado não corresponde ao original',
        details: {
          original: originalValue,
          decrypted,
        },
      };
    }
    
    return {
      success: true,
      message: '✅ Criptografia básica funcionando corretamente!',
      details: {
        originalLength: originalValue.length,
        encryptedLength: encrypted.length,
        encryptionRatio: (encrypted.length / originalValue.length).toFixed(2),
      },
    };
  } catch (error: unknown) {
    return {
      success: false,
      message: `Erro ao testar criptografia: ${error.message}`,
      details: { error },
    };
  }
}

/**
 * Testa criptografia de credenciais completas
 */
export async function testCredentialsEncryption(): Promise<{
  success: boolean;
  message: string;
  details?: unknown;
}> {
  try {
    const testCredentials = {
      service_role_key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test-service-role-key',
      database_password: 'senha-secreta-do-banco-123',
      access_token: 'sb-access-token-test-12345',
    };
    
    console.log('[Test] Criptografando credenciais...');
    const encrypted = await encryptCredentials(testCredentials);
    
    // Verificar se valores foram criptografados
    const wasEncrypted = 
      encrypted.service_role_key !== testCredentials.service_role_key &&
      encrypted.database_password !== testCredentials.database_password &&
      encrypted.access_token !== testCredentials.access_token;
    
    if (!wasEncrypted) {
      return {
        success: false,
        message: 'Aviso: Credenciais não foram criptografadas (Web Crypto API pode não estar disponível)',
      };
    }
    
    console.log('[Test] Descriptografando credenciais...');
    const decrypted = await decryptCredentials({
      ...encrypted,
      is_encrypted: true,
    });
    
    // Verificar se valores correspondem
    const matches = 
      decrypted.service_role_key === testCredentials.service_role_key &&
      decrypted.database_password === testCredentials.database_password &&
      decrypted.access_token === testCredentials.access_token;
    
    if (!matches) {
      return {
        success: false,
        message: 'Erro: Credenciais descriptografadas não correspondem às originais',
        details: {
          original: testCredentials,
          decrypted,
        },
      };
    }
    
    return {
      success: true,
      message: '✅ Criptografia de credenciais funcionando corretamente!',
      details: {
        fieldsEncrypted: Object.keys(encrypted).length,
        allFieldsMatch: matches,
      },
    };
  } catch (error: unknown) {
    return {
      success: false,
      message: `Erro ao testar criptografia de credenciais: ${error.message}`,
      details: { error },
    };
  }
}

/**
 * Verifica configuração da chave de criptografia
 */
export function testEncryptionKeyConfig(): {
  success: boolean;
  message: string;
  details?: unknown;
} {
  const key = getEncryptionKey();
  const isDefaultKey = key === 'default_encryption_key_change_in_production_32bytes!!';
  const keyLength = key.length;
  const isSecureLength = keyLength >= 32;
  
  if (isDefaultKey) {
    return {
      success: false,
      message: '⚠️ ATENÇÃO: Usando chave padrão! Configure NEXT_PUBLIC_SUPABASE_ENCRYPTION_KEY',
      details: {
        keyLength,
        isSecureLength,
        recommendation: 'Configure uma chave segura de pelo menos 32 caracteres',
      },
    };
  }
  
  if (!isSecureLength) {
    return {
      success: false,
      message: '⚠️ ATENÇÃO: Chave muito curta! Recomenda-se pelo menos 32 caracteres',
      details: {
        keyLength,
        isSecureLength,
      },
    };
  }
  
  return {
    success: true,
    message: '✅ Chave de criptografia configurada corretamente!',
    details: {
      keyLength,
      isSecureLength,
      isDefaultKey: false,
    },
  };
}

/**
 * Executa todos os testes de criptografia
 */
export async function runAllEncryptionTests(): Promise<{
  allPassed: boolean;
  results: Array<{
    test: string;
    success: boolean;
    message: string;
  }>;
}> {
  try {
    if (typeof console !== 'undefined' && console.log) {
      console.log('═══════════════════════════════════════════════════════════════════════════');
      console.log('TESTES DE CRIPTOGRAFIA - Credenciais Supabase');
      console.log('═══════════════════════════════════════════════════════════════════════════');
      console.log('');
    }
    
    const results: Array<{ test: string; success: boolean; message: string }> = [];
    
    // Teste 1: Configuração da chave
    if (typeof console !== 'undefined' && console.log) {
      console.log('[1/3] Verificando configuração da chave...');
    }
    const keyTest = testEncryptionKeyConfig();
    results.push({
      test: 'Configuração da Chave',
      success: keyTest.success,
      message: keyTest.message,
    });
    if (typeof console !== 'undefined' && console.log) {
      console.log(`   ${keyTest.success ? '✅' : '❌'} ${keyTest.message}`);
    }
    
    // Teste 2: Criptografia básica
    if (typeof console !== 'undefined' && console.log) {
      console.log('[2/3] Testando criptografia básica...');
    }
    let basicTest;
    try {
      basicTest = await testBasicEncryption();
    } catch (error: unknown) {
      basicTest = {
        success: false,
        message: `Erro ao executar teste básico: ${error?.message || 'Erro desconhecido'}`,
      };
    }
    results.push({
      test: 'Criptografia Básica',
      success: basicTest.success,
      message: basicTest.message,
    });
    if (typeof console !== 'undefined' && console.log) {
      console.log(`   ${basicTest.success ? '✅' : '❌'} ${basicTest.message}`);
    }
    
    // Teste 3: Criptografia de credenciais
    if (typeof console !== 'undefined' && console.log) {
      console.log('[3/3] Testando criptografia de credenciais...');
    }
    let credentialsTest;
    try {
      credentialsTest = await testCredentialsEncryption();
    } catch (error: unknown) {
      credentialsTest = {
        success: false,
        message: `Erro ao executar teste de credenciais: ${error?.message || 'Erro desconhecido'}`,
      };
    }
    results.push({
      test: 'Criptografia de Credenciais',
      success: credentialsTest.success,
      message: credentialsTest.message,
    });
    if (typeof console !== 'undefined' && console.log) {
      console.log(`   ${credentialsTest.success ? '✅' : '❌'} ${credentialsTest.message}`);
    }
    
    if (typeof console !== 'undefined' && console.log) {
      console.log('');
      console.log('═══════════════════════════════════════════════════════════════════════════');
    }
    const allPassed = results.every(r => r.success);
    if (typeof console !== 'undefined' && console.log) {
      console.log(`RESULTADO FINAL: ${allPassed ? '✅ TODOS OS TESTES PASSARAM' : '❌ ALGUNS TESTES FALHARAM'}`);
      console.log('═══════════════════════════════════════════════════════════════════════════');
    }
    
    return {
      allPassed,
      results,
    };
  } catch (error: unknown) {
    console.error('[runAllEncryptionTests] Erro crítico:', error);
    return {
      allPassed: false,
      results: [{
        test: 'Erro Crítico',
        success: false,
        message: `Erro ao executar testes: ${error?.message || 'Erro desconhecido'}`,
      }],
    };
  }
}

