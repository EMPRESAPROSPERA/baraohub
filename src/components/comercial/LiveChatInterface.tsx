import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Search, 
  MessageSquare, 
  User, 
  Phone, 
  Mail, 
  Clock,
  Send,
  MoreVertical,
  Paperclip,
  Smile
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { useCompany } from '@/contexts/CompanyContext';
import LeadTransferModal from './LeadTransferModal';

interface Message {
  id: string;
  conversation_id: string;
  direction: 'in' | 'out';
  content: string;
  message_type: string;
  author_role: string;
  created_at: string;
}

interface Conversation {
  id: string;
  lead_id: string;
  status: string;
  last_message_at: string;
  commercial_leads: {
    name: string;
    phone: string;
  };
}

const LiveChatInterface: React.FC = () => {
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Buscar conversas
  const { data: conversations = [] } = useQuery({
    queryKey: ['conversations'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('conversations')
        .select(`
          *,
          commercial_leads (name, phone)
        `)
        .eq('status', 'open')
        .order('last_message_at', { ascending: false });
      
      if (error) throw error;
      return data;
    }
  });

  // Buscar mensagens da conversa selecionada
  const { data: messages = [] } = useQuery({
    queryKey: ['messages', selectedConversation],
    queryFn: async () => {
      if (!selectedConversation) return [];
      
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', selectedConversation)
        .order('created_at', { ascending: true });
      
      if (error) throw error;
      return data;
    },
    enabled: !!selectedConversation
  });

  // Mutação para enviar mensagem
  const sendMessageMutation = useMutation({
    mutationFn: async (messageData: { conversation_id: string; content: string }) => {
      // Primeiro enviar para n8n webhook
      const n8nResponse = await fetch('/api/n8n-webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversation_id: messageData.conversation_id,
          message: messageData.content,
          direction: 'out'
        })
      });

      if (!n8nResponse.ok) {
        throw new Error('Erro ao enviar mensagem');
      }

      // Depois gravar no banco
      const { data, error } = await supabase
        .from('messages')
        .insert({
          conversation_id: messageData.conversation_id,
          direction: 'out',
          content: messageData.content,
          author_role: 'agent'
        });

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      setNewMessage('');
      queryClient.invalidateQueries({ queryKey: ['messages', selectedConversation] });
      toast({
        title: "Mensagem enviada",
        description: "Sua mensagem foi enviada com sucesso."
      });
    },
    onError: () => {
      toast({
        title: "Erro",
        description: "Erro ao enviar mensagem.",
        variant: "destructive"
      });
    }
  });

  // Auto-scroll para última mensagem
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Configurar realtime para novas mensagens
  useEffect(() => {
    const channel = supabase
      .channel('messages-changes')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages'
      }, () => {
        queryClient.invalidateQueries({ queryKey: ['messages'] });
        queryClient.invalidateQueries({ queryKey: ['conversations'] });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  const handleSendMessage = () => {
    if (!newMessage.trim() || !selectedConversation) return;
    
    sendMessageMutation.mutate({
      conversation_id: selectedConversation,
      content: newMessage
    });
  };

  const filteredConversations = conversations.filter(conv =>
    conv.commercial_leads?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    conv.commercial_leads?.phone?.includes(searchTerm)
  );

  return (
    <div className="flex h-screen bg-background">
      {/* Lista de Conversas */}
      <div className="w-80 border-r border-border bg-card">
        <div className="p-4 border-b border-border">
          <h2 className="text-lg font-semibold mb-3">Conversas</h2>
          <div className="flex gap-2 mb-3">
            <Badge variant="default" className="bg-primary text-primary-foreground">
              Todas {conversations.length}
            </Badge>
            <Badge variant="outline">Fila 0</Badge>
            <Badge variant="outline">CRM 0</Badge>
            <Badge variant="outline">Pós 0</Badge>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar conversas..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        <ScrollArea className="flex-1">
          {filteredConversations.map((conversation) => (
            <div
              key={conversation.id}
              className={`p-4 border-b border-border cursor-pointer hover:bg-accent transition-colors ${
                selectedConversation === conversation.id ? 'bg-accent' : ''
              }`}
              onClick={() => setSelectedConversation(conversation.id)}
            >
              <div className="flex items-start gap-3">
                <Avatar className="h-10 w-10">
                  <div className="bg-primary text-primary-foreground w-full h-full flex items-center justify-center text-sm font-medium">
                    {conversation.commercial_leads?.name?.[0] || 'A'}
                  </div>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium truncate">
                      {conversation.commercial_leads?.phone || 'Número não informado'}
                    </p>
                    <span className="text-xs text-muted-foreground">
                      {format(new Date(conversation.last_message_at), 'HH:mm')}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    {conversation.commercial_leads?.name || 'Nome não informado'}
                  </p>
                  <div className="flex items-center mt-1">
                    <Badge variant="destructive" className="text-xs">
                      Livre
                    </Badge>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </ScrollArea>
      </div>

      {/* Área do Chat */}
      <div className="flex-1 flex flex-col">
        {selectedConversation ? (
          <>
            {/* Header do Chat */}
            <div className="p-4 border-b border-border bg-card">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10">
                    <div className="bg-green-500 text-white w-full h-full flex items-center justify-center text-sm font-medium">
                      Ig
                    </div>
                  </Avatar>
                  <div>
                    <h3 className="font-medium">(11) 99952-8854</h3>
                    <p className="text-sm text-muted-foreground">Última vez há pouco</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm">
                    <Phone className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Mensagens */}
            <ScrollArea className="flex-1 p-4">
              <div className="space-y-4">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${message.direction === 'out' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                        message.direction === 'out'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted'
                      }`}
                    >
                      <p className="text-sm">{message.content}</p>
                      <p className="text-xs opacity-70 mt-1">
                        {format(new Date(message.created_at), 'HH:mm')}
                      </p>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>

            {/* Input de Mensagem */}
            <div className="p-4 border-t border-border bg-card">
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm">
                  <Paperclip className="h-4 w-4" />
                </Button>
                <Input
                  placeholder="Digite sua mensagem..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  className="flex-1"
                />
                <Button variant="outline" size="sm">
                  <Smile className="h-4 w-4" />
                </Button>
                <Button 
                  onClick={handleSendMessage}
                  disabled={!newMessage.trim() || sendMessageMutation.isPending}
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">Selecione uma conversa</h3>
              <p className="text-muted-foreground">
                Escolha uma conversa da lista para começar a conversar
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Painel de Informações do Lead */}
      {selectedConversation && (
        <div className="w-80 border-l border-border bg-card p-4">
          <div className="space-y-6">
            {/* Informações do Cliente */}
            <div>
              <h3 className="text-sm font-medium mb-3">Cliente</h3>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">Nome não informado</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">(11) 99952-8854</span>
                </div>
              </div>
            </div>

            {/* Cadastro */}
            <div>
              <h3 className="text-sm font-medium mb-3">Vincule um cadastro para continuar</h3>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="flex-1">
                  Cadastrar Pessoa Física
                </Button>
                <Button variant="outline" size="sm" className="flex-1">
                  Cadastrar Pessoa Jurídica
                </Button>
              </div>
            </div>

            {/* Assumir Atendimento */}
            <div className="mt-auto">
              <div className="bg-accent p-4 rounded-lg text-center">
                <h4 className="font-medium mb-2">Assumir atendimento</h4>
                <p className="text-sm text-muted-foreground mb-3">
                  Você precisa assumir este lead para enviar mensagens
                </p>
                <Button className="w-full">
                  Assumir Lead
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LiveChatInterface;