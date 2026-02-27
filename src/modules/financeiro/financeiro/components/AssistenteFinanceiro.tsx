import React, { useState } from 'react';
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Avatar, AvatarFallback } from "@/core/ui/library/avatar";
import { Bot, CheckCircle2, Loader2, Send, User } from 'lucide-react';
import { useToast } from "@/core/ui/hooks/useToast";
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
  const [threadId, setThreadId] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const { toast } = useToast();

  // Inicializar thread quando componente carrega
  React.useEffect(() => {
    const initializeThread = async () => {
      try {
        const { data, error } = await supabase.functions.invoke('financial-assistant', {
          body: { 
            action: 'create_thread',
            companyId,
            companyName 
          }
        });

        if (error) throw error;
        
        if (data?.id) {
          setThreadId(data.id);
          setIsConnected(true);
          toast({
            title: "Jane conectada",
            description: "Assistente financeiro pronto para usar!",
          });
        }
      } catch (error) {
        console.error('Erro ao inicializar assistente:', error);
        toast({
          title: "Erro de conexão",
          description: "Não foi possível conectar com Jane. Verifique se a API key está configurada nos secrets.",
          variant: "destructive",
        });
      }
    };

    if (companyId && !threadId) {
      initializeThread();
    }
  }, [companyId, companyName, threadId, toast]);

  const sendMessage = async () => {
    if (!input.trim() || isLoading || !threadId) return;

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
      const { data, error } = await supabase.functions.invoke('financial-assistant', {
        body: { 
          action: 'send_message',
          message: input,
          threadId,
          companyId,
          companyName 
        }
      });

      if (error) throw error;

      if (data?.success && data?.message) {
        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: data.message,
          timestamp: new Date()
        };

        setMessages(prev => [...prev, assistantMessage]);
      } else {
        throw new Error(data?.error || 'Erro na resposta do assistente');
      }

    } catch (error) {
      console.error('Erro ao enviar mensagem:', error);
      toast({
        title: "Erro",
        description: "Não foi possível processar sua mensagem. Verifique se a API key está configurada.",
        variant: "destructive",
      });

      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'Desculpe, houve um erro ao processar sua solicitação. Tente novamente.',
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
      <Card className={`border-2 ${isConnected ? 'border-green-200 bg-green-50' : 'border-orange-200 bg-orange-50'}`}>
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <Bot className={`h-5 w-5 ${isConnected ? 'text-green-600' : 'text-orange-600'}`} />
            <div className="flex-1">
              <p className={`text-sm font-medium ${isConnected ? 'text-green-700' : 'text-orange-700'}`}>
                {isConnected 
                  ? "✓ Jane está conectada e usando a API key configurada nos secrets" 
                  : "Conectando com Jane... Configure a OPENAI_API_KEY nos secrets se não estiver funcionando"
                }
              </p>
            </div>
            {isConnected && (
              <CheckCircle2 className="h-5 w-5 text-green-600" />
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="h-[600px] flex flex-col">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-primary" />
            Jane - Assistente Financeiro
            {isConnected && <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">Conectada</span>}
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
                  <div className="text-sm whitespace-pre-wrap">
                    {formatMessage(message.content)}
                  </div>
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
              placeholder={isConnected ? "Digite sua pergunta sobre finanças..." : "Aguardando conexão..."}
              disabled={isLoading || !isConnected}
              className="flex-1"
            />
            <Button 
              onClick={sendMessage} 
              disabled={!input.trim() || isLoading || !isConnected}
              size="icon"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
          
          {isConnected && (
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