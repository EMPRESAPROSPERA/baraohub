import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { useToast } from "@/core/ui/hooks/useToast";
import { AlertCircle, CheckCircle, Clock, Mail, RefreshCw, Send, XCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

interface CredentialEmail {
  id: string;
  employee_id: string;
  employee_email: string;
  employee_name: string;
  sent_at: string;
  status: 'sent' | 'delivered' | 'bounced' | 'failed';
  resend_count: number;
  last_resent_at: string | null;
  error_message: string | null;
}

interface CredentialsMonitorPanelProps {
  companyId: string;
}

export const CredentialsMonitorPanel = ({ companyId }: CredentialsMonitorPanelProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Buscar logs de emails
  const { data: emailLogs, isLoading } = useQuery({
    queryKey: ['credential-emails', companyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('employee_credential_emails')
        .select('*')
        .eq('hub_company_id', companyId)
        .order('sent_at', { ascending: false });

      if (error) throw error;
      return data as CredentialEmail[];
    },
    enabled: !!companyId,
  });

  // Mutation para reenviar credenciais
  const resendCredentialsMutation = useMutation({
    mutationFn: async (employee: { employeeId: string; email: string }) => {
      const { data, error } = await supabase.functions.invoke('resend-employee-credentials', {
        body: {
          employeeId: employee.employeeId,
          email: employee.email,
          companyId,
        },
      });

      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Falha ao reenviar credenciais');

      return data;
    },
    onSuccess: () => {
      toast({
        title: "Credenciais reenviadas",
        description: "Um novo email com as credenciais foi enviado ao funcionário.",
      });
      queryClient.invalidateQueries({ queryKey: ['credential-emails', companyId] });
    },
    onError: (error) => {
      toast({
        title: "Erro ao reenviar credenciais",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Diagnóstico: enviar e-mail de teste para o próprio admin logado
  const testEmailMutation = useMutation({
    mutationFn: async () => {
      const { data: userData, error: userErr } = await supabase.auth.getUser();
      if (userErr || !userData?.user?.email) {
        throw new Error("Não foi possível obter o e-mail do usuário logado.");
      }
      const started = Date.now();
      const { data, error } = await supabase.functions.invoke(
        "resend-employee-credentials",
        { body: { email: userData.user.email } },
      );
      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || "Falha no envio de teste");
      return { ...data, elapsedMs: Date.now() - started, target: userData.user.email };
    },
    onSuccess: (data) => {
      toast({
        title: "E-mail de teste enviado",
        description: `Destino: ${data.target} · ação: ${data.action ?? "recovered"} · ${data.elapsedMs}ms. Verifique a caixa de entrada e spam.`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Falha no teste de envio",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      sent: { label: "Enviado", variant: "default" as const, icon: Mail },
      delivered: { label: "Entregue", variant: "default" as const, icon: CheckCircle },
      bounced: { label: "Devolvido", variant: "destructive" as const, icon: AlertCircle },
      failed: { label: "Falhou", variant: "destructive" as const, icon: XCircle },
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.sent;
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className="w-3 h-3" />
        {config.label}
      </Badge>
    );
  };

  // Agrupar emails por funcionário (mostrar apenas o último)
  const latestEmailsByEmployee = emailLogs?.reduce((acc, email) => {
    if (!acc[email.employee_id] || new Date(email.sent_at) > new Date(acc[email.employee_id].sent_at)) {
      acc[email.employee_id] = email;
    }
    return acc;
  }, {} as Record<string, CredentialEmail>);

  const latestEmails = latestEmailsByEmployee ? Object.values(latestEmailsByEmployee) : [];

  // Estatísticas
  const stats = {
    total: latestEmails.length,
    sent: latestEmails.filter(e => e.status === 'sent').length,
    delivered: latestEmails.filter(e => e.status === 'delivered').length,
    failed: latestEmails.filter(e => ['bounced', 'failed'].includes(e.status)).length,
  };

  return (
    <div className="space-y-6">
      {/* Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total de Envios</CardDescription>
            <CardTitle className="text-3xl">{stats.total}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Enviados</CardDescription>
            <CardTitle className="text-3xl text-blue-600">{stats.sent}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Entregues</CardDescription>
            <CardTitle className="text-3xl text-green-600">{stats.delivered}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Falharam</CardDescription>
            <CardTitle className="text-3xl text-red-600">{stats.failed}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Lista de Emails */}
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Mail className="w-5 h-5" />
              Histórico de Envios de Credenciais
            </CardTitle>
            <CardDescription>
              Acompanhe o status dos emails enviados aos funcionários
            </CardDescription>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => testEmailMutation.mutate()}
            disabled={testEmailMutation.isPending}
            title="Envia um e-mail de teste para o admin logado para validar SMTP/Resend"
          >
            <Send className="w-4 h-4 mr-2" />
            {testEmailMutation.isPending ? "Enviando..." : "Testar envio p/ mim"}
          </Button>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">
              Carregando histórico...
            </div>
          ) : latestEmails.length === 0 ? (
            <div className="text-center py-8">
              <Mail className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">
                Nenhum email de credenciais foi enviado ainda
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {latestEmails.map((email) => (
                <div
                  key={email.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent/50 transition-colors"
                >
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold">{email.employee_name}</h4>
                      {getStatusBadge(email.status)}
                    </div>
                    <p className="text-sm text-muted-foreground">{email.employee_email}</p>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        Enviado {formatDistanceToNow(new Date(email.sent_at), {
                          locale: ptBR,
                          addSuffix: true,
                        })}
                      </div>
                      {email.resend_count > 0 && (
                        <Badge variant="outline" className="text-xs">
                          Reenviado {email.resend_count}x
                        </Badge>
                      )}
                    </div>
                    {email.error_message && (
                      <p className="text-xs text-destructive">
                        Erro: {email.error_message}
                      </p>
                    )}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      resendCredentialsMutation.mutate({
                        employeeId: email.employee_id,
                        email: email.employee_email,
                      })
                    }
                    disabled={resendCredentialsMutation.isPending}
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Reenviar
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
