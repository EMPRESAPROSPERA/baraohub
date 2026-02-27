/**
 * DatabaseConfigUI - UI Gen�rica para Configura��o de Banco
 * 
 * Componente completamente gen�rico para configurar qualquer banco de dados
 */

import React, { useState } from 'react';
import { ConnectionTestResult, DatabaseConfig, DatabaseCredentials } from '../types';
import { useDatabaseConfig } from '../hooks/useDatabaseConfig';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Input } from "@/core/ui/library/input";
import { Button } from "@/core/ui/library/button";
import { Label } from "@/core/ui/library/label";
import { Badge } from "@/core/ui/library/badge";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { Separator } from "@/core/ui/library/separator";
import { Switch } from "@/core/ui/library/switch";
import { 
  AlertTriangle, 
  CheckCircle, 
  Copy, 
  Database, 
  Eye, 
  EyeOff, 
  Info,
  RefreshCw,
  Save,
  TestTube
} from 'lucide-react';
import { toast } from 'sonner';

interface DatabaseConfigUIProps {
  initialConfig: DatabaseConfig;
  configKey?: string;
  title?: string;
  description?: string;
}

/**
 * UI gen�rica para configurar banco de dados
 * 
 * @example
 * ```tsx
 * <DatabaseConfigUI
 *   initialConfig={supabaseConfig}
 *   configKey="supabase"
 *   title="Supabase Database"
 * />
 * ```
 */
export function DatabaseConfigUI({
  initialConfig,
  configKey = 'database',
  title = 'Configura��o de Banco de Dados',
  description
}: DatabaseConfigUIProps) {
  const {
    config,
    status,
    updateCredentials,
    save,
    testConnection,
    lastTestResult,
    hasChanges
  } = useDatabaseConfig(initialConfig, configKey);

  const [showPassword, setShowPassword] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [isTesting, setIsTesting] = useState(false);

  const handleTest = async () => {
    setIsTesting(true);
    try {
      await testConnection();
    } finally {
      setIsTesting(false);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copiado!`);
  };

  const statusColors = {
    disconnected: 'bg-muted/50 dark:bg-muted/30 text-gray-800',
    connecting: 'bg-yellow-100 text-yellow-800',
    connected: 'bg-green-100 text-green-800',
    error: 'bg-red-100 text-red-800'
  };

  const statusIcons = {
    disconnected: AlertTriangle,
    connecting: RefreshCw,
    connected: CheckCircle,
    error: AlertTriangle
  };

  const StatusIcon = statusIcons[status];

  return (
    <div className="space-y-6">
      {/* Header com status */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Database className="h-5 w-5" />
            {title}
          </h3>
          {description && (
            <p className="text-sm text-muted-foreground mt-1">{description}</p>
          )}
        </div>
        <Badge className={statusColors[status]}>
          <StatusIcon className={`h-3 w-3 mr-1 ${status === 'connecting' ? 'animate-spin' : ''}`} />
          {status === 'connected' && 'Conectado'}
          {status === 'disconnected' && 'Desconectado'}
          {status === 'connecting' && 'Conectando...'}
          {status === 'error' && 'Erro'}
        </Badge>
      </div>

      {/* Tipo do banco */}
      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          Tipo de banco: <strong>{config.type}</strong>
        </AlertDescription>
      </Alert>

      {/* Formul�rio de credenciais */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Credenciais</CardTitle>
          <CardDescription>
            Configure as credenciais de acesso ao banco de dados
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* URL */}
          <div className="space-y-2">
            <Label htmlFor="db-url">URL / Host</Label>
            <div className="flex gap-2">
              <Input
                id="db-url"
                value={config.credentials.url || ''}
                onChange={(e) => updateCredentials({ url: e.target.value })}
                placeholder="https://seu-banco.com"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => copyToClipboard(config.credentials.url, 'URL')}
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* API Key (Supabase, Firebase) */}
          {config.type === 'supabase' || config.type === 'firebase' ? (
            <>
              <Separator />
              <div className="space-y-2">
                <Label htmlFor="db-apikey">API Key</Label>
                <div className="flex gap-2">
                  <Input
                    id="db-apikey"
                    type={showApiKey ? 'text' : 'password'}
                    value={config.credentials.apiKey || ''}
                    onChange={(e) => updateCredentials({ apiKey: e.target.value })}
                    placeholder="Chave de API"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowApiKey(!showApiKey)}
                  >
                    {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
            </>
          ) : null}

          {/* User/Password (Postgres, MySQL) */}
          {(config.type === 'postgres' || config.type === 'mysql') ? (
            <>
              <Separator />
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="db-user">Usu�rio</Label>
                  <Input
                    id="db-user"
                    value={config.credentials.user || ''}
                    onChange={(e) => updateCredentials({ user: e.target.value })}
                    placeholder="postgres"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="db-password">Senha</Label>
                  <Input
                    id="db-password"
                    type={showPassword ? 'text' : 'password'}
                    value={config.credentials.password || ''}
                    onChange={(e) => updateCredentials({ password: e.target.value })}
                  />
                </div>
              </div>
            </>
          ) : null}

          {/* Database name */}
          {config.credentials.database !== undefined && (
            <>
              <Separator />
              <div className="space-y-2">
                <Label htmlFor="db-name">Nome do Banco</Label>
                <Input
                  id="db-name"
                  value={config.credentials.database || ''}
                  onChange={(e) => updateCredentials({ database: e.target.value })}
                  placeholder="my_database"
                />
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Resultado do �ltimo teste */}
      {lastTestResult && (
        <Alert variant={lastTestResult.success ? 'default' : 'destructive'}>
          {lastTestResult.success ? (
            <CheckCircle className="h-4 w-4" />
          ) : (
            <AlertTriangle className="h-4 w-4" />
          )}
          <AlertDescription>
            <strong>{lastTestResult.success ? '? Sucesso:' : '? Erro:'}</strong> {lastTestResult.message}
          </AlertDescription>
        </Alert>
      )}

      {/* Bot�es de a��o */}
      <div className="flex gap-3">
        <Button
          onClick={save}
          disabled={!hasChanges}
          className="flex-1"
        >
          <Save className="h-4 w-4 mr-2" />
          Salvar Configura��o
        </Button>

        <Button
          onClick={handleTest}
          disabled={isTesting}
          variant="outline"
          className="flex-1"
        >
          {isTesting ? (
            <>
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              Testando...
            </>
          ) : (
            <>
              <TestTube className="h-4 w-4 mr-2" />
              Testar Conex�o
            </>
          )}
        </Button>
      </div>

      {/* Alerta de mudan�as */}
      {hasChanges && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            ?? Voc� tem altera��es n�o salvas!
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}



