import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/core/lib/supabase";
import { useQuery } from "@tanstack/react-query";
import { 
  Shield, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Search,
  Download,
  RefreshCw,
  Eye,
  Calendar
} from "lucide-react";

interface AuditLog {
  id: string;
  created_at: string;
  user_name: string;
  user_email: string;
  user_role: string;
  user_company: string;
  target_company: string;
  action: string;
  table_name: string;
  access_denied: boolean;
  denial_reason?: string;
  ip_address?: string;
}

interface AccessViolation {
  violation_date: string;
  user_name: string;
  user_email: string;
  user_company: string;
  target_company: string;
  table_accessed: string;
  attempt_count: number;
}

const SecurityAuditDashboard = () => {
  const { toast } = useToast();
  const [dateFilter, setDateFilter] = useState("");
  const [userFilter, setUserFilter] = useState("");
  const [accessFilter, setAccessFilter] = useState("all");
  const [daysBack, setDaysBack] = useState(30);

  // Fetch audit logs
  const { data: auditLogs, isLoading: loadingLogs, refetch: refetchLogs } = useQuery({
    queryKey: ['security-audit-logs', dateFilter, userFilter, accessFilter],
    queryFn: async () => {
      let query = supabase
        .from('company_access_audit')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (dateFilter) {
        query = query.gte('created_at', new Date(dateFilter).toISOString());
      }

      if (userFilter) {
        query = query.or(`user_name.ilike.%${userFilter}%,user_email.ilike.%${userFilter}%`);
      }

      if (accessFilter !== 'all') {
        query = query.eq('access_denied', accessFilter === 'denied');
      }

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    }
  });

  // Fetch access violations summary
  const { data: violations, isLoading: loadingViolations } = useQuery({
    queryKey: ['access-violations', daysBack],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_access_violations', { 
        days_back: daysBack 
      });
      if (error) throw error;
      return data || [];
    }
  });

  const exportAuditLog = () => {
    if (!auditLogs?.length) {
      toast({
        title: "Nenhum dado para exportar",
        description: "Não há registros de auditoria para exportar.",
        variant: "destructive",
      });
      return;
    }

    const csvContent = [
      ["Data", "Usuário", "Email", "Empresa", "Empresa Alvo", "Ação", "Tabela", "Acesso Negado", "Motivo", "IP"],
      ...auditLogs.map(log => [
        new Date(log.created_at).toLocaleString('pt-BR'),
        log.user_name || '',
        log.user_email || '',
        log.user_company || '',
        log.target_company || '',
        log.action || '',
        log.table_name || '',
        log.access_denied ? 'Sim' : 'Não',
        log.denial_reason || '',
        log.ip_address || ''
      ])
    ].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `auditoria-seguranca-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();

    toast({
      title: "Exportação concluída",
      description: "Relatório de auditoria exportado com sucesso.",
    });
  };

  const getActionBadgeVariant = (action: string, accessDenied: boolean) => {
    if (accessDenied) return 'destructive';
    switch (action) {
      case 'SELECT': return 'secondary';
      case 'INSERT': return 'default';
      case 'UPDATE': return 'outline';
      case 'DELETE': return 'destructive';
      default: return 'secondary';
    }
  };

  const getAccessStatusIcon = (accessDenied: boolean) => {
    return accessDenied ? (
      <XCircle className="h-4 w-4 text-red-500" />
    ) : (
      <CheckCircle className="h-4 w-4 text-green-500" />
    );
  };

  const totalAttempts = auditLogs?.length || 0;
  const deniedAttempts = auditLogs?.filter(log => log.access_denied).length || 0;
  const allowedAttempts = totalAttempts - deniedAttempts;
  const deniedPercentage = totalAttempts > 0 ? ((deniedAttempts / totalAttempts) * 100).toFixed(1) : 0;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Shield className="h-6 w-6" />
            Auditoria de Segurança
          </h2>
          <p className="text-muted-foreground">
            Monitoramento de acesso entre empresas e tentativas de violação
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => refetchLogs()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Atualizar
          </Button>
          <Button variant="outline" size="sm" onClick={exportAuditLog}>
            <Download className="h-4 w-4 mr-2" />
            Exportar
          </Button>
        </div>
      </div>

      {/* Security Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Tentativas</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalAttempts}</div>
            <p className="text-xs text-muted-foreground">
              Últimos {daysBack} dias
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Acessos Permitidos</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{allowedAttempts}</div>
            <p className="text-xs text-muted-foreground">
              {((allowedAttempts / totalAttempts) * 100).toFixed(1)}% do total
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Acessos Negados</CardTitle>
            <XCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{deniedAttempts}</div>
            <p className="text-xs text-muted-foreground">
              {deniedPercentage}% do total
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Status de Segurança</CardTitle>
            <AlertTriangle className={`h-4 w-4 ${deniedAttempts > 5 ? 'text-red-500' : 'text-green-500'}`} />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${deniedAttempts > 5 ? 'text-red-600' : 'text-green-600'}`}>
              {deniedAttempts > 5 ? 'ATENÇÃO' : 'NORMAL'}
            </div>
            <p className="text-xs text-muted-foreground">
              {deniedAttempts > 5 ? 'Revisar violações' : 'Sistema protegido'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Filtros de Auditoria</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label htmlFor="date-filter">Data (a partir de)</Label>
              <Input
                id="date-filter"
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="user-filter">Usuário/Email</Label>
              <Input
                id="user-filter"
                placeholder="Buscar por nome ou email"
                value={userFilter}
                onChange={(e) => setUserFilter(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="access-filter">Tipo de Acesso</Label>
              <Select value={accessFilter} onValueChange={setAccessFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="allowed">Apenas Permitidos</SelectItem>
                  <SelectItem value="denied">Apenas Negados</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="days-back">Período (dias)</Label>
              <Select value={daysBack.toString()} onValueChange={(value) => setDaysBack(Number(value))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">7 dias</SelectItem>
                  <SelectItem value="15">15 dias</SelectItem>
                  <SelectItem value="30">30 dias</SelectItem>
                  <SelectItem value="60">60 dias</SelectItem>
                  <SelectItem value="90">90 dias</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Violations Summary */}
      {violations && violations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              Resumo de Violações
            </CardTitle>
            <CardDescription>
              Tentativas de acesso não autorizado agrupadas por usuário e data
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {violations.slice(0, 5).map((violation: AccessViolation, index: number) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded-lg bg-red-50 dark:bg-red-950/10">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="destructive">{violation.attempt_count} tentativas</Badge>
                      <span className="font-semibold">{violation.user_name || 'Usuário desconhecido'}</span>
                      <span className="text-sm text-muted-foreground">({violation.user_email || 'Email não informado'})</span>
                    </div>
                    <div className="text-sm text-muted-foreground mt-1">
                      <span>{violation.user_company || 'Empresa não informada'}</span> → <span>{violation.target_company || 'Empresa alvo não informada'}</span>
                      <span className="ml-2">Tabela: {violation.table_accessed || 'Não informada'}</span>
                    </div>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {new Date(violation.violation_date).toLocaleDateString('pt-BR')}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Audit Log Table */}
      <Card>
        <CardHeader>
          <CardTitle>Log Detalhado de Auditoria</CardTitle>
          <CardDescription>
            Registro completo de tentativas de acesso entre empresas
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loadingLogs ? (
            <div className="text-center py-8">Carregando logs de auditoria...</div>
          ) : auditLogs?.length === 0 ? (
            <div className="text-center py-8">
              <Shield className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">Nenhum log de auditoria encontrado</p>
              <p className="text-sm text-muted-foreground mt-2">
                Ajuste os filtros para visualizar mais registros
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Status</TableHead>
                  <TableHead>Data/Hora</TableHead>
                  <TableHead>Usuário</TableHead>
                  <TableHead>Empresa Origem</TableHead>
                  <TableHead>Empresa Alvo</TableHead>
                  <TableHead>Ação</TableHead>
                  <TableHead>Tabela</TableHead>
                  <TableHead>IP</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {auditLogs?.map((log) => (
                  <TableRow key={log.id} className={log.access_denied ? 'bg-red-50 dark:bg-red-950/10' : ''}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {getAccessStatusIcon(log.access_denied)}
                        <span className="text-xs">
                          {log.access_denied ? 'NEGADO' : 'PERMITIDO'}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      {new Date(log.created_at).toLocaleString('pt-BR')}
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{log.user_name}</div>
                        <div className="text-xs text-muted-foreground">{log.user_email}</div>
                        <Badge variant="outline" className="text-xs mt-1">
                          {log.user_role}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{String(log.user_company || 'N/A')}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{String(log.target_company || 'N/A')}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={getActionBadgeVariant(log.action, log.access_denied)}>
                        {String(log.action || 'N/A')}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-sm">{String(log.table_name || 'N/A')}</TableCell>
                    <TableCell className="text-xs font-mono">{String(log.ip_address || 'N/A')}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default SecurityAuditDashboard;