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
        mutationFn: async (data: any) => {
            if (!currentCompanyId) throw new Error("Empresa não definida");
            
            // Map categoryIds (frontend state) to categories (backend DTO)
            const { categoryIds, sku_readable, sku_hash, ...rest } = data;
            
            const payload = {
                ...rest,
                // Ensure uom_code is present (defaults to 'un' if missing, though it should be required)
                uom_code: rest.uom_code || 'un',
                categories: categoryIds || [], // Ensure array
                is_active: data.is_active !== undefined ? data.is_active : true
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
        onError: (err: any) => {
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
