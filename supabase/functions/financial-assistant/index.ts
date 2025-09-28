import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const openaiApiKey = Deno.env.get('OPENAI_API_KEY')!;

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const { message, companyId } = await req.json();

    console.log('Processing financial assistant request:', { message, companyId });

    // Buscar dados financeiros da empresa
    const [
      { data: cashEntries },
      { data: bankAccounts },
      { data: monthlyTargets },
      { data: chartAccounts },
      { data: costCenters },
      { data: company }
    ] = await Promise.all([
      supabase.from('cash_entries').select('*').eq('company_id', companyId).order('date', { ascending: false }).limit(100),
      supabase.from('bank_accounts').select('*').eq('company_id', companyId),
      supabase.from('monthly_targets').select('*').eq('company_id', companyId).order('year', { ascending: false }).order('month', { ascending: false }).limit(12),
      supabase.from('chart_of_accounts').select('*').eq('company_id', companyId),
      supabase.from('cost_centers').select('*').eq('company_id', companyId),
      supabase.from('companies').select('name').eq('id', companyId).single()
    ]);

    // Calcular métricas financeiras
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();
    
    const thisMonthEntries = cashEntries?.filter(entry => {
      const entryDate = new Date(entry.date);
      return entryDate.getMonth() + 1 === currentMonth && entryDate.getFullYear() === currentYear;
    }) || [];

    const revenues = thisMonthEntries.filter(e => e.type === 'receita');
    const expenses = thisMonthEntries.filter(e => e.type === 'despesa');
    
    const totalRevenue = revenues.reduce((sum, e) => sum + parseFloat(e.amount || '0'), 0);
    const totalExpenses = expenses.reduce((sum, e) => sum + parseFloat(e.amount || '0'), 0);
    const balance = totalRevenue - totalExpenses;

    const currentTarget = monthlyTargets?.find(t => t.month === currentMonth && t.year === currentYear);
    
    // Preparar contexto para IA
    const financialContext = {
      company: company?.name || 'Empresa',
      period: `${currentMonth}/${currentYear}`,
      metrics: {
        revenue: totalRevenue,
        expenses: totalExpenses,
        balance: balance,
        revenueTarget: currentTarget?.revenue_target || 0,
        salesTarget: currentTarget?.sales_target || 0
      },
      bankAccounts: bankAccounts?.length || 0,
      totalBankBalance: bankAccounts?.reduce((sum, acc) => sum + parseFloat(acc.current_balance || '0'), 0) || 0,
      chartAccountsCount: chartAccounts?.length || 0,
      costCentersCount: costCenters?.length || 0,
      recentTransactions: thisMonthEntries.length
    };

    // Chamar OpenAI
    const systemPrompt = `Você é um assistente financeiro especializado da ${company?.name || 'empresa'}. 

Dados financeiros atuais:
- Período: ${financialContext.period}
- Receita do mês: R$ ${financialContext.metrics.revenue.toLocaleString('pt-BR')}
- Despesas do mês: R$ ${financialContext.metrics.expenses.toLocaleString('pt-BR')}
- Saldo do mês: R$ ${financialContext.metrics.balance.toLocaleString('pt-BR')}
- Meta de receita: R$ ${financialContext.metrics.revenueTarget.toLocaleString('pt-BR')}
- Meta de vendas: ${financialContext.metrics.salesTarget}
- Saldo total dos bancos: R$ ${financialContext.totalBankBalance.toLocaleString('pt-BR')}
- Contas bancárias: ${financialContext.bankAccounts}
- Transações recentes: ${financialContext.recentTransactions}
- Plano de contas: ${financialContext.chartAccountsCount} contas
- Centros de custo: ${financialContext.costCentersCount} centros

Responda de forma profissional, analítica e prática. Forneça insights acionáveis e recomendações baseadas nos dados reais. Use formatação em markdown para melhor visualização.`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: message }
        ],
        max_tokens: 1000,
        temperature: 0.7,
      }),
    });

    const data = await response.json();
    const aiResponse = data.choices[0].message.content;

    console.log('AI response generated successfully');

    return new Response(JSON.stringify({ 
      response: aiResponse,
      context: financialContext 
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in financial assistant:', error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : 'Unknown error',
      response: 'Desculpe, houve um erro ao processar sua solicitação. Tente novamente.' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});