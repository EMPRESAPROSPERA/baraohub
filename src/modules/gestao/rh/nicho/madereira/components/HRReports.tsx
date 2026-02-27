import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { Progress } from "@/core/ui/library/progress";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Award, Clock, FileText, Target, TrendingUp, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { getColorValue } from "@/modules/comercial/crm/utils/colorMappings";

export const HRReports = () => {
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  const { data: reportData } = useQuery({
    queryKey: ['hr-reports', companyId],
    queryFn: async () => {
      if (!companyId) return {
        candidates: [],
        interviews: [],
        timeTracking: []
      };

      console.log('[HRReports] 📊 Buscando relatórios para company:', companyId);

      // ✅ CORRIGIDO: Todas as tabelas de RH usam company_id
      const { data: candidates } = await supabase
        .from(TABLES.RH_CANDIDATES)
        .select('*')
        .eq('company_id', companyId);

      const { data: interviews } = await supabase
        .from(TABLES.RH_INTERVIEWS)
        .select('*')
        .eq('company_id', companyId);

      const { data: timeTracking } = await supabase
        .from(TABLES.RH_TIME_TRACKING)
        .select('*')
        .eq('company_id', companyId);

      console.log('[HRReports] ✅ Dados carregados:', {
        candidates: candidates?.length || 0,
        interviews: interviews?.length || 0,
        timeTracking: timeTracking?.length || 0
      });

      return {
        candidates: candidates || [],
        interviews: interviews || [],
        timeTracking: timeTracking || []
      };
    },
    enabled: !!companyId
  });

  // Process data for charts
  const candidatesByClass = reportData?.candidates.reduce((acc: unknown, candidate: unknown) => {
    acc[candidate.classification] = (acc[candidate.classification] || 0) + 1;
    return acc;
  }, {}) || {};

  const candidatesByStatus = reportData?.candidates.reduce((acc: unknown, candidate: unknown) => {
    acc[candidate.status] = (acc[candidate.status] || 0) + 1;
    return acc;
  }, {}) || {};

  const interviewsByType = reportData?.interviews.reduce((acc: unknown, interview: unknown) => {
    acc[interview.interview_type] = (acc[interview.interview_type] || 0) + 1;
    return acc;
  }, {}) || {};

  const classificationData = [
    { name: 'Classe A', value: candidatesByClass.A || 0, color: getColorValue('--color-success') },
    { name: 'Classe B', value: candidatesByClass.B || 0, color: getColorValue('--color-primary') },
    { name: 'Classe C', value: candidatesByClass.C || 0, color: getColorValue('--color-warning') },
    { name: 'Classe D', value: candidatesByClass.D || 0, color: getColorValue('--color-destructive') }
  ];

  const statusData = [
    { name: 'Novo', value: candidatesByStatus.novo || 0 },
    { name: 'Em Processo', value: candidatesByStatus.em_processo || 0 },
    { name: 'Contratado', value: candidatesByStatus.contratado || 0 },
    { name: 'Rejeitado', value: candidatesByStatus.rejeitado || 0 }
  ];

  const interviewData = [
    { name: 'Triagem', value: interviewsByType.triagem || 0 },
    { name: 'Técnica', value: interviewsByType.tecnica || 0 },
    { name: 'Comportamental', value: interviewsByType.comportamental || 0 },
    { name: 'Final', value: interviewsByType.final || 0 }
  ];

  const totalCandidates = reportData?.candidates.length || 0;
  const totalInterviews = reportData?.interviews.length || 0;
  const hiredCandidates = candidatesByStatus.contratado || 0;
  const conversionRate = totalCandidates > 0 ? (hiredCandidates / totalCandidates * 100) : 0;
  const averageInterviewsPerCandidate = totalCandidates > 0 ? (totalInterviews / totalCandidates) : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <FileText className="h-5 w-5" />
        <h2 className="text-lg font-semibold">Relatórios de RH</h2>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-blue-500" />
              <div>
                <p className="text-sm text-muted-foreground">Total de Candidatos</p>
                <p className="text-2xl font-bold">{totalCandidates}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-orange-500" />
              <div>
                <p className="text-sm text-muted-foreground">Entrevistas Realizadas</p>
                <p className="text-2xl font-bold">{totalInterviews}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-green-500" />
              <div>
                <p className="text-sm text-muted-foreground">Contratações</p>
                <p className="text-2xl font-bold">{hiredCandidates}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-purple-500" />
              <div>
                <p className="text-sm text-muted-foreground">Taxa de Conversão</p>
                <p className="text-2xl font-bold">{conversionRate.toFixed(1)}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Classification Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Distribuição por Classificação</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={classificationData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {classificationData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="grid grid-cols-2 gap-2 mt-4">
              {classificationData.map((item, index) => (
                <div key={index} className="flex items-center gap-2">
                  <div 
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-sm">{item.name}: {item.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Interview Types */}
        <Card>
          <CardHeader>
            <CardTitle>Entrevistas por Tipo</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={interviewData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value" fill={getColorValue('--color-primary')} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Status by Candidates */}
      <Card>
        <CardHeader>
          <CardTitle>Status dos Candidatos</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={statusData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="value" fill="#22c55e" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Performance Metrics */}
      <Card>
        <CardHeader>
          <CardTitle>Métricas de Performance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm font-medium">Taxa de Conversão</span>
                <span className="text-sm text-muted-foreground">{conversionRate.toFixed(1)}%</span>
              </div>
              <Progress value={conversionRate} className="h-2" />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm font-medium">Entrevistas por Candidato</span>
                <span className="text-sm text-muted-foreground">{averageInterviewsPerCandidate.toFixed(1)}</span>
              </div>
              <Progress value={Math.min(averageInterviewsPerCandidate * 25, 100)} className="h-2" />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm font-medium">Candidatos Classe A</span>
                <span className="text-sm text-muted-foreground">
                  {totalCandidates > 0 ? ((candidatesByClass.A || 0) / totalCandidates * 100).toFixed(1) : 0}%
                </span>
              </div>
              <Progress 
                value={totalCandidates > 0 ? ((candidatesByClass.A || 0) / totalCandidates * 100) : 0} 
                className="h-2" 
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary Table */}
      <Card>
        <CardHeader>
          <CardTitle>Resumo por Vaga</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Posição</TableHead>
                <TableHead>Candidatos</TableHead>
                <TableHead>Entrevistas</TableHead>
                <TableHead>Contratados</TableHead>
                <TableHead>Taxa Sucesso</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {/* Group candidates by position */}
              {Object.entries(
                reportData?.candidates.reduce((acc: unknown, candidate: unknown) => {
                  const pos = candidate.position_applied;
                  if (!acc[pos]) {
                    acc[pos] = {
                      candidates: 0,
                      interviews: 0,
                      hired: 0
                    };
                  }
                  acc[pos].candidates++;
                  if (candidate.status === 'contratado') acc[pos].hired++;
                  return acc;
                }, {}) || {}
              ).map(([position, data]: [string, unknown]) => (
                <TableRow key={position}>
                  <TableCell className="font-medium">{position}</TableCell>
                  <TableCell>{data.candidates}</TableCell>
                  <TableCell>
                    {reportData?.interviews.filter((i: unknown) => 
                      reportData.candidates.find((c: unknown) => 
                        c.id === i.candidate_id && c.position_applied === position
                      )
                    ).length || 0}
                  </TableCell>
                  <TableCell>{data.hired}</TableCell>
                  <TableCell>
                    <Badge variant={data.candidates > 0 && (data.hired / data.candidates) >= 0.2 ? "default" : "secondary"}>
                      {data.candidates > 0 ? ((data.hired / data.candidates) * 100).toFixed(1) : 0}%
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};