/**
 * Componente para Visualizar Logs de Auditoria de Credenciais Supabase
 * 
 * Apenas superadmin pode visualizar logs.
 */

import { useSupabaseCredentialsAuditLogs } from '../hooks/useSupabaseCredentialsAudit';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Label } from "@/core/ui/library/label";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { Clock, FileText, Loader2, Shield, User } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface SupabaseCredentialsAuditLogsProps {
  credentialId?: string;
  limit?: number;
}

export function SupabaseCredentialsAuditLogs({ 
  credentialId, 
  limit = 50 
}: SupabaseCredentialsAuditLogsProps) {
  const { data: logs, isLoading, error } = useSupabaseCredentialsAuditLogs(credentialId);

  if (isLoading) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            <span className="ml-2 text-sm text-muted-foreground">Carregando logs...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>
          Erro ao carregar logs: {error.message}
        </AlertDescription>
      </Alert>
    );
  }

  if (!logs || logs.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Logs de Auditoria
          </CardTitle>
          <CardDescription>
            Nenhum log de auditoria encontrado
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const actionColors: Record<string, string> = {
    created: 'bg-green-500/10 text-green-700 dark:text-green-400',
    updated: 'bg-blue-500/10 text-blue-700 dark:text-blue-400',
    accessed: 'bg-yellow-500/10 text-yellow-700 dark:text-yellow-400',
    tested: 'bg-purple-500/10 text-purple-700 dark:text-purple-400',
    deleted: 'bg-red-500/10 text-red-700 dark:text-red-400',
  };

  const actionLabels: Record<string, string> = {
    created: 'Criado',
    updated: 'Atualizado',
    accessed: 'Acessado',
    tested: 'Testado',
    deleted: 'Deletado',
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5" />
          Logs de Auditoria
        </CardTitle>
        <CardDescription>
          Histórico de todas as operações com credenciais Supabase
          {credentialId && ` (filtrado por credencial)`}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {logs.slice(0, limit).map((log) => (
            <div
              key={log.id}
              className="flex items-start gap-4 rounded-lg border p-4 hover:bg-muted/50 transition-colors"
            >
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-2">
                  <Badge className={actionColors[log.action] || 'bg-gray-500/10'}>
                    {actionLabels[log.action] || log.action}
                  </Badge>
                  <span className="text-sm text-muted-foreground flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {formatDistanceToNow(new Date(log.created_at), {
                      addSuffix: true,
                      locale: ptBR,
                    })}
                  </span>
                </div>

                {log.user_email && (
                  <div className="flex items-center gap-2 text-sm">
                    <User className="h-3 w-3 text-muted-foreground" />
                    <span className="text-muted-foreground">{log.user_email}</span>
                  </div>
                )}

                {log.details && Object.keys(log.details).length > 0 && (
                  <div className="flex items-start gap-2 text-sm">
                    <FileText className="h-3 w-3 text-muted-foreground mt-0.5" />
                    <div className="text-muted-foreground">
                      <pre className="text-xs bg-muted p-2 rounded overflow-x-auto">
                        {JSON.stringify(log.details, null, 2)}
                      </pre>
                    </div>
                  </div>
                )}

                {/* Mostrar histórico detalhado se disponível */}
                {log.field_name && (log.old_value !== null || log.new_value !== null) && (
                  <div className="mt-3 space-y-2">
                    <div className="text-xs font-semibold text-muted-foreground mb-2">
                      Alteração no campo: <span className="font-mono text-foreground">{log.field_name}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs font-semibold text-muted-foreground">Valor Anterior</Label>
                        <div className="p-2 rounded bg-muted border border-border/50">
                          <p className="text-xs font-mono break-all">
                            {log.old_value || <span className="text-muted-foreground italic">(vazio)</span>}
                          </p>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs font-semibold text-muted-foreground">Novo Valor</Label>
                        <div className="p-2 rounded bg-primary/5 border border-primary/20">
                          <p className="text-xs font-mono break-all">
                            {log.new_value || <span className="text-muted-foreground italic">(vazio)</span>}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}

          {logs.length > limit && (
            <div className="text-center text-sm text-muted-foreground pt-2">
              Mostrando {limit} de {logs.length} logs
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

