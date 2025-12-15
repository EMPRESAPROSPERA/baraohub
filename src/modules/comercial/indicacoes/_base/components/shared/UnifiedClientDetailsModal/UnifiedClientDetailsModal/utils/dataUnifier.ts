import type { Negocio } from '@/modules/comercial/crm/nicho/madereira/hooks/useNegocios';
import type { PropostaClienteData } from '@/modules/comercial/indicacoes/_base/types/PropostaClienteData';

/**
 * Interface unificada para todos os tipos de dados
 */
export interface UnifiedClientData {
  id: string;
  title: string;
  description?: string;
  value?: number;
  priority?: string;
  stage?: string | { id: string; name: string; color?: string };
  assigned_to?: string;
  
  // Dados pessoais/empresariais
  nome?: string;
  razao_social?: string;
  cpf?: string;
  cnpj?: string;
  rg?: string;
  inscricao_estadual?: string;
  
  // Contato
  email?: string;
  email_empresa?: string;
  cel?: string;
  tel_fixo?: string;
  telefone_comercial?: string;
  
  // Endereço
  cep?: string;
  endereco?: string;
  bairro?: string;
  cidade?: string;
  
  // Financeiro
  renda_mensal?: number;
  receita_mensal?: number;
  banco?: string;
  agencia?: string;
  conta?: string;

  // Consórcio
  grupo?: string;
  numero_grupo?: string;
  situacao_grupo?: 'em_formacao' | 'em_andamento' | string;
  seguro?: 'sim' | 'nao' | string;
  
  // Campos estendidos de PropstaClienteData
  data_nascimento?: string;
  local_nascimento?: string;
  nacionalidade?: string;
  nome_mae?: string;
  estado_civil?: string;
  profissao?: string;
  data_emissao_rg?: string;
  nome_conjuge?: string;
  cpf_conjuge?: string;
  socios?: any[];
  ultima_saida_consultor?: string;
  
  // Sistema
  created_at: string;
  updated_at?: string;
  tipo_pessoa?: string;
  
  // Metadados para controle
  _originalType: 'negocio' | 'proposta';
  _originalData: Negocio | PropostaClienteData;
}

/**
 * Converte qualquer tipo de dados para a estrutura unificada
 */
export function unifyData(data: Negocio | PropostaClienteData): UnifiedClientData {
  // Detectar tipo
  const isNegocio = 'title' in data && 'stage' in data;
  const isProposta = 'tipo_pessoa' in data;
  
  if (isNegocio) {
    const negocio = data as Negocio;
    return {
      id: negocio.id,
      title: negocio.title,
      description: negocio.description,
      value: negocio.value,
      priority: negocio.priority,
      stage: typeof negocio.stage === 'string' ? negocio.stage : negocio.stage?.name || '',
      assigned_to: negocio.assigned_to,
      
      // Mapear dados da empresa se existir
      nome: negocio.companies?.name,
      email: negocio.companies?.email,
      cel: negocio.companies?.phone,

      // Consórcio (não vem de Negócio por padrão)
      grupo: (negocio as any)?.grupo,
      numero_grupo: (negocio as any)?.numero_grupo,
      situacao_grupo: (negocio as any)?.situacao_grupo,
      seguro: (negocio as any)?.seguro,
      
      created_at: negocio.created_at,
      updated_at: negocio.updated_at,
      
      _originalType: 'negocio',
      _originalData: negocio
    };
  }
  
  if (isProposta) {
    const proposta = data as PropostaClienteData;
    const isPF = proposta.tipo_pessoa === 'fisica' || proposta.tipo_pessoa === 'PF';
    
    return {
      id: proposta.id || '',
      title: proposta.nome || proposta.razao_social || 'Cliente sem nome',
      description: `Cliente ${isPF ? 'PF' : 'PJ'} - ${isPF ? proposta.cpf : proposta.cnpj}`,
      value: proposta.renda_mensal || proposta.receita_mensal,
      priority: 'medium', // Padrão para propostas
      stage: 'Lead', // Padrão para propostas
      
      // Dados pessoais/empresariais
      nome: proposta.nome,
      razao_social: proposta.razao_social,
      cpf: proposta.cpf,
      cnpj: proposta.cnpj,
      rg: proposta.rg,
      inscricao_estadual: proposta.inscricao_estadual,
      
      // Contato
      email: proposta.email,
      email_empresa: proposta.email_empresa,
      cel: proposta.cel,
      tel_fixo: proposta.tel_fixo,
      telefone_comercial: proposta.telefone_comercial,
      
      // Endereço
      cep: proposta.cep,
      endereco: proposta.endereco,
      bairro: proposta.bairro,
      cidade: proposta.cidade,
      
      // Financeiro
      renda_mensal: proposta.renda_mensal,
      receita_mensal: proposta.receita_mensal,
      banco: proposta.banco,
      agencia: proposta.agencia,
      conta: proposta.conta,

      // Consórcio
      grupo: (proposta as any).grupo,
      numero_grupo: (proposta as any).numero_grupo,
      situacao_grupo: (proposta as any).situacao_grupo,
      seguro: (proposta as any).seguro,
      
      // Campos estendidos
      data_nascimento: proposta.data_nascimento,
      local_nascimento: proposta.local_nascimento,
      nacionalidade: proposta.nacionalidade,
      nome_mae: proposta.nome_mae,
      estado_civil: proposta.estado_civil,
      profissao: proposta.profissao,
      data_emissao_rg: proposta.data_emissao_rg,
      nome_conjuge: proposta.nome_conjuge,
      cpf_conjuge: proposta.cpf_conjuge,
      socios: proposta.socios,
      ultima_saida_consultor: proposta.ultima_saida_consultor,
      
      // Sistema
      created_at: proposta.created_at || new Date().toISOString(),
      updated_at: proposta.updated_at,
      tipo_pessoa: proposta.tipo_pessoa,
      
      _originalType: 'proposta',
      _originalData: proposta
    };
  }
  
  throw new Error('Tipo de dados não reconhecido');
}

