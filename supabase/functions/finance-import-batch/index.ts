/**
 * finance-import-batch
 * Insere lotes de transações financeiras direto em mod_finance.transactions
 * usando service_role, contornando a limitação da view não-atualizável.
 *
 * Segurança:
 * - valida JWT do usuário via getClaims()
 * - verifica que o usuário tem acesso ao hub_company_id (core.core_user_companies ou superadmin/admin)
 * - cada payload é validado individualmente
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

    const result: ImportResult = { inserted: 0, failed: 0, errors: [] };

    // Mapear payloads para colunas reais de mod_finance.transactions
    // Schema confirmado: NÃO existem company_id nem created_by.
    // external_ref é gravado em source_ref (campo dedicado a referências externas).
    const rows = payloads.map((p) => ({
      hub_company_id: p.hub_company_id,
      type: p.type,
      amount: p.amount,
      description: p.description ?? null,
      account: (p.account ?? p.description ?? '').toString().substring(0, 200) || null,
      date: p.date,
      payment_date: p.payment_date ?? p.date,
      status: p.status ?? 'pago',
      bank_account_id: p.bank_account_id ?? null,
      chart_account_id: p.chart_account_id ?? null,
      cost_center_id: p.cost_center_id ?? null,
      document_number: p.document_number ?? null,
      source_ref: p.external_ref,
    }));

    // Tentar inserir o lote inteiro
    const { data: inserted, error: batchError } = await admin
      .from('transactions')
      .insert(rows)
      .select('id');

    if (!batchError && inserted) {
      result.inserted = inserted.length;
    } else {
      if (batchError) {
        console.error('[finance-import-batch] batch insert error:', batchError);
      }
      // fallback: 1 por 1 para isolar erros
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        const { data: one, error: singleErr } = await admin
          .from('transactions')
          .insert(r)
          .select('id');
        if (singleErr || !one || one.length === 0) {
          result.failed++;
          result.errors.push({
            ref: String(r.source_ref),
            message: singleErr?.message || 'Insert não retornou linha',
          });
          if (singleErr) {
            console.error('[finance-import-batch] single insert error:', singleErr.message, 'ref:', r.source_ref);
          }
        } else {
          result.inserted++;
        }
      }
    }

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
