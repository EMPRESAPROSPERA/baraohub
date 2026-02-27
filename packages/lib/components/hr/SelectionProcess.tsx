import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { Filter, Target, TrendingUp, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type ProcessData = {
  candidate_id: string;
  candidate_name: string;
  position: string;
  classification: string;
  interviews_completed: number;
  total_interviews: number;
  average_score: number;
  latest_status: string;
  next_step: string;
};

export const SelectionProcess = () => {
  const { data: processData = [] } = useQuery({
    queryKey: ['selection-process'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('No user found');

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('user_id', user.id)
        .single();

      if (!profile) throw new Error('Profile not found');

      // Get candidates with interview data
      const { data, error } = await supabase
        .from('candidates')
        .select(`
          id,
          name,
          position_applied,
          classification,
          status,
          interviews:interviews(interview_type, status, score, approved)
        `)
        .eq('company_id', profile.company_id)
        .eq('status', 'em_processo');

      if (error) throw error;

      // Process the data to create a pipeline view
      return data.map((candidate: unknown) => {
        const interviews = candidate.interviews || [];
        const completedInterviews = interviews.filter((i: unknown) => i.status === 'realizada');
        const averageScore = completedInterviews.length > 0 
          ? completedInterviews.reduce((sum: number, i: unknown) => sum + (i.score || 0), 0) / completedInterviews.length 
          : 0;

        // Determine next step based on completed interviews
        const interviewTypes = ['triagem', 'tecnica', 'comportamental', 'final'];
        const completedTypes = completedInterviews.map((i: unknown) => i.interview_type);
        const nextType = interviewTypes.find(type => !completedTypes.includes(type));

        return {
          candidate_id: candidate.id,
          candidate_name: candidate.name,
          position: candidate.position_applied,
          classification: candidate.classification,
          interviews_completed: completedInterviews.length,
          total_interviews: 4, // triagem, tecnica, comportamental, final
          average_score: averageScore,
          latest_status: candidate.status,
          next_step: nextType ? getStepLabel(nextType) : 'Finalizado'
        };
      });
    }
  });

  const { data: stats } = useQuery({
    queryKey: ['selection-stats'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('No user found');

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('user_id', user.id)
        .single();

      if (!profile) throw new Error('Profile not found');

      const { data: candidates } = await supabase
        .from('candidates')
        .select('status, classification')
        .eq('company_id', profile.company_id);

      const { data: interviews } = await supabase
        .from('interviews')
        .select('status, approved')
        .eq('company_id', profile.company_id);

      return {
        total_candidates: candidates?.length || 0,
        in_process: candidates?.filter(c => c.status === 'em_processo').length || 0,
        hired: candidates?.filter(c => c.status === 'contratado').length || 0,
        class_a: candidates?.filter(c => c.classification === 'A').length || 0,
        interviews_completed: interviews?.filter(i => i.status === 'realizada').length || 0,
        approved_rate: interviews?.length ? 
          (interviews.filter(i => i.approved).length / interviews.length * 100) : 0
      };
    }
  });

  const getStepLabel = (type: string) => {
    const labels = {
      triagem: 'Triagem Inicial',
      tecnica: 'Entrevista Técnica',
      comportamental: 'Entrevista Comportamental',
      final: 'Entrevista Final'
    };
    return labels[type as keyof typeof labels] || type;
  };

  const getClassificationBadge = (classification: string) => {
    const variants = {
      A: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      B: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      C: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
      D: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
    };

    return (
      <Badge className={variants[classification as keyof typeof variants] || variants.C}>
        Classe {classification}
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Filter className="h-5 w-5" />
        <h2 className="text-lg font-semibold">Pipeline de Seleção</h2>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-blue-500" />
              <div>
                <p className="text-sm text-muted-foreground">Total</p>
                <p className="text-lg font-semibold">{stats?.total_candidates || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-orange-500" />
              <div>
                <p className="text-sm text-muted-foreground">Em Processo</p>
                <p className="text-lg font-semibold">{stats?.in_process || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-green-500" />
              <div>
                <p className="text-sm text-muted-foreground">Contratados</p>
                <p className="text-lg font-semibold">{stats?.hired || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-purple-500" />
              <div>
                <p className="text-sm text-muted-foreground">Classe A</p>
                <p className="text-lg font-semibold">{stats?.class_a || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-blue-500" />
              <div>
                <p className="text-sm text-muted-foreground">Entrevistas</p>
                <p className="text-lg font-semibold">{stats?.interviews_completed || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-green-500" />
              <div>
                <p className="text-sm text-muted-foreground">Taxa Aprovação</p>
                <p className="text-lg font-semibold">{stats?.approved_rate?.toFixed(1) || 0}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Process Pipeline */}
      <Card>
        <CardHeader>
          <CardTitle>Pipeline de Candidatos</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Candidato</TableHead>
                <TableHead>Classificação</TableHead>
                <TableHead>Progresso</TableHead>
                <TableHead>Nota Média</TableHead>
                <TableHead>Próxima Etapa</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {processData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    Nenhum candidato em processo
                  </TableCell>
                </TableRow>
              ) : (
                processData.map((process: ProcessData) => (
                  <TableRow key={process.candidate_id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{process.candidate_name}</div>
                        <div className="text-sm text-muted-foreground">{process.position}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {getClassificationBadge(process.classification)}
                    </TableCell>
                    <TableCell>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span>{process.interviews_completed}/{process.total_interviews} etapas</span>
                          <span>{Math.round((process.interviews_completed / process.total_interviews) * 100)}%</span>
                        </div>
                        <Progress 
                          value={(process.interviews_completed / process.total_interviews) * 100} 
                          className="h-2"
                        />
                      </div>
                    </TableCell>
                    <TableCell>
                      {process.average_score > 0 ? (
                        <div className="flex items-center gap-1">
                          <span className="font-medium">{process.average_score.toFixed(1)}/10</span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{process.next_step}</Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};