/**
 * Converte dados unificados de volta para o tipo original
 */
export function denormalizeData(unifiedData: UnifiedClientData): Negocio | PropostaClienteData {
  if (unifiedData._originalType === 'negocio') {
    // Construir objeto Negocio atualizado
    const original = unifiedData._originalData as Negocio;
    return {
      ...original,
      title: unifiedData.title,
      description: unifiedData.description,
      value: unifiedData.value,
      priority: unifiedData.priority as any,
      stage: unifiedData.stage,
      assigned_to: unifiedData.assigned_to,
      updated_at: new Date().toISOString(),
      // Consórcio
      ...(unifiedData.grupo !== undefined ? { grupo: unifiedData.grupo } : {}),
      ...(unifiedData.numero_grupo !== undefined ? { numero_grupo: unifiedData.numero_grupo } : {}),
      ...(unifiedData.situacao_grupo !== undefined ? { situacao_grupo: unifiedData.situacao_grupo } : {}),
      ...(unifiedData.seguro !== undefined ? { seguro: unifiedData.seguro } : {})
    };
  }
  
  if (unifiedData._originalType === 'proposta') {
    // Construir objeto PropostaClienteData atualizado
    const original = unifiedData._originalData as PropostaClienteData;
    return {
      ...original,
      nome: unifiedData.nome,
      razao_social: unifiedData.razao_social,
      cpf: unifiedData.cpf,
      cnpj: unifiedData.cnpj,
      rg: unifiedData.rg,
      inscricao_estadual: unifiedData.inscricao_estadual,
      email: unifiedData.email,
      email_empresa: unifiedData.email_empresa,
      cel: unifiedData.cel,
      tel_fixo: unifiedData.tel_fixo,
      telefone_comercial: unifiedData.telefone_comercial,
      cep: unifiedData.cep,
      endereco: unifiedData.endereco,
      bairro: unifiedData.bairro,
      cidade: unifiedData.cidade,
      renda_mensal: unifiedData.renda_mensal,
      receita_mensal: unifiedData.receita_mensal,
      banco: unifiedData.banco,
      agencia: unifiedData.agencia,
      conta: unifiedData.conta,
      // Consórcio
      grupo: unifiedData.grupo,
      numero_grupo: unifiedData.numero_grupo,
      situacao_grupo: unifiedData.situacao_grupo,
      seguro: unifiedData.seguro,
      // Campos estendidos permanecem inalterados (não são editáveis)
      data_nascimento: unifiedData.data_nascimento,
      local_nascimento: unifiedData.local_nascimento,
      nacionalidade: unifiedData.nacionalidade,
      nome_mae: unifiedData.nome_mae,
      estado_civil: unifiedData.estado_civil,
      profissao: unifiedData.profissao,
      data_emissao_rg: unifiedData.data_emissao_rg,
      nome_conjuge: unifiedData.nome_conjuge,
      cpf_conjuge: unifiedData.cpf_conjuge,
      socios: unifiedData.socios,
      ultima_saida_consultor: unifiedData.ultima_saida_consultor,
      updated_at: new Date().toISOString()
    };
  }
  
  throw new Error('Tipo unificado inválido');
}
