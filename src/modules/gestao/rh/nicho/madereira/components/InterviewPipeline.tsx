import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/core/ui/library/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { Progress } from "@/core/ui/library/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Label } from "@/core/ui/library/label";
import { Input } from "@/core/ui/library/input";
import { Calendar } from "@/core/ui/library/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/core/ui/library/popover";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/core/ui/hooks/useToast";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { InterviewEvaluation } from "./InterviewEvaluation";
import { PipelineStats } from "./PipelineStats";
import { RH_DATA_CONTRACT } from "@/modules/gestao/rh/nicho/madereira/utils/rhDataContract";
import { 
  ArrowRight, 
  Calendar as CalendarIcon, 
  CheckCircle, 
  Clock, 
  Play, 
  Plus, 
  TrendingUp,
  User,
  XCircle
} from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

type CandidateWithInterviews = {
  id: string;
  name: string;
  email: string;
  position_applied: string;
  classification: string;
  status: string;
  created_at: string;
  interviews: {
    id: string;
    interview_type: string;
    status: string;
    score: number;
    approved: boolean;
    scheduled_date: string;
    interviewer: { name: string };
  }[];
};

type InterviewType = 'triagem' | 'tecnica' | 'comportamental' | 'final';

const INTERVIEW_STAGES: { type: InterviewType; label: string; description: string; order: number }[] = [
  { type: 'triagem', label: 'Triagem', description: 'Avaliação inicial do candidato', order: 1 },
  { type: 'tecnica', label: 'Técnica', description: 'Avaliação de conhecimentos técnicos', order: 2 },
  { type: 'comportamental', label: 'Comportamental', description: 'Avaliação de soft skills', order: 3 },
  { type: 'final', label: 'Final', description: 'Entrevista final com decisão', order: 4 }
];

