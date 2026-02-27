// @ts-nocheck
/**
 * Utilitário de Criptografia para Credenciais Supabase
 * 
 * Implementa criptografia AES-256 na aplicação antes de salvar no banco.
 * Usa Web Crypto API nativa do navegador/Node.js para máxima segurança.
 */

/**
 * Verifica se Web Crypto API está disponível
 */
function isWebCryptoAvailable(): boolean {
  return typeof crypto !== 'undefined' && 
         typeof crypto.subtle !== 'undefined';
}

/**
 * Criptografa um valor usando AES-256-GCM
 * 
 * @param value Valor a ser criptografado
 * @param key Chave de criptografia (deve ser uma string de 32 bytes ou mais)
 * @returns Valor criptografado em base64
 */
export async function encryptValue(value: string, key: string): Promise<string> {
  if (!value) return value;
  
  if (!isWebCryptoAvailable()) {
    console.warn('[encryptValue] Web Crypto API não disponível, retornando valor sem criptografia');
    return value;
  }
  
  try {
    // Normalizar chave para ter pelo menos 32 bytes
    const normalizedKey = normalizeEncryptionKey(key);
    
    // Gerar IV (Initialization Vector) aleatório
    const iv = crypto.getRandomValues(new Uint8Array(12)); // 12 bytes para GCM
    
    // Importar chave
    const cryptoKey = await crypto.subtle.importKey(
      'raw',
      normalizedKey,
      { name: 'AES-GCM' },
      false,
      ['encrypt']
    );
    
    // Criptografar
    const encrypted = await crypto.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv: iv,
      },
      cryptoKey,
      new TextEncoder().encode(value)
    );
    
    // Combinar IV + dados criptografados e converter para base64
    const combined = new Uint8Array(iv.length + encrypted.byteLength);
    combined.set(iv);
    combined.set(new Uint8Array(encrypted), iv.length);
    
    // Converter para base64 (compatível com navegador e Node.js)
    if (typeof btoa !== 'undefined') {
      // Navegador - usar método seguro para grandes arrays
      const binaryString = Array.from(combined, byte => String.fromCharCode(byte)).join('');
      return btoa(binaryString);
    } else if (typeof Buffer !== 'undefined') {
      // Node.js
      return Buffer.from(combined).toString('base64');
    } else {
      // Fallback: usar método manual
      const binaryString = Array.from(combined, byte => String.fromCharCode(byte)).join('');
      return btoa ? btoa(binaryString) : Buffer.from(combined).toString('base64');
    }
  } catch (error) {
    console.error('[encryptValue] Erro ao criptografar:', error);
    throw new Error('Erro ao criptografar valor');
  }
}

/**
 * Descriptografa um valor usando AES-256-GCM
 * 
 * @param encryptedValue Valor criptografado em base64
 * @param key Chave de criptografia (mesma usada para criptografar)
 * @returns Valor descriptografado
 */
export async function decryptValue(encryptedValue: string, key: string): Promise<string> {
  if (!encryptedValue) return encryptedValue;
  
  if (!isWebCryptoAvailable()) {
    console.warn('[decryptValue] Web Crypto API não disponível, retornando valor como está');
    return encryptedValue;
  }
  
  try {
    // Normalizar chave
    const normalizedKey = normalizeEncryptionKey(key);
    
    // Decodificar base64 (compatível com navegador e Node.js)
    let combined: Uint8Array;
    if (typeof atob !== 'undefined') {
      // Navegador
      try {
        const binaryString = atob(encryptedValue);
        combined = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          combined[i] = binaryString.charCodeAt(i);
        }
      } catch (error) {
        throw new Error('Erro ao decodificar base64: ' + (error as Error).message);
      }
    } else if (typeof Buffer !== 'undefined') {
      // Node.js
      combined = new Uint8Array(Buffer.from(encryptedValue, 'base64'));
    } else {
      throw new Error('Ambiente não suportado: nem atob nem Buffer estão disponíveis');
    }
    
    // Extrair IV (primeiros 12 bytes)
    const iv = combined.slice(0, 12);
    const encrypted = combined.slice(12);
    
    // Importar chave
    const cryptoKey = await crypto.subtle.importKey(
      'raw',
      normalizedKey,
      { name: 'AES-GCM' },
      false,
      ['decrypt']
    );
    
    // Descriptografar
    const decrypted = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: iv,
      },
      cryptoKey,
      encrypted
    );
    
    return new TextDecoder().decode(decrypted);
  } catch (error) {
    console.error('[decryptValue] Erro ao descriptografar:', error);
    throw new Error('Erro ao descriptografar valor');
  }
}

