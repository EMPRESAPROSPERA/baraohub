import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';
import { notifyN8nQuotationAsync } from '@/modules/comercial/vendas/utils/notifyN8nQuotation';

export interface StockItemCheck {
  quoteItemId: string;
  productId: string;
  productName: string;
  requestedQuantity: number;
  availableQuantity: number;
  isDofRequired: boolean;
  dofLoteId: string | null;
  isInsufficient: boolean;
}

export interface StockCheckResult {
  alreadyProcessed: boolean;
  canProceed: boolean;
  items: StockItemCheck[];
  insufficientItems: StockItemCheck[];
}

export interface DeductionResult {
  success: boolean;
  movementsCreated: number;
  errors: string[];
}

export function useApproveAndDeductStock(companyId: string | undefined) {
  const [isChecking, setIsChecking] = useState(false);
  const [isDeducting, setIsDeducting] = useState(false);
  const queryClient = useQueryClient();

  const checkStock = useCallback(async (quoteId: string): Promise<StockCheckResult> => {
    if (!companyId) throw new Error('Empresa não identificada');

    setIsChecking(true);
    try {
      // Idempotency check: see if movements already exist for this quote
      const { data: existingMovements } = await supabase
        .from(TABLES.STOCK_MOVEMENTS)
        .select('id')
        .eq('order_reference', quoteId)
        .eq('hub_company_id', companyId)
        .limit(1);

      if (existingMovements && existingMovements.length > 0) {
        return {
          alreadyProcessed: true,
          canProceed: true,
          items: [],
          insufficientItems: [],
        };
      }

      // Fetch quote items
      const { data: quoteItems, error: itemsError } = await supabase
        .from(TABLES.PROPOSAL_ITEMS)
        .select('id, product_id, product_name, quantity, dof_lote_id, unit')
        .eq('quote_id', quoteId);

      if (itemsError) throw new Error(`Erro ao buscar itens: ${itemsError.message}`);
      if (!quoteItems || quoteItems.length === 0) {
        return { alreadyProcessed: false, canProceed: true, items: [], insufficientItems: [] };
      }

      const items: StockItemCheck[] = [];

      for (const item of quoteItems) {
        // Skip items without product_id (manual/custom items)
        if (!item.product_id) continue;

        const isDofRequired = !!item.dof_lote_id;
        let availableQuantity = Infinity;

        if (isDofRequired) {
          // Query DOF cargas for available stock (FIFO will be handled by the RPC)
          const { data: dofCargas } = await supabase
            .from(TABLES.DOF_CARGAS_ERP)
            .select('remaining_quantity')
            .eq('product_id', item.product_id)
            .eq('hub_company_id', companyId)
            .gt('remaining_quantity', 0);

          availableQuantity = (dofCargas || []).reduce(
            (sum: number, c: unknown) => sum + (Number(c.remaining_quantity) || 0),
            0
          );
        }

        const check: StockItemCheck = {
          quoteItemId: item.id,
          productId: item.product_id,
          productName: item.product_name || 'Produto sem nome',
          requestedQuantity: item.quantity,
          availableQuantity,
          isDofRequired,
          dofLoteId: item.dof_lote_id || null,
          isInsufficient: isDofRequired && availableQuantity < item.quantity,
        };

        items.push(check);
      }

      const insufficientItems = items.filter((i) => i.isInsufficient);

      return {
        alreadyProcessed: false,
        canProceed: insufficientItems.length === 0,
        items,
        insufficientItems,
      };
    } finally {
      setIsChecking(false);
    }
  }, [companyId]);

  const executeDeduction = useCallback(async (
    quoteId: string,
    forceDeduct = false
  ): Promise<DeductionResult> => {
    if (!companyId) throw new Error('Empresa não identificada');

    setIsDeducting(true);
    try {
      // Re-check idempotency
      const { data: existingMovements } = await supabase
        .from(TABLES.STOCK_MOVEMENTS)
        .select('id')
        .eq('order_reference', quoteId)
        .eq('hub_company_id', companyId)
        .limit(1);

      if (existingMovements && existingMovements.length > 0) {
        return { success: true, movementsCreated: 0, errors: [] };
      }

      // Fetch fresh items
      const { data: quoteItems, error: itemsError } = await supabase
        .from(TABLES.PROPOSAL_ITEMS)
        .select('id, product_id, product_name, quantity, dof_lote_id, unit, unit_price')
        .eq('quote_id', quoteId);

      if (itemsError) throw new Error(`Erro ao buscar itens: ${itemsError.message}`);

      const { data: userData } = await supabase.auth.getUser();
      const userId = userData?.user?.id;
      if (!userId) throw new Error('Usuário não autenticado');

      let movementsCreated = 0;
      const errors: string[] = [];

      for (const item of quoteItems || []) {
        // Skip items without product_id (manual/custom)
        if (!item.product_id) continue;

        const isDofRequired = !!item.dof_lote_id;

        try {
          // Insert stock movement (saida)
          const { data: movementData, error: movError } = await supabase
            .from(TABLES.STOCK_MOVEMENTS)
            .insert({
              product_id: item.product_id,
              user_id: userId,
              movement_type: 'saida',
              quantity: item.quantity,
              reason: 'orcamento_convertido',
              order_reference: quoteId,
              unit_price: item.unit_price || null,
              hub_company_id: companyId,
            })
            .select('id')
            .single();

          if (movError) {
            errors.push(`Erro ao criar movimento para ${item.product_name}: ${movError.message}`);
            continue;
          }

          const movementId = movementData?.id;

          // DOF FIFO allocation via RPC
          if (isDofRequired && movementId) {
            try {
              const { error: rpcError } = await supabase.rpc('fn_process_dof_saida', {
                p_product_id: item.product_id,
                p_quantity: item.quantity,
                p_exit_type: 'venda',
                p_exit_date: new Date().toISOString().split('T')[0],
                p_hub_company_id: companyId,
                p_created_by: userId,
                p_notes: `Saída automática - Orçamento ${quoteId.slice(0, 8)}`,
                p_manual_carga_ids: null,
                p_movement_id: movementId,
              });

              if (rpcError) {
                if (forceDeduct) {
                  errors.push(`DOF FIFO falhou para ${item.product_name} (venda a descoberto): ${rpcError.message}`);
                } else {
                  errors.push(`DOF FIFO falhou para ${item.product_name}: ${rpcError.message}`);
                  continue;
                }
              }
            } catch (rpcErr: unknown) {
              if (forceDeduct) {
                errors.push(`DOF FIFO erro para ${item.product_name} (venda a descoberto): ${rpcErr.message}`);
              } else {
                errors.push(`DOF FIFO erro para ${item.product_name}: ${rpcErr.message}`);
                continue;
              }
            }
          }

          movementsCreated++;
        } catch (err: unknown) {
          errors.push(`Erro inesperado para ${item.product_name}: ${err.message}`);
        }
      }

      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['stock-movements'] });
      queryClient.invalidateQueries({ queryKey: ['dof-cargas', companyId] });
      queryClient.invalidateQueries({ queryKey: ['dof-saidas', companyId] });
      queryClient.invalidateQueries({ queryKey: ['v-stock-by-dof', companyId] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['quotations'] });

      // Fire-and-forget: notify n8n about approval
      const { data: quote } = await supabase
        .from(TABLES.PROPOSALS)
        .select('customer_name, customer_phone, customer_email, total, quote_items')
        .eq('id', quoteId)
        .single();

      if (quote && movementsCreated > 0) {
        notifyN8nQuotationAsync({
          quotation_id: quoteId,
          event: 'approved',
          client_name: quote.customer_name || 'Cliente',
          client_phone: quote.customer_phone,
          client_email: quote.customer_email,
          total_value: quote.total || 0,
          status: 'approved',
          items: (quote.quote_items || []).map((item: unknown) => ({
            product_name: item.product_name,
            quantity: item.quantity,
            unit_price: item.unit_price,
          })),
        });
      }

      return {
        success: errors.length === 0 || forceDeduct,
        movementsCreated,
        errors,
      };
    } finally {
      setIsDeducting(false);
    }
  }, [companyId, queryClient]);

  return { checkStock, executeDeduction, isChecking, isDeducting };
}
