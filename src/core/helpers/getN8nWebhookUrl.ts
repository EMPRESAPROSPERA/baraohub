/**
 * Helper para obter a URL do webhook N8N
 * 
 * Prioridade:
 * 1. Variável de ambiente VITE_N8N_WEBHOOK_URL
 * 2. URL padrão do N8N
 * 
 * NUNCA retorna URL do Supabase Functions
 */

export async function getN8nWebhookUrl(): Promise<string> {
  // Prioridade 1: Variável de ambiente
  const envN8nUrl = import.meta.env.VITE_N8N_WEBHOOK_URL || import.meta.env.VITE_N8N_WEBHOOK;
  
  if (envN8nUrl) {
    console.log('[getN8nWebhookUrl] ✅ URL do N8N encontrada no env:', envN8nUrl);
    return envN8nUrl;
  }
  
  // Prioridade 2: URL padrão do N8N (NUNCA usar Supabase Functions)
  const defaultN8nUrl = 'https://webhookn8n.chatprospero.com.br/webhook/evolution-setup';
  console.log('[getN8nWebhookUrl] ✅ Usando URL padrão do N8N:', defaultN8nUrl);
  console.warn('[getN8nWebhookUrl] 💡 Configure VITE_N8N_WEBHOOK_URL no .env para usar URL customizada');
  
  return defaultN8nUrl;
}
