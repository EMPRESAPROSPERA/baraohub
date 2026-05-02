import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/core/ui/library/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { Calendar, CheckCircle, Clock, Users, Video, XCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { InterviewForm } from "./InterviewForm";
import { InterviewEvaluation } from "./InterviewEvaluation";

type Interview = {
  id: string;
  interview_type: string;
  scheduled_date: string;
  duration_minutes: number;
  status: string;
  location: string;
  score: number;
  approved: boolean;
  candidate_id: string;
  candidate: {
    id: string;
    name: string;
    position_applied: string;
    classification: string;
    resume_file_url?: string;
  };
  interviewer: {
    name: string;
  };
};

export const InterviewManager = () => {
  const [showForm, setShowForm] = useState(false);
  const [selectedInterview, setSelectedInterview] = useState<Interview | null>(null);
  const [showEvaluation, setShowEvaluation] = useState(false);
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  const { data: interviews = [], refetch } = useQuery({
    queryKey: ['interviews', companyId],
    queryFn: async () => {
      if (!companyId) return [];

      const { data, error } = await supabase
        .from('vw_mod_rh_entrevistas')
        .select('*')
        .eq('hub_company_id', companyId)
        .order('scheduled_date', { ascending: true });

      if (error) throw error;
      const rows = data ?? [];
      if (rows.length === 0) return [];

      const candidateIds = Array.from(new Set(rows.map((r: any) => r.candidate_id).filter(Boolean)));
      const interviewerIds = Array.from(new Set(rows.map((r: any) => r.interviewer_id).filter(Boolean)));

      const [candidatesRes, interviewersRes] = await Promise.all([
        candidateIds.length
          ? supabase
              .from('vw_mod_rh_candidatos')
              .select('id, name, position_applied, classification, resume_file_url')
              .in('id', candidateIds)
          : Promise.resolve({ data: [] as any[] }),
        interviewerIds.length
          ? supabase
              .from('vw_core_profiles')
              .select('id, name')
              .in('id', interviewerIds)
          : Promise.resolve({ data: [] as any[] }),
      ]);

      const candMap = new Map((candidatesRes.data ?? []).map((c: any) => [c.id, c]));
      const intMap = new Map((interviewersRes.data ?? []).map((p: any) => [p.id, p]));

      return rows.map((r: any) => ({
        ...r,
        candidate: candMap.get(r.candidate_id) ?? null,
        interviewer: intMap.get(r.interviewer_id) ?? null,
      }));
    },
    enabled: !!companyId
  });

  const getInterviewTypeBadge = (type: string) => {
    const variants = {
      triagem: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      tecnica: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
      comportamental: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      final: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200"
    };

    const labels = {
      triagem: "Triagem",
      tecnica: "Técnica",
      comportamental: "Comportamental",
      final: "Final"
    };

    return (
      <Badge className={variants[type as keyof typeof variants] || variants.triagem}>
        {labels[type as keyof typeof labels] || type}
      </Badge>
    );
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      agendada: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
      realizada: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      cancelada: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
    };

    const labels = {
      agendada: "Agendada",
      realizada: "Realizada",
      cancelada: "Cancelada"
    };

    return (
      <Badge className={variants[status as keyof typeof variants] || variants.agendada}>
        {labels[status as keyof typeof labels] || status}
      </Badge>
    );
  };

  if (showForm) {
    return (
      <InterviewForm
        onSuccess={() => {
          setShowForm(false);
          refetch();
        }}
        onCancel={() => setShowForm(false)}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          <h2 className="text-lg font-semibold">Gestão de Entrevistas</h2>
        </div>
        <Button onClick={() => setShowForm(true)}>
          Agendar Entrevista
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-blue-500" />
              <div>
                <p className="text-sm text-muted-foreground">Agendadas</p>
                <p className="text-lg font-semibold">
                  {interviews.filter(i => i.status === 'agendada').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-500" />
              <div>
                <p className="text-sm text-muted-foreground">Realizadas</p>
                <p className="text-lg font-semibold">
                  {interviews.filter(i => i.status === 'realizada').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-purple-500" />
              <div>
                <p className="text-sm text-muted-foreground">Aprovados</p>
                <p className="text-lg font-semibold">
                  {interviews.filter(i => i.approved).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <XCircle className="h-4 w-4 text-red-500" />
              <div>
                <p className="text-sm text-muted-foreground">Canceladas</p>
                <p className="text-lg font-semibold">
                  {interviews.filter(i => i.status === 'cancelada').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Agenda de Entrevistas</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Candidato</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Data/Hora</TableHead>
                <TableHead>Entrevistador</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Nota</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {interviews.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    Nenhuma entrevista agendada
                  </TableCell>
                </TableRow>
              ) : (
                interviews.map((interview: Interview) => (
                  <TableRow key={interview.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{interview.candidate?.name || 'Candidato não encontrado'}</div>
                        <div className="text-sm text-muted-foreground">
                          {interview.candidate?.position_applied || '-'}
                        </div>
                        {interview.candidate?.classification && (
                          <Badge variant="outline" className="mt-1">
                            Classe {interview.candidate.classification}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{getInterviewTypeBadge(interview.interview_type)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        <span className="text-sm">
                          {new Date(interview.scheduled_date).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 mt-1">
                        <Clock className="h-3 w-3" />
                        <span className="text-sm">
                          {new Date(interview.scheduled_date).toLocaleTimeString([], { 
                            hour: '2-digit', 
                            minute: '2-digit' 
                          })}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 mt-1">
                        {interview.location === 'online' ? (
                          <Video className="h-3 w-3" />
                        ) : (
                          <Users className="h-3 w-3" />
                        )}
                        <span className="text-xs text-muted-foreground">
                          {interview.duration_minutes}min
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>{interview.interviewer?.name || 'Não definido'}</TableCell>
                    <TableCell>{getStatusBadge(interview.status)}</TableCell>
                    <TableCell>
                      {interview.score ? (
                        <div className="flex items-center gap-1">
                          <span className="font-medium">{interview.score}/10</span>
                          {interview.approved ? (
                            <CheckCircle className="h-4 w-4 text-green-500" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500" />
                          )}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => {
                          console.log('[InterviewManager] 🎯 Abrindo avaliação para:', interview);
                          setSelectedInterview(interview);
                          setShowEvaluation(true);
                        }}
                      >
                        Avaliar
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <InterviewEvaluation
        interview={selectedInterview}
        open={showEvaluation}
        onClose={() => {
          setShowEvaluation(false);
          setSelectedInterview(null);
        }}
      />
    </div>
  );
};