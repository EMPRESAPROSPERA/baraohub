import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/core/ui/hooks/useToast";
import { stockRepository } from "@/modules/operacional/estoque/nicho/madereira/repositories/StockRepository";

export interface ProductMutationOptions {
    onClose?: () => void;
    showToast?: boolean;
}

// Campos virtuais/derivados/relacionais que NUNCA devem ir para mod_stock.catalog_items (DML físico)
const VIRTUAL_FIELDS = [
    'category_id',
    'current_quantity',
    'effective_stock_quantity',
    'dimension_stock_sum',
    'has_stock_ordering',
    'sku_readable',
    'sku_hash',
    'commercial_unit',
    'created_at',
    'updated_at',
    'stock_quantity',
    'is_finished_product',
    'uom',
    'thickness',
    'material',
    'weight_kg',
    'volume_l',
    'sales_unit_id',
    'stock_unit_id',
    'species_catalog',
    'stock_balances',
    'units',
    'catalog_fiscal_data',
    'item_tags',
    'item_categories',
    'inventory_type',
    // Campos descritivos de móvel (UnitaryInputWidget MOVEIS), hoje sem coluna física;
    // serão movidos para furniture_specs (JSONB) quando P1 da auditoria for aprovado.
    'furniture_type',
    'finish',
    'dimensions',
    'doors',
    'accessories',
    // materials é entidade N:N gerida em mod_stock.materials; não persistir como coluna de catalog_items
    'materials',
] as const;

// Mapeamento de aliases camelCase do wizard → colunas físicas snake_case
// Regra: snake_case existente tem prioridade; camelCase é apenas fallback
const ALIAS_MAP: Array<[string, string]> = [
    ['costPrice', 'cost_price'],
    ['sellPrice', 'sale_price'],
    ['minStock', 'min_stock'],
    ['currentStock', 'current_stock'],
];

export const useProductMutation = (currentCompanyId: string | null | undefined, options: ProductMutationOptions = {}, editingProductId?: string) => {
    const { onClose, showToast = true } = options;
    const { toast } = useToast();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (data: Record<string, unknown>) => {
            if (!currentCompanyId) throw new Error("Empresa não definida");

            // Snapshot do input (cópia rasa)
            const src = { ...data } as Record<string, unknown>;

            // 1) Resolver aliases camelCase → snake_case (snake-case já existente tem prioridade)
            for (const [camel, snake] of ALIAS_MAP) {
                if (src[camel] !== undefined && src[snake] === undefined) {
                    src[snake] = src[camel];
                }
                delete src[camel];
            }

            // 2) Extrair categorias (N:N) e id de edição
            const { id, categoryIds, categories: categoriesIn, ...rest } = src as Record<string, unknown> & {
                id?: unknown; categoryIds?: unknown; categories?: unknown;
            };
            const categories = (categoryIds ?? categoriesIn ?? []) as unknown[];

            // 3) Remover campos virtuais/derivados que não existem na tabela física
            for (const k of VIRTUAL_FIELDS) {
                delete (rest as Record<string, unknown>)[k];
            }

            // 4) Montar payload final, garantindo defaults mínimos
            const payload: Record<string, unknown> = {
                ...rest,
                uom_code: (rest as Record<string, unknown>).uom_code || 'un',
                categories: Array.isArray(categories) ? categories : [],
                is_active: data.is_active !== undefined ? data.is_active : true,
                planing_surcharge_percent: (rest as Record<string, unknown>).planing_surcharge_percent
                    ? Number((rest as Record<string, unknown>).planing_surcharge_percent)
                    : 0,
            };

            if (!editingProductId && !(payload as Record<string, unknown>).materials) {
                (payload as Record<string, unknown>).materials = [];
            }

            console.log('Sending Product Payload:', JSON.stringify(payload, null, 2));

            return await stockRepository.upsertProduct(currentCompanyId, payload, editingProductId);
        },
        onSuccess: () => {
            if (showToast) {
                toast({ title: "Sucesso", description: "Produto salvo com sucesso!" });
            }
            queryClient.invalidateQueries({ queryKey: ['catalog-items'] });
            if (onClose) onClose();
        },
        onError: (err: unknown) => {
            const e = err as { message?: string; response?: { data?: { message?: unknown } } };
            console.error('Save failed', e.response?.data || err);

            let msg = e.message ?? 'Erro desconhecido';
            const resData = e.response?.data;

            if (resData?.message) {
                const innerMsg = resData.message as unknown;
                if (typeof innerMsg === 'object' && innerMsg !== null && 'message' in innerMsg) {
                    const inner = (innerMsg as { message: unknown }).message;
                    msg = Array.isArray(inner) ? inner.join(', ') : String(inner);
                } else if (Array.isArray(innerMsg)) {
                    msg = innerMsg.join(', ');
                } else {
                    msg = typeof innerMsg === 'string' ? innerMsg : JSON.stringify(innerMsg);
                }
            }

            toast({ title: "Erro", description: `Falha ao salvar: ${msg}`, variant: "destructive" });
        }
    });
};
