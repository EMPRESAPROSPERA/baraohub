/**
 * Hook para importação em lotes com:
 * - inserção sequencial em batches (não trava UI)
 * - barra de progresso
 * - cancelamento entre lotes
 * - deduplicação por external_ref (armazenado em document_number como fallback)
 */
import { useCallback, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface ImportPayload {
  hub_company_id: string;
  company_id: string;
  type: 'receita' | 'despesa';
  amount: number;
  description: string;
  account?: string | null;
  date: string;
  payment_date?: string | null;
  status?: string;
  bank_account_id?: string | null;
  chart_account_id?: string | null;
  cost_center_id?: string | null;
  document_number?: string | null;
  external_ref: string;
}

export interface BatchImportResult {
  inserted: number;
  duplicated: number;
  failed: number;
  errors: Array<{ ref: string; message: string }>;
}

interface Options {
  batchSize?: number;
  hubCompanyId: string;
  bankAccountId?: string;
  /** janela de datas para checagem de duplicados */
  dateRange?: { start: string; end: string };
}

export function useBatchImport() {
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const cancelRef = useRef(false);

  const cancel = useCallback(() => {
    cancelRef.current = true;
  }, []);

  const run = useCallback(
    async (payloads: ImportPayload[], opts: Options): Promise<BatchImportResult> => {
      const batchSize = opts.batchSize ?? 50;
      cancelRef.current = false;
      setImporting(true);
      setProgress({ current: 0, total: payloads.length });

      const result: BatchImportResult = { inserted: 0, duplicated: 0, failed: 0, errors: [] };

      try {
        // 1. Pré-carregar lançamentos existentes para deduplicação por external_ref
        // armazenamos o external_ref no campo document_number (compatível com a regra de INSERT da view).
        let existingRefs = new Set<string>();
        try {
          let q = supabase
            .from('vw_mod_finance_transactions')
            .select('document_number, date, amount, description, type')
            .eq('hub_company_id', opts.hubCompanyId);

          if (opts.bankAccountId) q = q.eq('bank_account_id', opts.bankAccountId);
          if (opts.dateRange) {
            q = q.gte('date', opts.dateRange.start).lte('date', opts.dateRange.end);
          }

          const { data } = await q;
          for (const r of data || []) {
            if (r.document_number) existingRefs.add(String(r.document_number));
          }
        } catch (err) {
          console.warn('[useBatchImport] Falha ao pré-carregar refs existentes:', err);
        }

        // 2. Filtrar duplicados localmente
        const toInsert: ImportPayload[] = [];
        for (const p of payloads) {
          if (existingRefs.has(p.external_ref)) {
            result.duplicated++;
          } else {
            toInsert.push(p);
            existingRefs.add(p.external_ref);
          }
        }

        // 3. Inserir em lotes via edge function (mod_finance.transactions é schema protegido)
        for (let i = 0; i < toInsert.length; i += batchSize) {
          if (cancelRef.current) break;
          const batchPayloads = toInsert.slice(i, i + batchSize);

          try {
            const { data, error } = await supabase.functions.invoke('finance-import-batch', {
              body: { payloads: batchPayloads },
            });

            if (error) {
              // erro de transporte / função → falha o lote inteiro
              result.failed += batchPayloads.length;
              result.errors.push({
                ref: 'batch',
                message: error.message || 'Falha ao invocar finance-import-batch',
              });
            } else if (data && typeof data === 'object') {
              const r = data as { inserted?: number; failed?: number; errors?: Array<{ ref: string; message: string }> };
              result.inserted += r.inserted ?? 0;
              result.failed += r.failed ?? 0;
              if (Array.isArray(r.errors)) result.errors.push(...r.errors);
            } else {
              result.failed += batchPayloads.length;
              result.errors.push({ ref: 'batch', message: 'Resposta inesperada da função' });
            }
          } catch (e: any) {
            result.failed += batchPayloads.length;
            result.errors.push({ ref: 'batch', message: e?.message || 'erro de lote' });
          }

          setProgress({ current: Math.min(i + batchSize, toInsert.length), total: payloads.length });
          await new Promise((r) => setTimeout(r, 10));
        }
      } finally {
        setImporting(false);
      }

      return result;
    },
    []
  );

  return { run, cancel, importing, progress };
}
