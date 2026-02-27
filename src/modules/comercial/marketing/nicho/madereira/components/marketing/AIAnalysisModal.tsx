
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Textarea } from "@/core/ui/library/textarea";
import { Card, CardContent } from "@/core/ui/library/card";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Brain, Loader2, Send, Sparkles } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/core/ui/hooks/useToast";
import { formatCurrency } from '../../utils/formatters';

interface AIAnalysisModalProps {
  isOpen: boolean;
  onClose: () => void;
  analyticsData: unknown;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export function AIAnalysisModal({ isOpen, onClose, analyticsData }: AIAnalysisModalProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const sendToAI = async (userMessage: string) => {
    setIsLoading(true);
    
    try {
      // Preparar contexto dos dados para a IA
      const context = {
        summary: analyticsData.summary,
        platformBreakdown: analyticsData.platformBreakdown,
        recentPerformance: analyticsData.performanceData.slice(-7), // Últimos 7 dias
        totalCampaigns: analyticsData.rawInsights.length
      };

      const systemPrompt = `Você é um assistente de marketing digital especializado em análise de campanhas publicitárias. 

Analise os dados de campanha fornecidos e forneça insights estratégicos, sugestões de otimização e recomendações específicas.

Dados atuais da campanha:
- Total de Impressões: ${context.summary.totalImpressions.toLocaleString('pt-BR')}
- Total de Cliques: ${context.summary.totalClicks.toLocaleString('pt-BR')} (CTR: ${context.summary.overallCTR.toFixed(2)}%)
- Total de Leads: ${context.summary.totalLeads.toLocaleString('pt-BR')} (Conversão: ${context.summary.overallConversionRate.toFixed(2)}%)
- Investimento Total: ${formatCurrency(context.summary.totalCost)}
- CPL: ${formatCurrency(context.summary.overallCPL)}

Performance por canal:
${Object.entries(context.platformBreakdown).map(([platform, data]: [string, unknown]) => 
  `- ${platform}: ${data.leads} leads, R$ ${data.cost.toFixed(2)} investido`
).join('\n')}

Considere benchmarks do mercado brasileiro:
- CTR ideal: 1.5-3%
- Taxa de conversão ideal: 8-15%
- CPL aceitável: R$ 20-80 (dependendo do setor)

Forneça análises em português, seja específico com os números e sugira ações práticas.`;

      const { data, error } = await supabase.functions.invoke('ai-marketing-analysis', {
        body: {
          systemPrompt,
          userMessage,
          analyticsContext: context
        }
      });

      if (error) throw error;

      const assistantMessage: ChatMessage = {
        role: 'assistant',
        content: data.analysis,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error: unknown) {
      console.error('Erro ao consultar IA:', error);
      toast({
        title: "Erro na análise com IA",
        description: error.message || "Não foi possível processar sua solicitação",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      role: 'user',
      content: inputMessage.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    const messageToSend = inputMessage.trim();
    setInputMessage('');

    await sendToAI(messageToSend);
  };

  const handleQuickAnalysis = async () => {
    const quickPrompt = "Faça uma análise completa da performance atual das campanhas. Identifique pontos fortes, pontos fracos e sugira 3 ações prioritárias para melhorar os resultados.";
    
    const userMessage: ChatMessage = {
      role: 'user',
      content: quickPrompt,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    await sendToAI(quickPrompt);
  };

  const formatTimestamp = (timestamp: Date) => {
    return timestamp.toLocaleTimeString('pt-BR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            Análise com IA - Assistente de Marketing
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 flex flex-col gap-4">
          {/* Área de mensagens */}
          <ScrollArea className="flex-1 border rounded-lg p-4">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center space-y-4">
                <Sparkles className="h-12 w-12 text-muted-foreground" />
                <div>
                  <h3 className="text-lg font-semibold">Análise Inteligente de Campanhas</h3>
                  <p className="text-muted-foreground">
                    Pergunte sobre performance, otimizações ou estratégias para suas campanhas
                  </p>
                </div>
                <Button onClick={handleQuickAnalysis} variant="outline" className="gap-2">
                  <Brain className="h-4 w-4" />
                  Análise Rápida Automática
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((message, index) => (
                  <div
                    key={index}
                    className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <Card className={`max-w-[70%] ${
                      message.role === 'user' 
                        ? 'bg-primary text-primary-foreground' 
                        : 'bg-muted'
                    }`}>
                      <CardContent className="p-3">
                        <div className="whitespace-pre-wrap text-sm">
                          {message.content}
                        </div>
                        <div className={`text-xs mt-2 opacity-70`}>
                          {formatTimestamp(message.timestamp)}
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                ))}
                {isLoading && (
                  <div className="flex justify-start">
                    <Card className="bg-muted">
                      <CardContent className="p-3">
                        <div className="flex items-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span className="text-sm">Analisando dados...</span>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}
              </div>
            )}
          </ScrollArea>

          {/* Input de mensagem */}
          <div className="flex gap-2">
            <Textarea
              placeholder="Pergunte sobre performance, sugestões de otimização, análise de canais..."
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
              className="resize-none"
              rows={3}
              disabled={isLoading}
            />
            <Button 
              onClick={handleSendMessage}
              disabled={!inputMessage.trim() || isLoading}
              className="self-end"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
