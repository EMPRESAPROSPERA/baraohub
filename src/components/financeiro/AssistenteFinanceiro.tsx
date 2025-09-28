import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Bot, Send, User, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface AssistenteFinanceiroProps {
  companyId: string;
  companyName?: string;
}

// ID do seu assistente JANE FINANÇAS
const ASSISTANT_ID = "asst_mD5NVuL4pgih5rqx9GVGEr1K";

export const AssistenteFinanceiro: React.FC<AssistenteFinanceiroProps> = ({ 
  companyId, 
  companyName 
}) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: `Olá! Sou Jane, sua assistente financeira especializada em empresas de madeira. Posso ajudar você com análises financeiras, diagnósticos, soluções práticas e decisões estratégicas para ${companyName || 'sua empresa'}. Como posso ajudar hoje?`,
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [threadId, setThreadId] = useState<string | null>(null);
  const { toast } = useToast();

  // Buscar dados financeiros para contexto
  const { data: cashEntries } = useQuery({
    queryKey: ['cash-entries', companyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('cash_entries')
        .select('*')
        .eq('company_id', companyId)
        .order('date', { ascending: false })
        .limit(50);
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!companyId,
  });

  const { data: bankAccounts } = useQuery({
    queryKey: ['bank-accounts', companyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('bank_accounts')
        .select('*')
        .eq('company_id', companyId);
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!companyId,
  });

  // Criar contexto financeiro para o assistente
  const createFinancialContext = () => {
    if (!cashEntries || !bankAccounts) return '';

    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();
    
    const thisMonthEntries = cashEntries.filter(entry => {
      const entryDate = new Date(entry.date);
      return entryDate.getMonth() + 1 === currentMonth && entryDate.getFullYear() === currentYear;
    });

    const revenues = thisMonthEntries.filter(e => e.type === 'receita');
    const expenses = thisMonthEntries.filter(e => e.type === 'despesa');
    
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

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    if (!apiKey) {
      toast({
        title: "API Key necessária",
        description: "Por favor, insira sua chave da API OpenAI para continuar.",
        variant: "destructive",
      });
      return;
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      // Criar thread se não existir
      let currentThreadId = threadId;
      if (!currentThreadId) {
        const threadResponse = await fetch('https://api.openai.com/v1/threads', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'OpenAI-Beta': 'assistants=v2'
          }
        });

        if (!threadResponse.ok) {
          throw new Error('Falha ao criar thread');
        }

        const threadData = await threadResponse.json();
        currentThreadId = threadData.id;
        setThreadId(currentThreadId);
      }

      // Adicionar contexto financeiro + mensagem do usuário
      const contextualMessage = `${createFinancialContext()}\n\nPERGUNTA DO USUÁRIO: ${input}`;

      // Adicionar mensagem à thread
      await fetch(`https://api.openai.com/v1/threads/${currentThreadId}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'OpenAI-Beta': 'assistants=v2'
        },
        body: JSON.stringify({
          role: 'user',
          content: contextualMessage
        })
      });

      // Executar o assistente
      const runResponse = await fetch(`https://api.openai.com/v1/threads/${currentThreadId}/runs`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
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
        
        const statusResponse = await fetch(`https://api.openai.com/v1/threads/${currentThreadId}/runs/${run.id}`, {
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'OpenAI-Beta': 'assistants=v2'
          }
        });
        
        run = await statusResponse.json();
      }

      if (run.status === 'completed') {
        // Buscar mensagens
        const messagesResponse = await fetch(`https://api.openai.com/v1/threads/${currentThreadId}/messages`, {
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'OpenAI-Beta': 'assistants=v2'
          }
        });

        const messagesData = await messagesResponse.json();
        const lastMessage = messagesData.data[0];
        
        if (lastMessage && lastMessage.content[0]?.text) {
          const assistantMessage: Message = {
            id: (Date.now() + 1).toString(),
            role: 'assistant',
            content: lastMessage.content[0].text.value,
            timestamp: new Date()
          };

          setMessages(prev => [...prev, assistantMessage]);
        }
      } else {
        throw new Error(`Erro na execução: ${run.status}`);
      }

    } catch (error) {
      console.error('Erro ao enviar mensagem:', error);
      toast({
        title: "Erro",
        description: "Não foi possível processar sua mensagem. Verifique sua API key e tente novamente.",
        variant: "destructive",
      });

      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'Desculpe, houve um erro ao processar sua solicitação. Verifique sua chave API e tente novamente.',
        timestamp: new Date()
      };

      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const formatMessage = (content: string) => {
    // Simple markdown formatting
    return content
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/\n/g, '<br/>');
  };

  return (
    <div className="space-y-4">
      <Card className={`border-2 ${apiKey ? 'border-green-200 bg-green-50' : 'border-orange-200 bg-orange-50'}`}>
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <Bot className={`h-5 w-5 ${apiKey ? 'text-green-600' : 'text-orange-600'}`} />
            <div className="flex-1">
              <Input
                type="password"
                placeholder={apiKey ? "API Key configurada" : "Cole sua OpenAI API Key aqui para ativar Jane..."}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="bg-white"
              />
            </div>
            {apiKey && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setApiKey('')}
                className="text-red-600 hover:text-red-700"
              >
                Remover
              </Button>
            )}
          </div>
          <p className={`text-xs mt-2 ${apiKey ? 'text-green-600' : 'text-orange-600'}`}>
            {apiKey 
              ? "✓ Jane está conectada e pronta para ajudar!" 
              : "Sua API key é mantida apenas na sessão e nunca armazenada."
            }
          </p>
        </CardContent>
      </Card>

      <Card className="h-[600px] flex flex-col">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-primary" />
            Jane - Assistente Financeiro
            {apiKey && <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">Conectada</span>}
          </CardTitle>
        </CardHeader>
      
      <CardContent className="flex-1 flex flex-col p-0">
        <ScrollArea className="flex-1 px-4">
          <div className="space-y-4 pb-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex gap-3 ${
                  message.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                {message.role === 'assistant' && (
                  <Avatar className="h-8 w-8 bg-primary/10">
                    <AvatarFallback>
                      <Bot className="h-4 w-4 text-primary" />
                    </AvatarFallback>
                  </Avatar>
                )}
                
                <div
                  className={`max-w-[80%] rounded-lg px-3 py-2 ${
                    message.role === 'user'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted'
                  }`}
                >
                  <div
                    dangerouslySetInnerHTML={{
                      __html: formatMessage(message.content)
                    }}
                    className="text-sm"
                  />
                  <div className="text-xs opacity-70 mt-1">
                    {message.timestamp.toLocaleTimeString('pt-BR', {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </div>
                </div>

                {message.role === 'user' && (
                  <Avatar className="h-8 w-8 bg-secondary">
                    <AvatarFallback>
                      <User className="h-4 w-4" />
                    </AvatarFallback>
                  </Avatar>
                )}
              </div>
            ))}
            
            {isLoading && (
              <div className="flex justify-start gap-3">
                <Avatar className="h-8 w-8 bg-primary/10">
                  <AvatarFallback>
                    <Bot className="h-4 w-4 text-primary" />
                  </AvatarFallback>
                </Avatar>
                <div className="bg-muted rounded-lg px-3 py-2">
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span className="text-sm">Analisando...</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        <div className="border-t p-4">
          <div className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={apiKey ? "Digite sua pergunta sobre finanças..." : "Configure sua API key primeiro..."}
              disabled={isLoading || !apiKey}
              className="flex-1"
            />
            <Button 
              onClick={sendMessage} 
              disabled={!input.trim() || isLoading || !apiKey}
              size="icon"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
          
          {apiKey && (
            <div className="mt-2">
              <div className="flex flex-wrap gap-1">
                {[
                  "Análise do mês atual",
                  "Como está o fluxo de caixa?",
                  "Sugestões de economia",
                  "Meta vs realizado"
                ].map((suggestion) => (
                  <Button
                    key={suggestion}
                    variant="outline"
                    size="sm"
                    onClick={() => setInput(suggestion)}
                    disabled={isLoading}
                    className="text-xs"
                  >
                    {suggestion}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
    </div>
  );
};