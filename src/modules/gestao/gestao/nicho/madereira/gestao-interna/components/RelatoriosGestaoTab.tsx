import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { AlertTriangle, BarChart3, Brain, Calendar, CheckCircle, TrendingUp, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";

interface GestaoInsight {
  type: 'success' | 'warning' | 'alert';
  title: string;
  description: string;
  action: string;
}

export const RelatoriosGestaoTab = () => {
  // ✅ CORRIGIDO: Usar useCompanyScope ao invés de buscar company_id do core_profiles
  const { data: companyScopeData } = useCompanyScope();
  const companyId = companyScopeData?.companyId;

  console.log('[RelatoriosGestaoTab] 🚀 Componente renderizado - companyId:', companyId);

  const { data: stats, isLoading } = useQuery({
    queryKey: ['gestao-stats', companyId],
    queryFn: async () => {
      console.log('[RelatoriosGestaoTab] 🔍 Buscando estatísticas para company:', companyId);
      
      if (!companyId) throw new Error('Empresa não identificada');

      const [reunioesData, atasData, planosData] = await Promise.all([
        supabase
          .from('mod_gestao_reunioes')
          .select('*')
          .eq('hub_company_id', companyId),
        supabase
          .from('mod_gestao_atas_reuniao')
          .select('*')
          .eq('hub_company_id', companyId),
        supabase
          .from('mod_gestao_planos_acao')
          .select('*')
          .eq('hub_company_id', companyId)
      ]);

      const reunioes = reunioesData.data || [];
      const atas = atasData.data || [];
      const planos = planosData.data || [];

      console.log('[RelatoriosGestaoTab] 📊 Dados brutos:', {
        'reunioes.length': reunioes.length,
        'atas.length': atas.length,
        'planos.length': planos.length
      });

      // Calcular métricas
      const totalReunioes = reunioes.length;
      const reunioesAgendadas = reunioes.filter(r => r.status === 'agendada').length;
      const reunioesConcluidas = reunioes.filter(r => r.status === 'concluida').length;
      const taxaConclusaoReunioes = totalReunioes > 0 ? (reunioesConcluidas / totalReunioes) * 100 : 0;

      const totalPlanos = planos.length;
      const planosConcluidos = planos.filter(p => p.status === 'concluida').length;
      const planosEmAndamento = planos.filter(p => p.status === 'em-andamento').length;
      const planosPendentes = planos.filter(p => p.status === 'pendente').length;
      const taxaConclusaoPlanos = totalPlanos > 0 ? (planosConcluidos / totalPlanos) * 100 : 0;

      const reunioesComAta = atas.length;
      const reunioesSemAta = reunioesConcluidas - reunioesComAta;
      const taxaDocumentacao = reunioesConcluidas > 0 ? (reunioesComAta / reunioesConcluidas) * 100 : 0;

      // Análise por setor
      const setores = ['marketing', 'comercial', 'financeiro', 'producao', 'rh', 'logistica', 'geral', 'lideranca'];
      
      // Contar reuniões por setor (incluindo vazios como "não definido")
      const reunioesPorSetor = setores.map(setor => ({
        setor,
        count: reunioes.filter(r => r.setor === setor).length
      }));
      
      // Adicionar reuniões sem setor definido
      const reunioesSemSetor = reunioes.filter(r => !r.setor || r.setor === '').length;
      if (reunioesSemSetor > 0) {
        reunioesPorSetor.push({
          setor: 'sem_definicao',
          count: reunioesSemSetor
        });
      }

      const planosPorSetor = setores.map(setor => ({
        setor,
        total: planos.filter(p => p.setor === setor).length,
        concluidos: planos.filter(p => p.setor === setor && p.status === 'concluida').length
      }));
      
      // Adicionar planos sem setor definido
      const planosSemSetor = planos.filter(p => !p.setor || p.setor === '');
      if (planosSemSetor.length > 0) {
        planosPorSetor.push({
          setor: 'sem_definicao',
          total: planosSemSetor.length,
          concluidos: planosSemSetor.filter(p => p.status === 'concluida').length
        });
      }

      return {
        totalReunioes,
        reunioesAgendadas,
        reunioesConcluidas,
        taxaConclusaoReunioes,
        totalPlanos,
        planosConcluidos,
        planosEmAndamento,
        planosPendentes,
        taxaConclusaoPlanos,
        reunioesComAta,
        reunioesSemAta,
        taxaDocumentacao,
        reunioesPorSetor,
        planosPorSetor
      };
    },
    enabled: !!companyId,
  });

  console.log('[RelatoriosGestaoTab] 📦 Estado atual:', {
    'stats': stats,
    'isLoading': isLoading,
    'companyId': companyId
  });

  const generateInsights = (): GestaoInsight[] => {
    if (!stats) return [];

    const insights: GestaoInsight[] = [];

    if (stats.reunioesSemAta > 3) {
      insights.push({
        type: 'warning',
        title: 'Reuniões Sem Ata',
        description: `${stats.reunioesSemAta} reuniões concluídas não possuem ata registrada.`,
        action: 'Registrar atas pendentes'
      });
    }

    if (stats.taxaConclusaoPlanos < 50 && stats.totalPlanos > 5) {
      insights.push({
        type: 'alert',
        title: 'Baixa Conclusão de Planos',
        description: `Apenas ${stats.taxaConclusaoPlanos.toFixed(1)}% dos planos de ação foram concluídos.`,
        action: 'Revisar planos em andamento'
      });
    }

    if (stats.taxaConclusaoPlanos > 80 && stats.totalPlanos > 5) {
      insights.push({
        type: 'success',
        title: 'Excelente Execução',
        description: `${stats.taxaConclusaoPlanos.toFixed(1)}% dos planos de ação foram concluídos!`,
        action: 'Manter o ritmo'
      });
    }

    if (stats.taxaDocumentacao > 90) {
      insights.push({
        type: 'success',
        title: 'Ótima Documentação',
        description: `${stats.taxaDocumentacao.toFixed(1)}% das reuniões possuem ata registrada.`,
        action: 'Continuar documentando'
      });
    }

    if (stats.planosPendentes > stats.planosEmAndamento * 2 && stats.totalPlanos > 5) {
      insights.push({
        type: 'warning',
        title: 'Muitos Planos Pendentes',
        description: `${stats.planosPendentes} planos aguardando início de execução.`,
        action: 'Priorizar e iniciar planos'
      });
    }

    if (insights.length === 0) {
      insights.push({
        type: 'success',
        title: 'Tudo em Ordem',
        description: 'Todos os indicadores estão dentro dos parâmetros esperados!',
        action: 'Continuar monitorando'
      });
    }

    return insights;
  };

  const insights = generateInsights();

  if (isLoading) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        Carregando relatórios...
      </div>
    );
  }

  const getSetorLabel = (setor: string) => {
    const labels: Record<string, string> = {
      'marketing': 'Marketing',
      'comercial': 'Comercial',
      'financeiro': 'Financeiro',
      'producao': 'Produção',
      'rh': 'RH',
      'logistica': 'Logística',
      'geral': 'Geral',
      'lideranca': 'Liderança',
      'sem_definicao': 'Sem Definição'
    };
    return labels[setor] || setor;
  };

  return (
    <div className="space-y-6">
      {/* KPIs Principais */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Reuniões</p>
                <p className="text-2xl font-bold">{stats?.totalReunioes || 0}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {stats?.reunioesAgendadas || 0} agendadas
                </p>
              </div>
              <Calendar className="w-8 h-8 text-blue-400" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Planos de Ação</p>
                <p className="text-2xl font-bold">{stats?.totalPlanos || 0}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {stats?.planosEmAndamento || 0} em andamento
                </p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-400" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Taxa Conclusão</p>
                <p className="text-2xl font-bold">
                  {stats?.taxaConclusaoPlanos?.toFixed(1) || 0}%
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {stats?.planosConcluidos || 0} concluídos
                </p>
              </div>
              <TrendingUp className="w-8 h-8 text-purple-400" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Documentação</p>
                <p className="text-2xl font-bold">
                  {stats?.taxaDocumentacao?.toFixed(1) || 0}%
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {stats?.reunioesComAta || 0} atas
                </p>
              </div>
              <BarChart3 className="w-8 h-8 text-orange-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Insights IA */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="w-5 h-5" />
            Insights Inteligentes
          </CardTitle>
          <CardDescription>
            Análises automáticas sobre sua gestão interna
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {insights.map((insight, index) => (
              <Card key={index} className={`border-l-4 ${
                insight.type === 'success' ? 'border-l-green-500' :
                insight.type === 'warning' ? 'border-l-yellow-500' : 'border-l-red-500'
              }`}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0">
                      {insight.type === 'success' ? (
                        <CheckCircle className="w-5 h-5 text-green-500" />
                      ) : (
                        <AlertTriangle className={`w-5 h-5 ${
                          insight.type === 'warning' ? 'text-yellow-500' : 'text-red-500'
                        }`} />
                      )}
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold mb-1">{insight.title}</h4>
                      <p className="text-sm text-muted-foreground mb-2">{insight.description}</p>
                      <Badge variant="outline" className="text-xs">
                        {insight.action}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Análise por Setor */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Reuniões por Setor</CardTitle>
            <CardDescription>Distribuição de reuniões por departamento</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats?.reunioesPorSetor
                .filter(s => s.count > 0)
                .sort((a, b) => b.count - a.count)
                .map((setor) => (
                  <div key={setor.setor} className="flex items-center justify-between">
                    <span className="text-sm font-medium">{getSetorLabel(setor.setor)}</span>
                    <div className="flex items-center gap-2">
                      <div className="w-32 h-2 bg-muted rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-blue-500" 
                          style={{ width: `${(setor.count / (stats?.totalReunioes || 1)) * 100}%` }}
                        />
                      </div>
                      <span className="text-sm font-bold w-8 text-right">{setor.count}</span>
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Planos de Ação por Setor</CardTitle>
            <CardDescription>Status de execução por departamento</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats?.planosPorSetor
                .filter(s => s.total > 0)
                .sort((a, b) => b.total - a.total)
                .map((setor) => {
                  const percentConcluido = setor.total > 0 ? (setor.concluidos / setor.total) * 100 : 0;
                  return (
                    <div key={setor.setor} className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">{getSetorLabel(setor.setor)}</span>
                        <span className="text-xs text-muted-foreground">
                          {setor.concluidos}/{setor.total} concluídos
                        </span>
                      </div>
                      <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-green-500" 
                          style={{ width: `${percentConcluido}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