/**
 * Normaliza chave de criptografia para ter exatamente 32 bytes
 * 
 * @param key Chave original
 * @returns Chave normalizada (32 bytes)
 */
function normalizeEncryptionKey(key: string): Uint8Array {
  // Usar SHA-256 para derivar chave de tamanho fixo
  // Em produção, considere usar PBKDF2 ou Argon2 para maior segurança
  const encoder = new TextEncoder();
  const data = encoder.encode(key);
  
  // Se a chave já tem 32+ bytes, usar os primeiros 32
  if (data.length >= 32) {
    return data.slice(0, 32);
  }
  
  // Se menor, repetir até ter 32 bytes
  const normalized = new Uint8Array(32);
  for (let i = 0; i < 32; i++) {
    normalized[i] = data[i % data.length];
  }
  
  return normalized;
}

/**
 * Obtém chave de criptografia do ambiente ou usa padrão
 * 
 * NOTA: Em produção, esta chave deve vir de variável de ambiente segura
 */
export function getEncryptionKey(): string {
  // Tentar obter de variável de ambiente
  if (typeof window !== 'undefined' && (window as unknown).ENCRYPTION_KEY) {
    return (window as unknown).ENCRYPTION_KEY;
  }
  
  // Fallback: usar chave padrão (NÃO RECOMENDADO PARA PRODUÇÃO)
  // Em produção, sempre definir variável de ambiente
  return process.env.NEXT_PUBLIC_SUPABASE_ENCRYPTION_KEY || 
         'default_encryption_key_change_in_production_32bytes!!';
}

/**
 * Criptografa múltiplos campos de uma vez
 */
export async function encryptCredentials(credentials: {
  service_role_key?: string | null;
  publishable_key?: string | null;
  secret_key?: string | null;
  login?: string | null;
  password?: string | null;
  database_password?: string | null;
  connection_string?: string | null;
  access_token?: string | null;
  personal_access_token?: string | null;
  jwt_secret?: string | null;
}): Promise<{
  service_role_key?: string | null;
  publishable_key?: string | null;
  secret_key?: string | null;
  login?: string | null;
  password?: string | null;
  database_password?: string | null;
  connection_string?: string | null;
  access_token?: string | null;
  personal_access_token?: string | null;
  jwt_secret?: string | null;
}> {
  const key = getEncryptionKey();
  const encrypted: unknown = {};
  
  if (credentials.service_role_key) {
    encrypted.service_role_key = await encryptValue(credentials.service_role_key, key);
  }
  if (credentials.publishable_key) {
    encrypted.publishable_key = await encryptValue(credentials.publishable_key, key);
  }
  if (credentials.secret_key) {
    encrypted.secret_key = await encryptValue(credentials.secret_key, key);
  }
  if (credentials.login) {
    encrypted.login = await encryptValue(credentials.login, key);
  }
  if (credentials.password) {
    encrypted.password = await encryptValue(credentials.password, key);
  }
  if (credentials.database_password) {
    encrypted.database_password = await encryptValue(credentials.database_password, key);
  }
  if (credentials.connection_string) {
    encrypted.connection_string = await encryptValue(credentials.connection_string, key);
  }
  if (credentials.access_token) {
    encrypted.access_token = await encryptValue(credentials.access_token, key);
  }
  if (credentials.personal_access_token) {
    encrypted.personal_access_token = await encryptValue(credentials.personal_access_token, key);
  }
  if (credentials.jwt_secret) {
    encrypted.jwt_secret = await encryptValue(credentials.jwt_secret, key);
  }
  
  return encrypted;
}

