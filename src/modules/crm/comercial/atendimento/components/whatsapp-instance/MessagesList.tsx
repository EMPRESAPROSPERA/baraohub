/**
 * Componente compartilhado para exibir lista de mensagens
 * Reutilizado no setup e na página de detalhes da instância
 */

import React, { useState } from 'react';
import { Card, CardContent } from "@/core/ui/library/card";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { 
  MessageSquare, Search, X, Info, Calendar, Clock, Loader2, 
  ChevronLeft, ChevronRight, ArrowUp, ArrowDown 
} from 'lucide-react';

interface Message {
  id: string;
  ev_id?: string;
  ev_key?: {
    remoteJid?: string;
    fromMe?: boolean;
    id?: string;
  };
  ev_message?: {
    conversation?: string;
    extendedTextMessage?: {
      text?: string;
    };
    imageMessage?: any;
    videoMessage?: any;
    audioMessage?: any;
    documentMessage?: any;
  };
  ev_message_timestamp?: number;
  ev_push_name?: string;
  ev_remote_jid?: string;
  ev_from_me?: boolean;
  ev_message_type?: string;
  created_at?: string;
  updated_at?: string;
}

interface MessagesListProps {
  messages: Message[];
  totalCount?: number;
  isLoading?: boolean;
  onViewMessage?: (message: Message) => void;
  showSearch?: boolean;
}

