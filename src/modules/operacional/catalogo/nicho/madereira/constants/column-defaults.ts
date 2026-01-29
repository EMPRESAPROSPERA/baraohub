import { ModuleColumnConfig } from "@/core/ui/Layout/module-ui";

export const DEFAULT_CATALOG_COLUMNS: ModuleColumnConfig[] = [
  { id: 'sku', label: 'SKU', visible: true, width: '120px' },
  { id: 'name', label: 'Produto', visible: true, width: '350px' },
  { id: 'category', label: 'Categoria', visible: true, width: '150px' },
  { id: 'material', label: 'Material', visible: true, width: '150px' },
  { id: 'current_quantity', label: 'Estoque', visible: true, width: '120px' },
  { id: 'sellPrice', label: 'Preço', visible: true, width: '120px' },
  { id: 'processing_type', label: 'Proc.', visible: true, width: '120px' },
  { id: 'actions', label: '', visible: true, width: '48px', required: true }
];

export const FULL_CATALOG_COLUMNS: ModuleColumnConfig[] = [
  { id: 'id', label: 'ID', visible: false, width: '80px' },
  { id: 'sku', label: 'SKU', visible: true, width: '120px' },
  { id: 'name', label: 'Produto', visible: true, width: '350px' },
  { id: 'description', label: 'Descrição', visible: false, width: '250px' },
  { id: 'category', label: 'Categoria', visible: true, width: '150px' },
  { id: 'tags', label: 'Tags', visible: true, width: '150px' },
  { id: 'material', label: 'Material', visible: true, width: '150px' },
  { id: 'dims', label: 'Dimensões', visible: true, width: '150px' },
  { id: 'length', label: 'Comp.', visible: false, width: '80px' },
  { id: 'width', label: 'Larg.', visible: false, width: '80px' },
  { id: 'height', label: 'Alt.', visible: false, width: '80px' },
  { id: 'processing_type', label: 'Tipo de Processamento', visible: true, width: '150px' },
  { id: 'supplier_code', label: 'Ref. Fornecedor', visible: true, width: '150px' },
  { id: 'ncm', label: 'NCM', visible: true, width: '120px' },
  { id: 'unit_of_measure', label: 'Unidade', visible: false, width: '60px' },
  { id: 'costPrice', label: 'Custo', visible: true, width: '120px' },
  { id: 'sellPrice', label: 'Venda', visible: true, width: '120px' },
  { id: 'current_quantity', label: 'Estoque', visible: true, width: '120px' },
  { id: 'planing_surcharge_percent', label: 'Emparelhado', visible: true, width: '120px' },
  { id: 'actions', label: '', visible: true, width: '48px', required: true }
];