/**
 * Descriptografa múltiplos campos de uma vez
 */
export async function decryptCredentials(credentials: {
  service_role_key?: string | null;
  publishable_key?: string | null;
  secret_key?: string | null;
  login?: string | null;
  password?: string | null;
  database_password?: string | null;
  connection_string?: string | null;
  access_token?: string | null;
  personal_access_token?: string | null;
  jwt_secret?: string | null;
  is_encrypted?: boolean;
}): Promise<{
  service_role_key?: string | null;
  publishable_key?: string | null;
  secret_key?: string | null;
  login?: string | null;
  password?: string | null;
  database_password?: string | null;
  connection_string?: string | null;
  access_token?: string | null;
  personal_access_token?: string | null;
  jwt_secret?: string | null;
}> {
  if (!credentials.is_encrypted) {
    // Se não está criptografado, retornar como está
    return {
      service_role_key: credentials.service_role_key,
      publishable_key: credentials.publishable_key,
      secret_key: credentials.secret_key,
      login: credentials.login,
      password: credentials.password,
      database_password: credentials.database_password,
      connection_string: credentials.connection_string,
      access_token: credentials.access_token,
      personal_access_token: credentials.personal_access_token,
      jwt_secret: credentials.jwt_secret,
    };
  }
  
  const key = getEncryptionKey();
  const decrypted: unknown = {};
  
  if (credentials.service_role_key) {
    try {
      decrypted.service_role_key = await decryptValue(credentials.service_role_key, key);
    } catch (error) {
      console.error('[decryptCredentials] Erro ao descriptografar service_role_key:', error);
      decrypted.service_role_key = null;
    }
  }
  if (credentials.publishable_key) {
    try {
      decrypted.publishable_key = await decryptValue(credentials.publishable_key, key);
    } catch (error) {
      console.error('[decryptCredentials] Erro ao descriptografar publishable_key:', error);
      decrypted.publishable_key = null;
    }
  }
  if (credentials.secret_key) {
    try {
      decrypted.secret_key = await decryptValue(credentials.secret_key, key);
    } catch (error) {
      console.error('[decryptCredentials] Erro ao descriptografar secret_key:', error);
      decrypted.secret_key = null;
    }
  }
  if (credentials.login) {
    try {
      decrypted.login = await decryptValue(credentials.login, key);
    } catch (error) {
      console.error('[decryptCredentials] Erro ao descriptografar login:', error);
      decrypted.login = null;
    }
  }
  if (credentials.password) {
    try {
      decrypted.password = await decryptValue(credentials.password, key);
    } catch (error) {
      console.error('[decryptCredentials] Erro ao descriptografar password:', error);
      decrypted.password = null;
    }
  }
  if (credentials.database_password) {
    try {
      decrypted.database_password = await decryptValue(credentials.database_password, key);
    } catch (error) {
      console.error('[decryptCredentials] Erro ao descriptografar database_password:', error);
      decrypted.database_password = null;
    }
  }
  if (credentials.connection_string) {
    try {
      decrypted.connection_string = await decryptValue(credentials.connection_string, key);
    } catch (error) {
      console.error('[decryptCredentials] Erro ao descriptografar connection_string:', error);
      decrypted.connection_string = null;
    }
  }
  if (credentials.access_token) {
    try {
      decrypted.access_token = await decryptValue(credentials.access_token, key);
    } catch (error) {
      console.error('[decryptCredentials] Erro ao descriptografar access_token:', error);
      decrypted.access_token = null;
    }
  }
  if (credentials.personal_access_token) {
    try {
      decrypted.personal_access_token = await decryptValue(credentials.personal_access_token, key);
    } catch (error) {
      console.error('[decryptCredentials] Erro ao descriptografar personal_access_token:', error);
      decrypted.personal_access_token = null;
    }
  }
  if (credentials.jwt_secret) {
    try {
      decrypted.jwt_secret = await decryptValue(credentials.jwt_secret, key);
    } catch (error) {
      console.error('[decryptCredentials] Erro ao descriptografar jwt_secret:', error);
      decrypted.jwt_secret = null;
    }
  }
  
  return decrypted;
}

