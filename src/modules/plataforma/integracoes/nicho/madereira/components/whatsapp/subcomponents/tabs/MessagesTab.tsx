
import React from 'react';
import { Card, CardContent } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Label } from "@/core/ui/library/label";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { Activity, AlertCircle, Loader2, MessageSquare, RefreshCw } from 'lucide-react';
import { ContactData, MessageData } from '../../types/whatsapp.types';

interface MessagesTabProps {
  messagesData: MessageData | null;
  onImport: () => void;
  isImporting: boolean;
  setupId: string | null;
  n8nWebhookUrl: string | null;
  contactsData: ContactData | null;
  instanceName: string;
}

export const MessagesTab: React.FC<MessagesTabProps> = ({
  messagesData,
  onImport,
  isImporting,
  setupId,
  n8nWebhookUrl,
  contactsData,
  instanceName
}) => {
  if (!messagesData) {
    return (
      <div className="space-y-3">
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Nenhum dado de mensagens disponível.
          </AlertDescription>
        </Alert>
        <Button onClick={onImport} disabled={isImporting || !setupId || !n8nWebhookUrl || !contactsData || contactsData.status !== 'completed'} className="w-full">
          {isImporting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <MessageSquare className="h-4 w-4 mr-2" />}
          Importar Mensagens
        </Button>
      </div>
    );
  }

  const progress = messagesData.total > 0 ? Math.round((messagesData.imported / messagesData.total) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between pb-2 border-b border-border/30">
        <div className="flex items-center gap-2">
          <div className="w-1 h-4 rounded-full bg-primary" />
          <h3 className="text-sm font-semibold">Estatísticas de Mensagens</h3>
          <Badge variant="outline" className="text-xs">{instanceName}</Badge>
        </div>
        <Badge variant={messagesData.status === 'completed' ? 'default' : 'secondary'}>
          {messagesData.status === 'completed' ? 'Concluído' : messagesData.status === 'processing' ? 'Processando' : 'Pendente'}
        </Badge>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card className="bg-muted/50">
          <CardContent className="pt-4 pb-4">
            <div className="text-2xl font-bold">{messagesData.total || 0}</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Total Detectado</div>
          </CardContent>
        </Card>
        <Card className="bg-muted/50">
          <CardContent className="pt-4 pb-4">
            <div className="text-2xl font-bold">{messagesData.imported || 0}</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Importadas</div>
          </CardContent>
        </Card>
      </div>

      {messagesData.total > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Progresso</Label>
            <span className="text-xs font-bold">{progress}%</span>
          </div>
          <div className="w-full bg-muted rounded-full h-2 overflow-hidden border">
            <div 
              className="bg-primary h-full transition-all duration-500" 
              style={{ width: `${progress}%` }} 
            />
          </div>
        </div>
      )}

      {messagesData.status === 'processing' && (
        <Alert className="bg-blue-50 border-blue-100">
          <Activity className="h-4 w-4 animate-spin text-blue-600" />
          <AlertDescription className="text-blue-700 text-xs">
            Importação em andamento... Este processo pode levar algum tempo.
          </AlertDescription>
        </Alert>
      )}

      {(messagesData.status === 'completed' || (messagesData.total === 0 && messagesData.status !== 'processing')) && (
        <Button 
          onClick={onImport} 
          disabled={isImporting || !setupId || !n8nWebhookUrl || !contactsData || contactsData.status !== 'completed'} 
          className="w-full"
          variant={messagesData.status === 'completed' ? "outline" : "default"}
        >
          {isImporting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <RefreshCw className="h-4 w-4 mr-2" />}
          {messagesData.status === 'completed' ? 'Sincronizar Novas Mensagens' : 'Iniciar Importação'}
        </Button>
      )}
      
      {(!contactsData || contactsData.status !== 'completed') && (
        <p className="text-[10px] text-center text-muted-foreground italic">
          * Importação de contatos é obrigatória antes das mensagens.
        </p>
      )}
    </div>
  );
};
