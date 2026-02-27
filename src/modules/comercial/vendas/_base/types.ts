
// Interface baseada na tabela dados_proposta_cliente
// Moved from src/modules/lumber/vendas/types/PropostaClienteData.ts

export interface PropostaClienteData {
  id?: string;
  user_id?: string;
  tipo_pessoa: string;
  
  // Dados Pessoais (PF)
  nome?: string;
  cpf?: string;
  rg?: string;
  orgao_emissor?: string;
  data_emissao_rg?: string;
  sexo?: string;
  data_nascimento?: string;
  local_nascimento?: string;
  nacionalidade?: string;
  nome_mae?: string;
  estado_civil?: string;
  profissao?: string;
  renda_mensal?: number;
  
  // Conjuge
  nome_conjuge?: string;
  cpf_conjuge?: string;
  
  // Contato
  tel_fixo?: string;
  cel?: string;
  email?: string;
  
  // Endereço Residencial
  cep?: string;
  endereco?: string;
  bairro?: string;
  cidade?: string;
  
  // Dados Financeiros
  banco?: string;
  agencia?: string;
  conta?: string;
  
  // Dados Empresariais (PJ)
  razao_social?: string;
  cnpj?: string;
  inscricao_estadual?: string;
  data_constituicao?: string;
  email_empresa?: string;
  telefone_comercial?: string;
  telefone_celular?: string;
  ramo_atividade?: string;
  receita_mensal?: number;
  
  // Endereço Comercial
  cep_empresa?: string;
  endereco_empresa?: string;
  numero_empresa?: string;
  complemento_empresa?: string;
  bairro_empresa?: string;
  cidade_empresa?: string;
  
  // Dados Financeiros Empresariais
  banco_empresa?: string;
  agencia_empresa?: string;
  conta_empresa?: string;
  
  // Sócios (PJ) - como JSONB
  socios?: unknown;
  
  // Dados do Sistema
  nome_consultor?: string;
  
  // Sistema
  api_key_used?: string;
  ultima_saida_consultor?: string;
  created_at?: string;
  updated_at?: string;
}
