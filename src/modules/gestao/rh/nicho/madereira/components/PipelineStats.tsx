import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Progress } from "@/core/ui/library/progress";
import { supabase } from "@/integrations/supabase/client";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { 
  CheckCircle, 
  Clock, 
  Target, 
  TrendingUp, 
  Users,
  XCircle
} from "lucide-react";

type PipelineStatsData = {
  totalCandidates: number;
  totalInterviews: number;
  completedInterviews: number;
  approvedInterviews: number;
  rejectedInterviews: number;
  avgScore: number;
  conversionRate: number;
  stageStats: {
    stage: string;
    total: number;
    approved: number;
    avgScore: number;
  }[];
};

export const PipelineStats = () => {
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  const { data: stats, isLoading } = useQuery({
    queryKey: ['pipeline-stats', companyId],
    queryFn: async (): Promise<PipelineStatsData> => {
      if (!companyId) return {
        totalCandidates: 0,
        totalInterviews: 0,
        completedInterviews: 0,
        approvedInterviews: 0,
        rejectedInterviews: 0,
        avgScore: 0,
        conversionRate: 0,
        stageStats: []
      };

      console.log('[PipelineStats] 📊 Buscando estatísticas para company:', companyId);

      // ✅ CORRIGIDO: candidates e interviews usam company_id
      const { data: candidates, error: candidatesError } = await supabase
        .from('mod_rh_candidatos')
        .select('id')
        .eq('company_id', companyId);

      if (candidatesError) throw candidatesError;

      const { data: interviews, error: interviewsError } = await supabase
        .from('mod_rh_entrevistas')
        .select(`
          id,
          interview_type,
          status,
          score,
          approved,
          candidate_id
        `)
        .eq('company_id', companyId);

      if (interviewsError) throw interviewsError;

      const totalCandidates = candidates?.length || 0;
      const totalInterviews = interviews?.length || 0;
      const completedInterviews = interviews?.filter(i => i.status === 'realizada').length || 0;
      const approvedInterviews = interviews?.filter(i => i.approved).length || 0;
      const rejectedInterviews = completedInterviews - approvedInterviews;

      const scores = interviews?.filter(i => i.score).map(i => i.score) || [];
      const avgScore = scores.length > 0 ? scores.reduce((sum, score) => sum + score, 0) / scores.length : 0;

      const conversionRate = totalCandidates > 0 ? (approvedInterviews / totalCandidates) * 100 : 0;

      // Stage statistics
      const stages = ['triagem', 'tecnica', 'comportamental', 'final'];
      const stageStats = stages.map(stage => {
        const stageInterviews = interviews?.filter(i => i.interview_type === stage) || [];
        const stageApproved = stageInterviews.filter(i => i.approved).length;
        const stageScores = stageInterviews.filter(i => i.score).map(i => i.score);
        const stageAvgScore = stageScores.length > 0 ? stageScores.reduce((sum, score) => sum + score, 0) / stageScores.length : 0;

        return {
          stage,
          total: stageInterviews.length,
          approved: stageApproved,
          avgScore: stageAvgScore
        };
      });

      return {
        totalCandidates,
        totalInterviews,
        completedInterviews,
        approvedInterviews,
        rejectedInterviews,
        avgScore,
        conversionRate,
        stageStats
      };
    },
    enabled: !!companyId
  });

  const getStageLabel = (stage: string) => {
    const labels = {
      triagem: 'Triagem',
      tecnica: 'Técnica',
      comportamental: 'Comportamental',
      final: 'Final'
    };
    return labels[stage as keyof typeof labels] || stage;
  };

  if (isLoading) {
    return <div className="text-center py-4">Carregando estatísticas...</div>;
  }

  if (!stats) {
    return <div className="text-center py-4">Não foi possível carregar as estatísticas.</div>;
  }

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-blue-500" />
              <div>
                <p className="text-sm text-muted-foreground">Candidatos</p>
                <p className="text-2xl font-bold">{stats.totalCandidates}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-orange-500" />
              <div>
                <p className="text-sm text-muted-foreground">Entrevistas</p>
                <p className="text-2xl font-bold">{stats.totalInterviews}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-500" />
              <div>
                <p className="text-sm text-muted-foreground">Concluídas</p>
                <p className="text-2xl font-bold">{stats.completedInterviews}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-purple-500" />
              <div>
                <p className="text-sm text-muted-foreground">Aprovados</p>
                <p className="text-2xl font-bold">{stats.approvedInterviews}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-indigo-500" />
              <div>
                <p className="text-sm text-muted-foreground">Nota Média</p>
                <p className="text-2xl font-bold">{stats.avgScore.toFixed(1)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-pink-500" />
              <div>
                <p className="text-sm text-muted-foreground">Taxa Conversão</p>
                <p className="text-2xl font-bold">{stats.conversionRate.toFixed(1)}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Stage Performance */}
      <Card>
        <CardHeader>
          <CardTitle>Performance por Etapa</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {stats.stageStats.map((stage) => {
              const approvalRate = stage.total > 0 ? (stage.approved / stage.total) * 100 : 0;
              
              return (
                <div key={stage.stage} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{getStageLabel(stage.stage)}</span>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span>{stage.approved}/{stage.total} aprovados</span>
                      <span>Nota: {stage.avgScore.toFixed(1)}</span>
                      <span>{approvalRate.toFixed(1)}%</span>
                    </div>
                  </div>
                  <Progress value={approvalRate} className="h-2" />
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};