import type { Negocio } from '@/modules/comercial/crm/nicho/madereira/hooks/useNegocios';
import type { PropostaClienteData } from '@/modules/comercial/indicacoes/_base/types/PropostaClienteData';

/**
 * Detecta o tipo de dados baseado na estrutura do objeto
 */
export function dataTypeDetector(data: unknown): 'negocio' | 'proposta' {
  // Verificar se tem características de PropostaClienteData
  if (data && (
    'tipo_pessoa' in data || 
    'cpf' in data || 
    'cnpj' in data || 
    'razao_social' in data ||
    'nome_consultor' in data
  )) {
    return 'proposta';
  }
  
  // Verificar se tem características de Negocio
  if (data && (
    'title' in data || 
    'stage' in data || 
    'priority' in data || 
    'funnel_id' in data ||
    'assigned_to' in data
  )) {
    return 'negocio';
  }

  // Default para negocio se não conseguir determinar
  return 'negocio';
}

/**
 * Obtém o título de exibição baseado no tipo de dados
 */
export function getDisplayTitle(
  data: Negocio | PropostaClienteData,
  dataType: 'negocio' | 'proposta'
): string {
  if (dataType === 'negocio') {
    return (data as Negocio).title || 'Negócio sem título';
  }
  
  if (dataType === 'proposta') {
    const proposta = data as PropostaClienteData;
    return proposta.nome || proposta.razao_social || 'Cliente sem nome';
  }

  return 'Dados não identificados';
}

/**
 * Converte dados de PropostaClienteData para Negocio
 * Útil para edição de propostas como negócios
 */
export function convertPropostaToNegocio(
  proposta: PropostaClienteData,
  userId: string
): Partial<Negocio> {
  const isPF = proposta.tipo_pessoa === 'fisica' || proposta.tipo_pessoa === 'PF';
  const title = proposta.nome || proposta.razao_social || 'Lead sem nome';
  
  return {
    id: proposta.id || '',
    title,
    description: `Cliente ${isPF ? 'PF' : 'PJ'} - ${isPF ? proposta.cpf : proposta.cnpj}`,
    value: proposta.renda_mensal || proposta.receita_mensal || 0,
    stage: 'Lead',
    priority: 'medium' as const,
    funnel_id: '', // Precisa ser definido no contexto
    created_by: userId,
    assigned_to: userId,
    created_at: proposta.created_at || new Date().toISOString(),
    updated_at: proposta.updated_at || new Date().toISOString(),
    companies: proposta.nome || proposta.razao_social ? {
      id: proposta.id || '',
      name: proposta.nome || proposta.razao_social || '',
      email: proposta.email || proposta.email_empresa,
      phone: proposta.cel || proposta.telefone_comercial,
      document: proposta.cpf || proposta.cnpj
    } : undefined
  };
}

/**
 * Verifica se um objeto é do tipo Negocio
 */
export function isNegocio(data: unknown): data is Negocio {
  return dataTypeDetector(data) === 'negocio';
}

/**
 * Verifica se um objeto é do tipo PropostaClienteData
 */
export function isPropostaClienteData(data: unknown): data is PropostaClienteData {
  return dataTypeDetector(data) === 'proposta';
}
