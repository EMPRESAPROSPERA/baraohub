import type { StockFilters } from '@/modules/operacional/estoque/nicho/madereira/repositories/StockRepository';

type CatalogVisibilityFilters = Pick<StockFilters, 'onlyOperational' | 'onlySellable'>;

interface CatalogItemDraft {
  productName?: string;
  quantity?: number;
  price?: number;
  dof_required?: boolean;
  dof_lote_id?: string;
}

export function getCatalogVisibilityFilters(moduleNiche?: string): CatalogVisibilityFilters {
  if (moduleNiche?.trim().toLowerCase() === 'moveis') {
    return { onlyOperational: true };
  }

  return { onlySellable: true };
}

export function getCatalogItemValidationError(item: CatalogItemDraft): string | null {
  if (!item.productName?.trim()) return 'Informe a descrição do item.';
  if ((Number(item.quantity) || 0) <= 0) return 'Informe uma quantidade maior que zero.';
  if ((Number(item.price) || 0) <= 0) return 'Informe um preço unitário maior que zero para adicionar este produto.';
  if (item.dof_required && !item.dof_lote_id) return 'Selecione o lote DOF antes de adicionar o produto.';

  return null;
}
