import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY');

    if (!OPENAI_API_KEY) {
      throw new Error('OpenAI API key não configurada');
    }

    const { action, companyId, companyName, message, threadId } = await req.json();
    
    // Criar cliente Supabase
    const supabase = createClient(SUPABASE_URL!, SUPABASE_ANON_KEY!);
    
    // Buscar dados financeiros para contexto
    const { data: cashEntries } = await supabase
      .from('cash_entries')
      .select('*')
      .eq('company_id', companyId)
      .order('date', { ascending: false })
      .limit(50);

    const { data: bankAccounts } = await supabase
      .from('bank_accounts')
      .select('*')
      .eq('company_id', companyId);

    // Criar contexto financeiro
    const createFinancialContext = () => {
      if (!cashEntries || !bankAccounts) return '';

      const currentMonth = new Date().getMonth() + 1;
      const currentYear = new Date().getFullYear();
      
      const thisMonthEntries = cashEntries.filter(entry => {
        const entryDate = new Date(entry.date);
        return entryDate.getMonth() + 1 === currentMonth && entryDate.getFullYear() === currentYear;
      });

      const revenues = thisMonthEntries.filter(e => e.type === 'in');
      const expenses = thisMonthEntries.filter(e => e.type === 'out');
      
      const totalRevenue = revenues.reduce((sum, e) => sum + parseFloat(String(e.amount || '0')), 0);
      const totalExpenses = expenses.reduce((sum, e) => sum + parseFloat(String(e.amount || '0')), 0);
      const balance = totalRevenue - totalExpenses;
      const totalBankBalance = bankAccounts.reduce((sum, acc) => sum + parseFloat(String(acc.current_balance || '0')), 0);

      return `
CONTEXTO FINANCEIRO DA EMPRESA ${companyName || 'ATUAL'}:

📊 DADOS DO MÊS ATUAL (${currentMonth}/${currentYear}):
- Receitas: R$ ${totalRevenue.toLocaleString('pt-BR')}
- Despesas: R$ ${totalExpenses.toLocaleString('pt-BR')}
- Saldo do mês: R$ ${balance.toLocaleString('pt-BR')}

🏦 SITUAÇÃO BANCÁRIA:
- Saldo total nos bancos: R$ ${totalBankBalance.toLocaleString('pt-BR')}
- Contas bancárias ativas: ${bankAccounts.length}

📈 TRANSAÇÕES RECENTES: ${thisMonthEntries.length} movimentações este mês

Use esses dados reais para suas análises e recomendações.
      `.trim();
    };

    const ASSISTANT_ID = "asst_mD5NVuL4pgih5rqx9GVGEr1K";

    if (action === 'create_thread') {
      const threadResponse = await fetch('https://api.openai.com/v1/threads', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${OPENAI_API_KEY}`,
          'Content-Type': 'application/json',
          'OpenAI-Beta': 'assistants=v2'
        }
      });

      if (!threadResponse.ok) {
        throw new Error('Falha ao criar thread');
      }

      const threadData = await threadResponse.json();
      return new Response(JSON.stringify(threadData), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'send_message') {
      // Adicionar contexto financeiro + mensagem do usuário
      const contextualMessage = `${createFinancialContext()}\n\nPERGUNTA DO USUÁRIO: ${message}`;

      // Adicionar mensagem à thread
      await fetch(`https://api.openai.com/v1/threads/${threadId}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${OPENAI_API_KEY}`,
          'Content-Type': 'application/json',
          'OpenAI-Beta': 'assistants=v2'
        },
        body: JSON.stringify({
          role: 'user',
          content: contextualMessage
        })
      });

      // Executar o assistente
      const runResponse = await fetch(`https://api.openai.com/v1/threads/${threadId}/runs`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${OPENAI_API_KEY}`,
          'Content-Type': 'application/json',
          'OpenAI-Beta': 'assistants=v2'
        },
        body: JSON.stringify({
          assistant_id: ASSISTANT_ID
        })
      });

      if (!runResponse.ok) {
        throw new Error('Falha ao executar assistente');
      }

      const runData = await runResponse.json();
      
      // Aguardar conclusão
      let run = runData;
      while (run.status === 'queued' || run.status === 'in_progress') {
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        const statusResponse = await fetch(`https://api.openai.com/v1/threads/${threadId}/runs/${run.id}`, {
          headers: {
            'Authorization': `Bearer ${OPENAI_API_KEY}`,
            'OpenAI-Beta': 'assistants=v2'
          }
        });
        
        run = await statusResponse.json();
      }

      if (run.status === 'completed') {
        // Buscar mensagens
        const messagesResponse = await fetch(`https://api.openai.com/v1/threads/${threadId}/messages`, {
          headers: {
            'Authorization': `Bearer ${OPENAI_API_KEY}`,
            'OpenAI-Beta': 'assistants=v2'
          }
        });

        const messagesData = await messagesResponse.json();
        const lastMessage = messagesData.data[0];
        
        if (lastMessage && lastMessage.content[0]?.text) {
          return new Response(JSON.stringify({
            success: true,
            message: lastMessage.content[0].text.value
          }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }
      } else {
        throw new Error(`Erro na execução: ${run.status}`);
      }
    }

    throw new Error('Ação não reconhecida');

  } catch (error) {
    console.error('Erro no assistente financeiro:', error);
    return new Response(JSON.stringify({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Erro desconhecido'
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});