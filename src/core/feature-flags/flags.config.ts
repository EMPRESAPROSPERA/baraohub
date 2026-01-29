import { BusinessType, FeatureFlagConfig } from './types';

export const FEATURE_FLAGS: FeatureFlagConfig = {
  // Core features (always available)
  'core.home': {
    id: 'core.home',
    name: 'Home',
    description: 'Página inicial',
    enabled: true,
    businessTypes: [BusinessType.LUMBER, BusinessType.BROKERAGE, BusinessType.HYBRID],
    category: 'core'
  },
  
  'core.marketing': {
    id: 'core.marketing',
    name: 'Marketing',
    description: 'Google Ads, Meta Ads, Analytics',
    enabled: true,
    businessTypes: [BusinessType.LUMBER, BusinessType.BROKERAGE, BusinessType.HYBRID],
    category: 'core'
  },

  'core.crm': {
    id: 'core.crm',
    name: 'CRM',
    description: 'Gestão de Relacionamento com Cliente',
    enabled: true,
    businessTypes: [BusinessType.LUMBER, BusinessType.BROKERAGE, BusinessType.HYBRID],
    category: 'core'
  },
  
  // Lumber-specific features
  'lumber.estoque': {
    id: 'lumber.estoque',
    name: 'Estoque de Madeiras',
    description: 'Controle de estoque de madeiras',
    enabled: true,
    businessTypes: [BusinessType.LUMBER, BusinessType.HYBRID],
    category: 'lumber'
  },
  
  'lumber.catalogo': {
    id: 'lumber.catalogo',
    name: 'Catálogo de Produtos',
    description: 'Gestão de produtos, categorias e preços',
    enabled: true,
    businessTypes: [BusinessType.LUMBER, BusinessType.HYBRID],
    category: 'lumber'
  },
  
  'lumber.producao': {
    id: 'lumber.producao',
    name: 'Produção de Móveis',
    description: 'Gestão de manufatura',
    enabled: true,
    businessTypes: [BusinessType.LUMBER, BusinessType.HYBRID],
    category: 'lumber'
  },
  
  'lumber.precificacao': {
    id: 'lumber.precificacao',
    name: 'Precificação',
    description: 'Engines de precificação',
    enabled: true,
    businessTypes: [BusinessType.LUMBER, BusinessType.HYBRID],
    category: 'lumber'
  },

  'lumber.fornecedores': {
    id: 'lumber.fornecedores',
    name: 'Fornecedores',
    description: 'Gestão de fornecedores de matéria prima',
    enabled: true,
    businessTypes: [BusinessType.LUMBER, BusinessType.HYBRID],
    category: 'lumber'
  },

  'lumber.logistica': {
    id: 'lumber.logistica',
    name: 'Logística',
    description: 'Gestão de frota e entregas',
    enabled: true,
    businessTypes: [BusinessType.LUMBER, BusinessType.HYBRID],
    category: 'lumber'
  },
  
  // Brokerage-specific features (Consórcio)
  'brokerage.simulacao': {
    id: 'brokerage.simulacao',
    name: 'Simulação de Consórcio',
    description: 'Ferramentas de simulação de crédito',
    enabled: true,
    businessTypes: [BusinessType.BROKERAGE, BusinessType.HYBRID],
    category: 'brokerage'
  }
};
