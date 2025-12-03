/**
 * Tipos para Sistema de Controle de Estoque por DOF
 * (Documento de Origem Florestal)
 */

export interface DofLote {
  id: string;
  hub_company_id: string;
  supplier_id?: string;
  dof_number: string;
  color_tag: string;
  species_id?: string; // FK para mod_estoque_especies_catalogo
  wood_species?: string; // Nome Popular (Espécie de Madeira)
  scientific_name?: string; // Nome Científico
  product_type?: string; // Tipo de processamento (madeira_beneficiada, etc)
  associated_product_type?: string; // Produto Associado (Prancha, Viga, etc)
  product_id?: string;
  unit: string;
  initial_quantity: number;
  current_quantity: number;
  unit_price?: number;
  total_price?: number;
  entry_date: string;
  status: 'ativo' | 'encerrado' | 'bloqueado';
  dof_file_url?: string;
  notes?: string;
  created_at: string;
  created_by?: string;
  updated_at: string;
  
  // Dados relacionados (quando faz JOIN)
  supplier?: {
    id: string;
    name: string;
  };
  product?: {
    id: string;
    name: string;
    sku: string;
  };
}

export interface StockMovement {
  id: string;
  hub_company_id: string;
  dof_lote_id: string;
  product_id?: string;
  direction: 'entrada' | 'saida';
  quantity: number;
  unit: string;
  movement_date: string;
  reason: 'compra' | 'ajuste' | 'orcamento_convertido' | 'pedido' | 'devolucao' | 'transferencia' | 'perda';
  quote_id?: string;
  quote_item_id?: string;
  order_id?: string;
  notes?: string;
  created_at: string;
  created_by?: string;
  
  // Dados relacionados
  dof_lote?: DofLote;
  product?: {
    id: string;
    name: string;
    sku: string;
  };
}

export interface CreateDofLoteInput {
  dof_number: string;
  color_tag: string;
  species_id: string;
  scientific_name: string;
  product_processing_type: 'madeira_beneficiada' | 'madeira_serrada' | 'produto_acabado';
  supplier_id?: string;
  unit: string;
  initial_quantity: number;
  unit_price: number;
  total_price: number;
  entry_date: string;
  notes?: string;
  // Arquivos obrigatórios
  dof_file_url: string;
  nota_fiscal_url: string;
  romaneio_url: string;
}

export interface DofFile {
  id: string;
  dof_lote_id: string;
  file_type: 'nota_fiscal' | 'dof' | 'romaneio';
  file_url: string;
  file_name?: string;
  uploaded_at: string;
  uploaded_by?: string;
}

export interface StockPiece {
  product_id: string;
  length: number;
  width?: number;
  thickness?: number;
  quantity: number;
  unit: string;
  notes?: string;
}

export interface CreateStockMovementInput {
  dof_lote_id: string;
  product_id?: string;
  direction: 'entrada' | 'saida';
  quantity: number;
  unit: string;
  reason: StockMovement['reason'];
  quote_id?: string;
  quote_item_id?: string;
  order_id?: string;
  notes?: string;
}

export interface DofLoteFilters {
  color_tag?: string;
  status?: DofLote['status'];
  wood_species?: string;
  product_id?: string;
  supplier_id?: string;
  date_from?: string;
  date_to?: string;
  search?: string;
}

export const COLOR_TAGS = [
  { value: 'vermelho', label: 'Vermelho', color: '#ef4444' },
  { value: 'azul', label: 'Azul', color: '#3b82f6' },
  { value: 'amarelo', label: 'Amarelo', color: '#eab308' },
  { value: 'verde', label: 'Verde', color: '#22c55e' },
  { value: 'laranja', label: 'Laranja', color: '#f97316' },
  { value: 'roxo', label: 'Roxo', color: '#a855f7' },
  { value: 'rosa', label: 'Rosa', color: '#ec4899' },
  { value: 'cinza', label: 'Cinza', color: '#6b7280' },
  { value: 'preto', label: 'Preto', color: '#1f2937' },
  { value: 'branco', label: 'Branco', color: '#f3f4f6' },
] as const;

export const DOF_STATUS_LABELS = {
  ativo: 'Ativo',
  encerrado: 'Encerrado',
  bloqueado: 'Bloqueado',
} as const;

export const MOVEMENT_REASON_LABELS = {
  compra: 'Compra',
  ajuste: 'Ajuste',
  orcamento_convertido: 'Orçamento Convertido',
  pedido: 'Pedido',
  devolucao: 'Devolução',
  transferencia: 'Transferência',
  perda: 'Perda',
} as const;

export const DOF_FILE_TYPES = [
  { value: 'nota_fiscal' as const, label: 'Nota Fiscal', required: true },
  { value: 'dof' as const, label: 'DOF', required: true },
  { value: 'romaneio' as const, label: 'Romaneio', required: true },
] as const;

// Espécies de madeira permitidas (Nome Popular)
export const WOOD_SPECIES = [
  'CAMBARA ROSA',
  'GARAPEIRA',
  'CEDRINHO',
  'CUMARU',
  'OUTRA (Cadastrar Nova)',
] as const;

// Tipos de produtos associados
export const ASSOCIATED_PRODUCT_TYPES = [
  'Prancha',
  'Viga',
  'Caibro',
  'Deck',
  'Forro',
] as const;

// ============================================================================
// TIPOS DO SISTEMA DE RASTREABILIDADE
// ============================================================================

/**
 * Carga DOF - Registra entrada de produto vinda de um DOF específico
 */
export interface DofCarga {
  id: string;
  dof_lote_id: string;
  product_id: string;
  quantity: number;
  volume_m3: number;
  unit_price?: number;
  total_price?: number;
  remaining_quantity: number; // Quantidade disponível (controle FIFO)
  entry_date: string;
  hub_company_id: string;
  created_at: string;
  created_by?: string;
  updated_at: string;
}

/**
 * Saída DOF - Registra saída de produto vinculada a uma carga específica
 */
export interface DofSaida {
  id: string;
  dof_carga_id: string;
  product_id: string;
  movement_id?: string;
  quantity: number;
  volume_m3: number;
  exit_type: 'venda' | 'transferencia' | 'ajuste' | 'perda' | 'producao';
  is_manual_allocation: boolean; // Se foi alocação manual ou automática (FIFO)
  notes?: string;
  exit_date: string;
  hub_company_id: string;
  created_at: string;
  created_by?: string;
}

/**
 * View: Estoque atual por DOF
 */
export interface VStockByDof {
  product_id: string;
  product_name: string;
  sku: string;
  dof_lote_id: string;
  dof_number: string;
  color_tag: string;
  dof_entry_date: string;
  total_quantity: number;
  remaining_quantity: number;
  total_volume_m3: number;
  first_entry_date: string;
  last_entry_date: string;
  hub_company_id: string;
}

/**
 * View: Rastreabilidade completa
 */
export interface VRastreabilidadeCompleta {
  dof_lote_id: string;
  dof_number: string;
  color_tag: string;
  dof_entry_date: string;
  dof_status: string;
  carga_id: string;
  carga_entry_date: string;
  product_id: string;
  product_name: string;
  sku: string;
  carga_quantity: number;
  carga_remaining: number;
  carga_volume_m3: number;
  unit_price?: number;
  total_price?: number;
  saida_id?: string;
  exit_date?: string;
  saida_quantity?: number;
  saida_volume_m3?: number;
  exit_type?: string;
  is_manual_allocation?: boolean;
  movement_id?: string;
  saida_created_at?: string;
  saida_created_by?: string;
  hub_company_id: string;
}
