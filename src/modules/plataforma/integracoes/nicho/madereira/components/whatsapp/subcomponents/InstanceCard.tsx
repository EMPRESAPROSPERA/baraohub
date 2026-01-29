
import React from 'react';
import { Card, CardContent } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { 
  Activity, AlertCircle, AlertTriangle, Calendar, CheckCircle, 
  Phone, Settings, Trash2, Webhook 
} from 'lucide-react';
import { WhatsAppIntegration } from '../../../types/whatsapp.types';

interface InstanceCardProps {
  integration: WhatsAppIntegration;
  selectedId: string;
  isConnecting: string | null;
  connectionLogs: Record<string, { error: string; timestamp: Date }>;
  incompleteSetups: Record<string, { setupId: string; overallStatus: string }>;
  onSelect: (id: string) => void;
  onConnect: (id: string) => void;
  onDisconnect: (id: string) => void;
  onTest: (id: string) => void;
  onDelete: (id: string) => void;
  onSetup: (id: string) => void;
  setupId?: string;
  isTestPending: boolean;
  isDeletePending: boolean;
  instanceToDelete: string | null;
}

export const InstanceCard: React.FC<InstanceCardProps> = ({
  integration,
  selectedId,
  isConnecting,
  connectionLogs,
  incompleteSetups,
  onSelect,
  onConnect,
  onDisconnect,
  onTest,
  onDelete,
  onSetup,
  isTestPending,
  isDeletePending,
  instanceToDelete
}) => {
  const hasIncompleteSetup = !!incompleteSetups[integration.id];
  const isEvolutionIncomplete = (integration as unknown).import_source === 'evolution' && 
                               ((integration as unknown).setup_completed === false || (integration as unknown).setup_completed === null);

  const getStatusBadge = () => {
    if (integration.is_connected) {
      return (
        <Badge className="bg-green-600 hover:bg-green-700 text-white border-0">
          <CheckCircle className="h-3 w-3 mr-1.5" />
          Conectado
        </Badge>
      );
    }
    if (connectionLogs[integration.id]) {
      return (
        <Badge variant="destructive" className="bg-red-600 hover:bg-red-700 text-white border-0">
          <AlertCircle className="h-3 w-3 mr-1.5" />
          Erro de Conexão
        </Badge>
      );
    }
    return (
      <Badge variant="secondary" className="bg-yellow-600 hover:bg-yellow-700 text-white border-0">
        <AlertCircle className="h-3 w-3 mr-1.5" />
        Desconectado
      </Badge>
    );
  };

  return (
    <Card className={`relative overflow-hidden transition-all duration-300 hover:shadow-md border-border/40 ${
      selectedId === integration.id ? 'ring-2 ring-primary shadow-lg bg-primary/5' : 'bg-card/50'
    }`}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <div className={`flex-shrink-0 w-14 h-14 rounded-xl flex items-center justify-center transition-colors shadow-sm ${
              integration.is_connected 
                ? 'bg-green-500/10 border-2 border-green-500/30' 
                : connectionLogs[integration.id]
                  ? 'bg-red-500/10 border-2 border-red-500/30'
                  : 'bg-yellow-500/10 border-2 border-yellow-500/30'
            }`}>
              <Phone className={`h-7 w-7 ${
                integration.is_connected 
                  ? 'text-green-600' 
                  : connectionLogs[integration.id]
                    ? 'text-red-600'
                    : 'text-yellow-600'
              }`} />
            </div>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <h3 className="font-bold text-lg text-foreground truncate">
                  {integration.instance_name}
                </h3>
                {!integration.is_active && (
                  <Badge variant="outline" className="text-xs px-2 py-0.5">
                    Inativo
                  </Badge>
                )}
              </div>
              
              <div className="flex flex-wrap gap-2">
                {getStatusBadge()}
                {(hasIncompleteSetup || isEvolutionIncomplete) && (
                  <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-300">
                    <AlertTriangle className="h-3 w-3 mr-1.5" />
                    Setup Incompleto
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </div>
        
        <div className="space-y-2 mb-4 pb-4 border-b border-border/30">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Webhook className="h-4 w-4" />
            <span className="truncate font-mono">{integration.api_url}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Calendar className="h-4 w-4" />
            <span>Criado em {new Date(integration.created_at).toLocaleDateString('pt-BR')}</span>
          </div>
        </div>

        {connectionLogs[integration.id] && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-100">
            <p className="text-xs text-red-700 leading-relaxed">
              {connectionLogs[integration.id].error}
            </p>
          </div>
        )}
        
        <div className="grid grid-cols-2 gap-2 pt-2">
          <Button
            size="sm"
            variant={selectedId === integration.id ? "default" : "outline"}
            onClick={() => (hasIncompleteSetup || isEvolutionIncomplete) ? onSetup(integration.id) : onSelect(integration.id)}
          >
            <Settings className="h-4 w-4 mr-1.5" />
            {(hasIncompleteSetup || isEvolutionIncomplete) ? 'Continuar Setup' : selectedId === integration.id ? 'Fechar' : 'Configurar'}
          </Button>

          {integration.is_connected ? (
            <Button size="sm" variant="secondary" onClick={() => onDisconnect(integration.id)}>
              <AlertCircle className="h-4 w-4 mr-1.5" />
              Sair
            </Button>
          ) : (
            <Button 
              size="sm" 
              onClick={() => onConnect(integration.id)}
              disabled={isConnecting === integration.id}
            >
              {isConnecting === integration.id ? <Activity className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4 mr-1.5" />}
              Conectar
            </Button>
          )}

          <Button 
            size="sm" 
            variant="outline" 
            onClick={() => onTest(integration.id)}
            disabled={isTestPending}
          >
            {isTestPending ? <Activity className="h-4 w-4 animate-spin" /> : <Activity className="h-4 w-4 mr-1.5" />}
            Testar
          </Button>

          <Button 
            size="sm" 
            variant="destructive" 
            onClick={() => onDelete(integration.id)}
            disabled={isDeletePending && instanceToDelete === integration.id}
          >
            {isDeletePending && instanceToDelete === integration.id ? <Activity className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4 mr-1.5" />}
            Excluir
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