export const InterviewPipeline = () => {
  const [selectedCandidate, setSelectedCandidate] = useState<CandidateWithInterviews | null>(null);
  const [selectedInterview, setSelectedInterview] = useState<unknown>(null);
  const [showEvaluation, setShowEvaluation] = useState(false);
  const [showScheduleDialog, setShowScheduleDialog] = useState(false);
  const [scheduleForm, setScheduleForm] = useState({
    interview_type: '',
    scheduled_date: new Date(),
    scheduled_time: '',
    interviewer_id: '',
    location: 'online',
    duration_minutes: 60
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  // Fetch candidates with their interviews
  const { data: candidates = [], isLoading } = useQuery({
    queryKey: ['candidates-pipeline', companyId],
    queryFn: async () => {
      if (!companyId) return [];

      console.log('[InterviewPipeline] 🔍 Buscando candidatos para company:', companyId);

      const { data: candidateRows, error: candidatesError } = await supabase
        .from(RH_DATA_CONTRACT.candidatesView)
        .select('*')
        .eq(RH_DATA_CONTRACT.tenantColumn, companyId)
        .order('created_at', { ascending: false });

      if (candidatesError) throw candidatesError;

      const candidateIds = (candidateRows || []).map(candidate => candidate.id);
      if (candidateIds.length === 0) return [];

      const { data: interviewRows, error: interviewsError } = await supabase
        .from(RH_DATA_CONTRACT.interviewsView)
        .select('id, candidate_id, interview_type, status, score, approved, scheduled_date')
        .eq(RH_DATA_CONTRACT.tenantColumn, companyId)
        .in('candidate_id', candidateIds);

      if (interviewsError) throw interviewsError;

      return (candidateRows || []).map(candidate => ({
        ...candidate,
        interviews: (interviewRows || [])
          .filter(interview => interview.candidate_id === candidate.id)
          .map(interview => ({
            ...interview,
            interviewer: { name: '' },
          })),
      })) as CandidateWithInterviews[];
    },
    enabled: !!companyId
  });

  // ✅ CORRIGIDO: core_profiles é tabela global, não filtrar por company!
  const { data: interviewers = [] } = useQuery({
    queryKey: ['interviewers', companyId],
    queryFn: async () => {
      if (!companyId) return [];

      console.log('[InterviewPipeline] 👥 Buscando entrevistadores');

      // ✅ core_profiles é global, só filtrar por role
      const { data, error } = await supabase
        .from('vw_core_profiles')
        .select('user_id, first_name, last_name, email')
        .neq('role', 'colaborador');

      if (error) throw error;
      
      // Formatar nome completo
      return data?.map(p => ({
        user_id: p.user_id,
        name: `${p.first_name} ${p.last_name}`.trim() || p.email
      })) || [];
    },
    enabled: !!companyId
  });

  // Schedule interview mutation
  const scheduleInterviewMutation = useMutation({
    mutationFn: async () => {
      if (!selectedCandidate) throw new Error('No candidate selected');
      if (!scheduleForm.interviewer_id) throw new Error('Entrevistador é obrigatório');
      if (!companyId) throw new Error('Company ID não encontrado');

      const scheduledDateTime = new Date(scheduleForm.scheduled_date);
      const [hours, minutes] = scheduleForm.scheduled_time.split(':');
      scheduledDateTime.setHours(parseInt(hours), parseInt(minutes));

      // ✅ CORRIGIDO: Usar companyId do hook
      const { error } = await supabase
        .from(RH_DATA_CONTRACT.interviewsView)
        .insert({
          candidate_id: selectedCandidate.id,
          hub_company_id: companyId,
          interview_type: scheduleForm.interview_type,
          interviewer_id: scheduleForm.interviewer_id,
          scheduled_date: scheduledDateTime.toISOString(),
          location: scheduleForm.location,
          duration_minutes: scheduleForm.duration_minutes,
          status: 'agendada'
        });

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Entrevista agendada",
        description: "A entrevista foi agendada com sucesso."
      });
      setShowScheduleDialog(false);
      setScheduleForm({
        interview_type: '',
        scheduled_date: new Date(),
        scheduled_time: '',
        interviewer_id: '',
        location: 'online',
        duration_minutes: 60
      });
      queryClient.invalidateQueries({ queryKey: ['candidates-pipeline'] });
    },
    onError: (error) => {
      toast({
        title: "Erro ao agendar entrevista",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const getCandidateProgress = (candidate: CandidateWithInterviews) => {
    const completedStages = INTERVIEW_STAGES.filter(stage => 
      candidate.interviews.some(interview => 
        interview.interview_type === stage.type && 
        interview.status === 'realizada' && 
        interview.approved
      )
    ).length;
    
    return (completedStages / INTERVIEW_STAGES.length) * 100;
  };

  const getNextStage = (candidate: CandidateWithInterviews) => {
    const completedStages = INTERVIEW_STAGES.filter(stage => 
      candidate.interviews.some(interview => 
        interview.interview_type === stage.type && 
        interview.status === 'realizada' && 
        interview.approved
      )
    );

    const nextStageOrder = completedStages.length + 1;
    return INTERVIEW_STAGES.find(stage => stage.order === nextStageOrder);
  };

  const getStageStatus = (candidate: CandidateWithInterviews, stageType: InterviewType) => {
    const interview = candidate.interviews.find(i => i.interview_type === stageType);
    
    if (!interview) return 'not_scheduled';
    if (interview.status === 'agendada') return 'scheduled';
    if (interview.status === 'realizada' && interview.approved) return 'approved';
    if (interview.status === 'realizada' && !interview.approved) return 'rejected';
    if (interview.status === 'cancelada') return 'cancelled';
    
    return 'unknown';
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      not_scheduled: "bg-muted/50 dark:bg-muted/30 text-foreground dark:text-foreground dark:bg-gray-800 dark:text-gray-200",
      scheduled: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      approved: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      rejected: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
      cancelled: "bg-muted/50 dark:bg-muted/30 text-foreground dark:text-foreground dark:bg-gray-800 dark:text-gray-200"
    };

    const labels = {
      not_scheduled: "Não Agendada",
      scheduled: "Agendada",
      approved: "Aprovado",
      rejected: "Reprovado",
      cancelled: "Cancelada"
    };

    return (
      <Badge className={variants[status as keyof typeof variants] || variants.not_scheduled}>
        {labels[status as keyof typeof labels] || status}
      </Badge>
    );
  };

  if (isLoading) {
    return <div className="text-center py-8">Carregando pipeline...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Pipeline Statistics */}
      <PipelineStats />
      
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5" />
          <h2 className="text-lg font-semibold">Pipeline de Entrevistas</h2>
        </div>
      </div>

      {/* Pipeline Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {INTERVIEW_STAGES.map((stage) => {
          const stageCount = candidates.reduce((count, candidate) => {
            const status = getStageStatus(candidate, stage.type);
            return count + (status === 'approved' ? 1 : 0);
          }, 0);

          return (
            <Card key={stage.type}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-medium">{stage.label}</h3>
                  <Badge variant="outline">{stageCount}</Badge>
                </div>
                <p className="text-sm text-muted-foreground">{stage.description}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Candidates Table */}
      <Card>
        <CardHeader>
          <CardTitle>Candidatos no Pipeline</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Candidato</TableHead>
                <TableHead>Progresso</TableHead>
                <TableHead>Triagem</TableHead>
                <TableHead>Técnica</TableHead>
                <TableHead>Comportamental</TableHead>
                <TableHead>Final</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {candidates.map((candidate) => {
                const progress = getCandidateProgress(candidate);
                const nextStage = getNextStage(candidate);

                return (
                  <TableRow key={candidate.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{candidate.name}</div>
                        <div className="text-sm text-muted-foreground">
                          {candidate.position_applied}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <Progress value={progress} className="w-20" />
                        <span className="text-xs text-muted-foreground">
                          {Math.round(progress)}%
                        </span>
                      </div>
                    </TableCell>
                    {INTERVIEW_STAGES.map((stage) => {
                      const status = getStageStatus(candidate, stage.type);
                      const interview = candidate.interviews.find(i => i.interview_type === stage.type);
                      
                      return (
                        <TableCell key={stage.type}>
                          <div className="space-y-1">
                            {getStatusBadge(status)}
                            {interview && interview.status === 'agendada' && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  const interviewData = {
                                    ...interview,
                                    candidate_id: candidate.id,
                                    candidate: {
                                      id: candidate.id,
                                      name: candidate.name,
                                      position_applied: candidate.position_applied,
                                      classification: candidate.classification
                                    }
                                  };
                                  console.log('[InterviewPipeline] 🎯 Abrindo avaliação para:', interviewData);
                                  setSelectedInterview(interviewData);
                                  setShowEvaluation(true);
                                }}
                              >
                                <Play className="w-3 h-3 mr-1" />
                                Avaliar
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      );
                    })}
                    <TableCell>
                      <div className="flex gap-1">
                        {nextStage && (
                          <Dialog open={showScheduleDialog} onOpenChange={setShowScheduleDialog}>
                            <DialogTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedCandidate(candidate);
                                  setScheduleForm(prev => ({
                                    ...prev,
                                    interview_type: nextStage.type
                                  }));
                                }}
                              >
                                <Plus className="w-3 h-3 mr-1" />
                                {nextStage.label}
                              </Button>
                            </DialogTrigger>
                          </Dialog>
                        )}
                        
                        <Dialog open={showScheduleDialog} onOpenChange={setShowScheduleDialog}>
                          <DialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setSelectedCandidate(candidate)}
                            >
                              <CalendarIcon className="w-3 h-3" />
                            </Button>
                          </DialogTrigger>
                        </Dialog>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Schedule Interview Dialog */}
      <Dialog open={showScheduleDialog} onOpenChange={setShowScheduleDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Agendar Entrevista</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Tipo de Entrevista</Label>
              <Select 
                value={scheduleForm.interview_type} 
                onValueChange={(value) => setScheduleForm(prev => ({ ...prev, interview_type: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o tipo" />
                </SelectTrigger>
                <SelectContent>
                  {INTERVIEW_STAGES.map((stage) => (
                    <SelectItem key={stage.type} value={stage.type}>
                      {stage.label} - {stage.description}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Data</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline">
                      <CalendarIcon className="w-4 h-4 mr-2" />
                      {format(scheduleForm.scheduled_date, "dd/MM/yyyy", { locale: ptBR })}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={scheduleForm.scheduled_date}
                      onSelect={(date) => date && setScheduleForm(prev => ({ ...prev, scheduled_date: date }))}
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-2">
                <Label>Horário</Label>
                <Input
                  type="time"
                  value={scheduleForm.scheduled_time}
                  onChange={(e) => setScheduleForm(prev => ({ ...prev, scheduled_time: e.target.value }))}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Entrevistador</Label>
              <Select 
                value={scheduleForm.interviewer_id} 
                onValueChange={(value) => setScheduleForm(prev => ({ ...prev, interviewer_id: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o entrevistador" />
                </SelectTrigger>
                <SelectContent>
                  {interviewers.map((interviewer) => (
                    <SelectItem key={interviewer.user_id} value={interviewer.user_id}>
                      {interviewer.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Local</Label>
                <Select 
                  value={scheduleForm.location} 
                  onValueChange={(value) => setScheduleForm(prev => ({ ...prev, location: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="online">Online</SelectItem>
                    <SelectItem value="presencial">Presencial</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Dura��o (min)</Label>
                <Input
                  type="number"
                  value={scheduleForm.duration_minutes}
                  onChange={(e) => setScheduleForm(prev => ({ ...prev, duration_minutes: parseInt(e.target.value) }))}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowScheduleDialog(false)}>
                Cancelar
              </Button>
              <Button 
                onClick={() => scheduleInterviewMutation.mutate()}
                disabled={
                  scheduleInterviewMutation.isPending || 
                  !scheduleForm.interviewer_id || 
                  !scheduleForm.interview_type ||
                  !scheduleForm.scheduled_time
                }
              >
                {scheduleInterviewMutation.isPending ? "Agendando..." : "Agendar"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Interview Evaluation Dialog */}
      <InterviewEvaluation
        interview={selectedInterview}
        open={showEvaluation}
        onClose={() => {
          setShowEvaluation(false);
          setSelectedInterview(null);
          queryClient.invalidateQueries({ queryKey: ['candidates-pipeline'] });
        }}
      />
    </div>
  );
};
