import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/core/ui/hooks/useToast";
import { stockRepository } from "@/modules/operacional/estoque/nicho/madereira/repositories/StockRepository";
import { CATALOG_VIRTUAL_FIELDS } from "@/modules/operacional/catalogo/comum/constants/virtualFields";
import {
    formatProductRegistrationErrors,
    validateMadeirasProductRegistration,
} from "@/modules/operacional/catalogo/nicho/madereira/utils/productRegistrationValidation";

export interface ProductMutationOptions {
    onClose?: () => void;
    showToast?: boolean;
}

// Fonte única de verdade para campos virtuais (ver constants/virtualFields.ts)
const VIRTUAL_FIELDS = CATALOG_VIRTUAL_FIELDS;

const VALIDATION_ONLY_FIELDS = [
    'product_kind',
    'productKind',
    'registration_kind',
    'registrationKind',
    'operational_type',
    'operationalType',
    'madeiras_product_type',
];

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

            // 0) Normalizar madeira_id / madeiraId → species_id (coluna canônica em mod_stock.catalog_items).
            // A coluna 'madeira_id' foi renomeada para 'species_id' (migration 20260206000002).
            // Este passo garante que QUALQUER caller (wizard, form legado, widgets dimensionais)
            // possa enviar 'madeira_id' sem quebrar com PGRST204. Móveis nunca envia esse campo,
            // então a guarda é no-op para o nicho de Móveis.
            const rawMadeira = (src as Record<string, unknown>).madeira_id ?? (src as Record<string, unknown>).madeiraId;
            if (rawMadeira !== undefined) {
                const normalized = (rawMadeira === '' || rawMadeira === 'none') ? null : rawMadeira;
                if ((src as Record<string, unknown>).species_id === undefined) {
                    (src as Record<string, unknown>).species_id = normalized;
                }
            }
            delete (src as Record<string, unknown>).madeira_id;
            delete (src as Record<string, unknown>).madeiraId;

            // Coerência: se o produto não é madeira, species_id deve ser null
            if ((src as Record<string, unknown>).is_wood === false) {
                (src as Record<string, unknown>).species_id = null;
            }

            // 1) Resolver aliases camelCase → snake_case (snake-case já existente tem prioridade)
            for (const [camel, snake] of ALIAS_MAP) {
                if (src[camel] !== undefined && src[snake] === undefined) {
                    src[snake] = src[camel];
                }
                delete src[camel];
            }

            // 2) Extrair categorias (N:N), measurements (N:N) e id de edição ANTES da sanitização
            const { id: _id, categoryIds, categories: categoriesIn, category_id: categoryIdIn, measurements: measurementsIn, ...rest } = src as Record<string, unknown> & {
                id?: unknown; categoryIds?: unknown; categories?: unknown; category_id?: unknown; measurements?: unknown;
            };
            const payloadEditingId = typeof _id === 'string' && _id.trim() !== '' ? _id : undefined;
            const categories = (categoryIds ?? categoriesIn ?? (
                typeof categoryIdIn === 'string' && categoryIdIn.trim() !== '' ? [categoryIdIn] : []
            )) as unknown[];
            const measurements = Array.isArray(measurementsIn) ? measurementsIn : [];

            const validationPayload: Record<string, unknown> = {
                ...rest,
                categories: Array.isArray(categories) ? categories : [],
                measurements,
                uom_code: (rest as Record<string, unknown>).uom_code || 'un',
            };
            const madeirasValidation = validateMadeirasProductRegistration(validationPayload, {
                hubCompanyId: currentCompanyId,
                companyCode: (data as Record<string, unknown>).company_code as string | undefined,
            });
            if (!madeirasValidation.canPublish) {
                throw new Error(formatProductRegistrationErrors(madeirasValidation.errors));
            }

            // 3) Remover campos virtuais/derivados que não existem na tabela física
            const droppedFields: string[] = [];
            for (const k of VIRTUAL_FIELDS) {
                if ((rest as Record<string, unknown>)[k] !== undefined) {
                    droppedFields.push(k);
                }
                delete (rest as Record<string, unknown>)[k];
            }
            for (const k of VALIDATION_ONLY_FIELDS) {
                if ((rest as Record<string, unknown>)[k] !== undefined) {
                    droppedFields.push(k);
                }
                delete (rest as Record<string, unknown>)[k];
            }
            if (droppedFields.length > 0) {
                console.warn('[useProductMutation] Campos descartados (sem coluna física / relacionais):', droppedFields);
            }

            // 4) Montar payload final, garantindo defaults mínimos.
            // categories/measurements são re-injetados aqui para o repository sincronizar N:N.
            const payload: Record<string, unknown> = {
                ...rest,
                uom_code: (rest as Record<string, unknown>).uom_code || 'un',
                categories: Array.isArray(categories) ? categories : [],
                measurements,
                is_active: data.is_active !== undefined ? data.is_active : true,
                planing_surcharge_percent: (rest as Record<string, unknown>).planing_surcharge_percent
                    ? Number((rest as Record<string, unknown>).planing_surcharge_percent)
                    : 0,
            };

            return await stockRepository.upsertProduct(currentCompanyId, payload, editingProductId ?? payloadEditingId);
        },
        onSuccess: async () => {
            if (showToast) {
                toast({ title: "Sucesso", description: "Produto salvo com sucesso!" });
            }
            // Refetch determinístico: garante que a grade já mostra o dado novo
            // antes do modal fechar, eliminando o sintoma de "não persistiu".
            await queryClient.invalidateQueries({ queryKey: ['catalog-items'] });
            await queryClient.refetchQueries({ queryKey: ['catalog-items'], type: 'active' });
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