export const MessagesList: React.FC<MessagesListProps> = ({
  messages,
  totalCount = 0,
  isLoading = false,
  onViewMessage,
  showSearch = true,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [messagesPerPage, setMessagesPerPage] = useState<number>(50);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  if (isLoading) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            <span className="ml-2 text-muted-foreground">Carregando mensagens...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (messages.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              Nenhuma mensagem encontrada.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  // Aplicar busca
  const filteredMessages = messages.filter((message) => {
    if (!searchTerm) return true;
    
    const searchLower = searchTerm.toLowerCase();
    const text = message.ev_message?.conversation || 
                 message.ev_message?.extendedTextMessage?.text || 
                 '';
    
    return text.toLowerCase().includes(searchLower) ||
           (message.ev_push_name || '').toLowerCase().includes(searchLower) ||
           (message.ev_remote_jid || '').toLowerCase().includes(searchLower);
  });

  // Ordenar mensagens
  const sortedMessages = [...filteredMessages].sort((a, b) => {
    const timestampA = a.ev_message_timestamp || (a.created_at ? new Date(a.created_at).getTime() : 0);
    const timestampB = b.ev_message_timestamp || (b.created_at ? new Date(b.created_at).getTime() : 0);
    
    return sortOrder === 'desc' ? timestampB - timestampA : timestampA - timestampB;
  });

  // Aplicar paginação
  const totalPages = Math.ceil(sortedMessages.length / messagesPerPage);
  
  if (currentPage > totalPages && totalPages > 0) {
    setCurrentPage(totalPages);
  }
  
  const startIndex = (currentPage - 1) * messagesPerPage;
  const endIndex = startIndex + messagesPerPage;
  const paginatedMessages = sortedMessages.slice(startIndex, endIndex);

  const getMessageText = (message: Message): string => {
    if (message.ev_message?.conversation) {
      return message.ev_message.conversation;
    }
    if (message.ev_message?.extendedTextMessage?.text) {
      return message.ev_message.extendedTextMessage.text;
    }
    if (message.ev_message?.imageMessage) {
      return '[Imagem]';
    }
    if (message.ev_message?.videoMessage) {
      return '[Vídeo]';
    }
    if (message.ev_message?.audioMessage) {
      return '[Áudio]';
    }
    if (message.ev_message?.documentMessage) {
      return '[Documento]';
    }
    return '[Mensagem não suportada]';
  };

  const getMessageDate = (message: Message): Date => {
    if (message.ev_message_timestamp) {
      return new Date(message.ev_message_timestamp * 1000);
    }
    if (message.created_at) {
      return new Date(message.created_at);
    }
    return new Date();
  };

  const renderMessage = (message: Message, index: number) => {
    const messageText = getMessageText(message);
    const messageDate = getMessageDate(message);
    const isFromMe = message.ev_from_me || message.ev_key?.fromMe || false;
    const remoteJid = message.ev_remote_jid || message.ev_key?.remoteJid || 'N/A';

    return (
      <div
        key={message.id || index}
        className={`flex items-start gap-3 p-3 border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors ${
          isFromMe ? 'bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800' : ''
        }`}
        onClick={() => onViewMessage && onViewMessage(message)}
      >
        <div className={`flex-1 ${isFromMe ? 'text-right' : ''}`}>
          <div className="flex items-center gap-2 mb-1">
            {isFromMe ? (
              <>
                <Badge variant="default" className="text-xs">Você</Badge>
                <span className="text-xs text-muted-foreground">
                  {remoteJid.replace('@s.whatsapp.net', '')}
                </span>
              </>
            ) : (
              <>
                <span className="text-xs font-medium">
                  {message.ev_push_name || remoteJid.replace('@s.whatsapp.net', '')}
                </span>
                <Badge variant="outline" className="text-xs">Recebida</Badge>
              </>
            )}
          </div>
          <p className={`text-sm ${isFromMe ? 'text-blue-900 dark:text-blue-100' : ''}`}>
            {messageText}
          </p>
          <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
            <Calendar className="h-3 w-3" />
            <span>{messageDate.toLocaleString('pt-BR')}</span>
            {message.ev_message_type && (
              <>
                <span>•</span>
                <Badge variant="outline" className="text-xs">
                  {message.ev_message_type}
                </Badge>
              </>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="space-y-4">
          {/* Header com Estatísticas */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b">
            <div>
              <h3 className="text-lg font-semibold">Mensagens</h3>
              <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                <Badge variant="secondary" className="font-normal">
                  {totalCount || messages.length} total
                </Badge>
                {filteredMessages.length !== messages.length && (
                  <Badge variant="outline" className="font-normal">
                    {filteredMessages.length} filtradas
                  </Badge>
                )}
              </div>
            </div>
          </div>

          {/* Filtros */}
          {showSearch && (
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <div className="relative sm:col-span-8">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar mensagens..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="pl-9 pr-9 h-9"
                />
                {searchTerm && (
                  <button
                    onClick={() => {
                      setSearchTerm('');
                      setCurrentPage(1);
                    }}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              
              <div className="sm:col-span-2">
                <Select value={sortOrder} onValueChange={(value: 'asc' | 'desc') => {
                  setSortOrder(value);
                  setCurrentPage(1);
                }}>
                  <SelectTrigger className="h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="desc">
                      <div className="flex items-center gap-2">
                        <ArrowDown className="h-3 w-3" />
                        Mais recentes
                      </div>
                    </SelectItem>
                    <SelectItem value="asc">
                      <div className="flex items-center gap-2">
                        <ArrowUp className="h-3 w-3" />
                        Mais antigas
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="sm:col-span-2">
                <Select value={messagesPerPage.toString()} onValueChange={(value: string) => {
                  const newValue = value === 'all' ? 999999 : parseInt(value);
                  setMessagesPerPage(newValue);
                  setCurrentPage(1);
                }}>
                  <SelectTrigger className="h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="20">20 por página</SelectItem>
                    <SelectItem value="50">50 por página</SelectItem>
                    <SelectItem value="100">100 por página</SelectItem>
                    <SelectItem value="all">Exibir todas</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {/* Lista de Mensagens */}
          {paginatedMessages.length === 0 ? (
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription>
                {searchTerm 
                  ? 'Nenhuma mensagem encontrada com os filtros aplicados.'
                  : 'Nenhuma mensagem encontrada.'}
              </AlertDescription>
            </Alert>
          ) : (
            <>
              <div className="space-y-2">
                {paginatedMessages.map((message, index) => renderMessage(message, startIndex + index))}
              </div>
              
              {/* Paginação */}
              {totalPages > 1 && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-4 pt-4 border-t">
                  <div className="text-xs text-muted-foreground order-2 sm:order-1">
                    Exibindo <span className="font-semibold text-foreground">{paginatedMessages.length}</span> de{' '}
                    <span className="font-semibold text-foreground">{sortedMessages.length}</span> mensagens
                  </div>
                  
                  <div className="flex items-center gap-2 order-1 sm:order-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                      disabled={currentPage === 1}
                      className="h-8 w-8 p-0"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    
                    <div className="flex items-center gap-1">
                      {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                        let pageNum;
                        if (totalPages <= 5) {
                          pageNum = i + 1;
                        } else if (currentPage <= 3) {
                          pageNum = i + 1;
                        } else if (currentPage >= totalPages - 2) {
                          pageNum = totalPages - 4 + i;
                        } else {
                          pageNum = currentPage - 2 + i;
                        }
                        return (
                          <Button
                            key={pageNum}
                            variant={currentPage === pageNum ? 'default' : 'ghost'}
                            size="sm"
                            onClick={() => setCurrentPage(pageNum)}
                            className="h-8 w-8 p-0 text-xs"
                          >
                            {pageNum}
                          </Button>
                        );
                      })}
                    </div>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                      disabled={currentPage === totalPages}
                      className="h-8 w-8 p-0"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                  
                  <div className="text-xs text-muted-foreground order-3 hidden sm:block">
                    Página <span className="font-semibold text-foreground">{currentPage}</span> de{' '}
                    <span className="font-semibold text-foreground">{totalPages}</span>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

