
import React from 'react';
import { Card, CardContent } from "@/core/ui/library/card";
import { Label } from "@/core/ui/library/label";
import { Input } from "@/core/ui/library/input";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { 
  Activity, AlertCircle, CheckCircle, Copy, Info, Loader2, Trash2 
} from 'lucide-react';
import { toast } from 'sonner';
import { WhatsAppConfig } from '../../types/whatsapp.types';

interface BasicSettingsTabProps {
  config: WhatsAppConfig;
  onUpdateConfig: (key: string, value: string | boolean | number | null) => void;
  onSave: () => void;
  onTest: () => void;
  onDelete: () => void;
  isSaving: boolean;
  isTesting: boolean;
  isDeleting: boolean;
  connectionStatus: 'idle' | 'testing' | 'connected' | 'error';
  lastError?: { error: string; timestamp: Date };
}

export const BasicSettingsTab: React.FC<BasicSettingsTabProps> = ({
  config,
  onUpdateConfig,
  onSave,
  onTest,
  onDelete,
  isSaving,
  isTesting,
  isDeleting,
  connectionStatus,
  lastError
}) => {
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copiado para a área de transferência!');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="instance_name" className="flex items-center gap-1.5">
            Nome da Instância <span className="text-destructive">*</span>
          </Label>
          <Input 
            id="instance_name"
            value={config.instance_name} 
            onChange={(e) => onUpdateConfig('instance_name', e.target.value)}
            placeholder="Ex: Vendas Baron"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="api_key" className="flex items-center gap-1.5">
            Instance Key <span className="text-destructive">*</span>
          </Label>
          <Input 
            id="api_key"
            type="password"
            value={config.api_key} 
            onChange={(e) => onUpdateConfig('api_key', e.target.value)}
            placeholder="Key da Evolution API"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="api_url">URL da Evolution API</Label>
        <Input 
          id="api_url"
          value={config.api_url} 
          onChange={(e) => onUpdateConfig('api_url', e.target.value)}
          placeholder="https://api.chatprospero.com.br"
        />
      </div>

      <div className="space-y-2">
        <Label className="flex items-center gap-2">
          Webhook URL <Badge variant="outline" className="text-[10px] h-4">Automático</Badge>
        </Label>
        <div className="flex gap-2">
          <Input value={config.webhook_url} readOnly className="bg-muted/50 font-mono text-xs" />
          <Button variant="outline" size="sm" onClick={() => copyToClipboard(config.webhook_url)}>
            <Copy className="h-4 w-4 mr-2" />
            Copiar
          </Button>
        </div>
      </div>

      {connectionStatus !== 'idle' && (
        <Alert className={connectionStatus === 'connected' ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"}>
          {connectionStatus === 'connected' ? <CheckCircle className="h-4 w-4 text-green-600" /> : <AlertCircle className="h-4 w-4 text-red-600" />}
          <AlertDescription>
            {connectionStatus === 'connected' ? 'Instância conectada com sucesso!' : 'Falha na conexão.'}
          </AlertDescription>
        </Alert>
      )}

      {lastError && (
        <Alert className="bg-yellow-50 border-yellow-200">
          <Info className="h-4 w-4 text-yellow-600" />
          <AlertDescription className="text-xs">
            <strong>Último Erro:</strong> {lastError.error}
            <br />
            <span className="opacity-70">{lastError.timestamp.toLocaleString()}</span>
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-wrap gap-2 pt-4 border-t">
        <Button onClick={onSave} disabled={isSaving || !config.api_key || !config.instance_name}>
          {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <CheckCircle className="h-4 w-4 mr-2" />}
          Salvar
        </Button>
        <Button variant="outline" onClick={onTest} disabled={isTesting}>
          {isTesting ? <Activity className="h-4 w-4 animate-spin mr-2" /> : <Activity className="h-4 w-4 mr-2" />}
          Testar
        </Button>
        <Button variant="destructive" onClick={onDelete} disabled={isDeleting}>
          <Trash2 className="h-4 w-4 mr-2" />
          Excluir
        </Button>
      </div>
    </div>
  );
};
