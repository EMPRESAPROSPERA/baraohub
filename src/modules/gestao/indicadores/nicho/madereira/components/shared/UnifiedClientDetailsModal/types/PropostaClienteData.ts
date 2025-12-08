/**
 * Types para PropostaCliente - Dados completos de cliente em proposta
 */

export interface PropostaClienteData {
  id: string;
  // Dados básicos
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
  total?: number;
  status?: string;
  created_at?: string;
  updated_at?: string;
  salesperson_name?: string;
  payment_terms?: string;
  notes?: string;
  tipo_pessoa?: 'fisica' | 'juridica' | 'PF' | 'PJ';
  
  // Pessoa Física (PF)
  nome?: string;
  cpf?: string;
  rg?: string;
  data_emissao_rg?: string;
  data_nascimento?: string;
  local_nascimento?: string;
  nacionalidade?: string;
  nome_mae?: string;
  estado_civil?: string;
  profissao?: string;
  renda_mensal?: number;
  
  // Pessoa Jurídica (PJ)
  razao_social?: string;
  cnpj?: string;
  inscricao_estadual?: string;
  inscricao_municipal?: string;
  tipo_empresa?: string;
  data_fundacao?: string;
  capital_social?: number;
  responsavel_legal?: string;
  cpf_responsavel?: string;
  receita_mensal?: number;
  
  // Contato
  telefone?: string;
  celular?: string;
  cel?: string;
  tel_fixo?: string;
  telefone_comercial?: string;
  email?: string;
  email_empresa?: string;
  website?: string;
  
  // Endereço
  cep?: string;
  logradouro?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  cidade?: string;
  estado?: string;
  pais?: string;
  endereco?: string;
  
  // Financeiro
  banco?: string;
  agencia?: string;
  conta?: string;
  tipo_conta?: string;
  pix?: string;
  limite_credito?: number;
  
  // Referências
  referencias?: Array<{
    nome?: string;
    telefone?: string;
    relacao?: string;
  }>;
  
  // Cônjuge
  conjuge_nome?: string;
  conjuge_cpf?: string;
  conjuge_rg?: string;
  conjuge_profissao?: string;
  conjuge_renda?: number;
  nome_conjuge?: string;
  cpf_conjuge?: string;
  
  // Sócios (PJ)
  socios?: Array<{
    nome?: string;
    cpf?: string;
    participacao?: number;
  }>;
  
  // Campos extras
  ultima_saida_consultor?: string;
}

export interface PropostaClienteViewProps {
  proposta?: PropostaClienteData;
  isLoading?: boolean;
}
