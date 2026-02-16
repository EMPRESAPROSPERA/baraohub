import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/core/ui/hooks/useToast";
import { stockRepository } from "@/modules/operacional/estoque/nicho/madereira/repositories/StockRepository";

export const useProductMutation = (currentCompanyId: string | null | undefined, onClose: () => void, editingProductId?: string) => {
    const { toast } = useToast();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (data: any) => {
            if (!currentCompanyId) throw new Error("Empresa não definida");
            
            // Map categoryIds (frontend state) to categories (backend DTO)
            const { categoryIds, ...rest } = data;
            const payload = {
                ...rest,
                categories: categoryIds
            };
            
            // We need to ensure stockRepository handles 'upsertProduct' correctly or use the logic from ProductHostForm
            return await stockRepository.upsertProduct(currentCompanyId, payload, editingProductId);
        },
        onSuccess: () => {
            toast({ title: "Sucesso", description: "Produto salvo com sucesso!" });
            queryClient.invalidateQueries({ queryKey: ['catalog-items'] });
            onClose();
        },
        onError: (err: any) => {
            toast({ title: "Erro", description: err.message, variant: "destructive" });
        }
    });
};
