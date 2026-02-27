import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/core/ui/hooks/useToast";
import { stockRepository } from "@/modules/operacional/estoque/nicho/madereira/repositories/StockRepository";

export interface ProductMutationOptions {
    onClose?: () => void;
    showToast?: boolean;
}

export const useProductMutation = (currentCompanyId: string | null | undefined, options: ProductMutationOptions = {}, editingProductId?: string) => {
    const { onClose, showToast = true } = options;
    const { toast } = useToast();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (data: unknown) => {
            if (!currentCompanyId) throw new Error("Empresa não definida");
            
            // Map categoryIds (frontend state) to categories (backend DTO)
            // AC-FIX: Backend rigoroso com DTO. Remover campos "read-only", virtuais ou de relação que a API rejeita.
            const { 
              id, 
              categoryIds,
              sku_readable,
              sku_hash,
              commercial_unit, 
              created_at, 
              updated_at, 
              stock_quantity, 
              is_finished_product, 
              uom, 
              thickness, 
              material, 
              weight_kg, 
              volume_l, 
              sales_unit_id, 
              stock_unit_id,
              // Campos de relação/virtuais adicionais reportados
              species_catalog,
              stock_balances,
              units,
              catalog_fiscal_data,
              item_tags,
              item_categories,
              inventory_type,
              ...rest 
            } = data;
            
            const payload = {
                ...rest,
                // Ensure uom_code is present (defaults to 'un' if missing)
                uom_code: rest.uom_code || 'un',
                categories: categoryIds || [], // Ensure array
                is_active: data.is_active !== undefined ? data.is_active : true,
                // Fix: Converte percentual para número
                planing_surcharge_percent: rest.planing_surcharge_percent ? Number(rest.planing_surcharge_percent) : 0
            };
            
            // Debugging Payload
            console.log('Sending Product Payload:', JSON.stringify(payload, null, 2));

            // Ensure essential fields for new product
            if (!payload.id) {
                if (!payload.materials) payload.materials = [];
            }
            
            // We need to ensure stockRepository handles 'upsertProduct' correctly or use the logic from ProductHostForm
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
            console.error('Save failed', err.response?.data || err);
            
            let msg = err.message;
            const resData = err.response?.data;
            
            if (resData?.message) {
                const innerMsg = resData.message;
                // NestJS ValidationPipe throws an object with a "message" array
                if (typeof innerMsg === 'object' && innerMsg.message) {
                    msg = Array.isArray(innerMsg.message) ? innerMsg.message.join(', ') : innerMsg.message;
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
