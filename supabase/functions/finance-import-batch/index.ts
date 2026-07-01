/**
 * finance-import-batch
 * Insere lotes de transações financeiras direto em mod_finance.cash_entries
 * (tabela lida pela view vw_mod_finance_transactions e por todos os hooks
 * de Lançamentos / Fluxo de Caixa / DRE) usando service_role.
 *
 * Segurança:
 * - valida JWT do usuário via getClaims()
 * - verifica que o usuário tem acesso ao hub_company_id (core.core_user_companies ou superadmin/admin)
 * - deduplica por (hub_company_id, source_ref) usando o índice único ux_cash_entries_company_source_ref
 * - respostas incluem `inserted`, `skipped_duplicates` e `failed` para o toast do frontend
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

interface ImportPayload {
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

interface ImportResult {
  inserted: number;
  skipped_duplicates: number;
  failed: number;
  errors: Array<{ ref: string; message: string }>;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
    const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
    const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    // Cliente para validar JWT
    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });

    const token = authHeader.replace('Bearer ', '');
    const { data: claimsData, error: claimsError } = await userClient.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const userId = claimsData.claims.sub as string;

    const body = await req.json();
    const payloads: ImportPayload[] = Array.isArray(body?.payloads) ? body.payloads : [];
    if (payloads.length === 0) {
      return new Response(
        JSON.stringify({ inserted: 0, skipped_duplicates: 0, failed: 0, errors: [] } as ImportResult),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Cliente admin (service_role) para acessar mod_finance
    const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
      auth: { persistSession: false },
      db: { schema: 'mod_finance' as any },
    });
    // Cliente admin no schema public (para views vw_core_profiles e vw_core_user_companies)
    const adminPublic = createClient(SUPABASE_URL, SERVICE_KEY, {
      auth: { persistSession: false },
    });

    // Verificar acesso do usuário aos hub_company_id presentes nos payloads
    const distinctCompanies = Array.from(new Set(payloads.map((p) => p.hub_company_id)));

    // 1) checar se é superadmin/admin via view pública
    const { data: profile, error: profErr } = await adminPublic
      .from('vw_core_profiles')
      .select('role')
      .eq('user_id', userId)
      .maybeSingle();
    if (profErr) {
      console.error('[finance-import-batch] erro lendo vw_core_profiles:', profErr.message);
    }
    const isAdmin =
      profile?.role === 'superadmin' || profile?.role === 'admin';

    console.log('[finance-import-batch] user:', userId, 'role:', profile?.role, 'isAdmin:', isAdmin, 'companies:', distinctCompanies);

    if (!isAdmin) {
      const { data: ucs, error: ucsErr } = await adminPublic
        .from('vw_core_user_companies')
        .select('company_id')
        .eq('user_id', userId);
      if (ucsErr) {
        console.error('[finance-import-batch] erro lendo vw_core_user_companies:', ucsErr.message);
      }
      const allowed = new Set((ucs || []).map((r: any) => r.company_id));
      const denied = distinctCompanies.filter((c) => !allowed.has(c));
      if (denied.length > 0) {
        return new Response(
          JSON.stringify({ error: 'Forbidden: no access to hub_company_id', denied, role: profile?.role ?? null }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    const result: ImportResult = { inserted: 0, skipped_duplicates: 0, failed: 0, errors: [] };

    // Mapear payloads para colunas de mod_finance.cash_entries (tabela que a UI lê via vw_mod_finance_transactions).
    // O campo `account` é NOT NULL em cash_entries — usar fallback quando ausente.
    // external_ref é gravado em source_ref (chave natural do lançamento importado).
    const rows = payloads.map((p) => ({
      hub_company_id: p.hub_company_id,
      type: p.type,
      amount: p.amount,
      description: p.description ?? null,
      account:
        ((p.account ?? '').toString().trim() ||
          (p.description ?? '').toString().trim() ||
          'IMPORTADO').substring(0, 200),
      date: p.date,
      payment_date: p.payment_date ?? p.date,
      status: p.status ?? 'pago',
      bank_account_id: p.bank_account_id ?? null,
      chart_account_id: p.chart_account_id ?? null,
      cost_center_id: p.cost_center_id ?? null,
      document_number: p.document_number ?? null,
      source_ref: p.external_ref,
    }));

    // Contar quantos já existem (por (hub_company_id, source_ref)) para reportar skipped_duplicates.
    const refsByCompany = new Map<string, string[]>();
    for (const r of rows) {
      if (!r.source_ref) continue;
      const arr = refsByCompany.get(r.hub_company_id) ?? [];
      arr.push(r.source_ref);
      refsByCompany.set(r.hub_company_id, arr);
    }
    const existingRefs = new Set<string>();
    for (const [companyId, refs] of refsByCompany.entries()) {
      // paginar em blocos de 500 para evitar URL muito longa
      for (let i = 0; i < refs.length; i += 500) {
        const chunk = refs.slice(i, i + 500);
        const { data: existing, error: existErr } = await admin
          .from('cash_entries')
          .select('source_ref')
          .eq('hub_company_id', companyId)
          .in('source_ref', chunk);
        if (existErr) {
          console.error('[finance-import-batch] erro checando duplicatas:', existErr.message);
          continue;
        }
        for (const row of existing || []) {
          existingRefs.add(`${companyId}::${(row as any).source_ref}`);
        }
      }
    }

    const rowsToInsert = rows.filter(
      (r) => !r.source_ref || !existingRefs.has(`${r.hub_company_id}::${r.source_ref}`)
    );
    result.skipped_duplicates = rows.length - rowsToInsert.length;

    if (rowsToInsert.length === 0) {
      console.log('[finance-import-batch] nada a inserir; todos duplicados:', result.skipped_duplicates);
      return new Response(JSON.stringify(result), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Upsert em lote, ignorando qualquer duplicata que passe pela checagem prévia (idempotência).
    const { data: inserted, error: batchError } = await admin
      .from('cash_entries')
      .upsert(rowsToInsert, {
        onConflict: 'hub_company_id,source_ref',
        ignoreDuplicates: true,
      })
      .select('id');

    if (!batchError && inserted) {
      result.inserted = inserted.length;
      // linhas que o upsert descartou por conflito de índice único
      const upsertSkipped = rowsToInsert.length - inserted.length;
      if (upsertSkipped > 0) result.skipped_duplicates += upsertSkipped;
    } else {
      if (batchError) {
        console.error('[finance-import-batch] batch upsert error:', batchError);
      }
      // fallback: 1 por 1 para isolar erros
      for (const r of rowsToInsert) {
        const { data: one, error: singleErr } = await admin
          .from('cash_entries')
          .upsert(r, { onConflict: 'hub_company_id,source_ref', ignoreDuplicates: true })
          .select('id');
        if (singleErr) {
          // 23505 = unique_violation → duplicata
          if ((singleErr as any).code === '23505') {
            result.skipped_duplicates++;
          } else {
            result.failed++;
            result.errors.push({
              ref: String(r.source_ref),
              message: singleErr.message || 'Insert falhou',
            });
            console.error('[finance-import-batch] single insert error:', singleErr.message, 'ref:', r.source_ref);
          }
        } else if (!one || one.length === 0) {
          // upsert ignorou como duplicata sem erro
          result.skipped_duplicates++;
        } else {
          result.inserted++;
        }
      }
    }

    console.log('[finance-import-batch] resultado:', JSON.stringify(result));

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e: any) {
    console.error('[finance-import-batch] erro:', e);
    return new Response(
      JSON.stringify({ error: e?.message || 'Internal error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
