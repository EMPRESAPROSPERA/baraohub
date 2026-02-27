import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/core/ui/library/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Progress } from "@/core/ui/library/progress";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { RadioGroup, RadioGroupItem } from "@/core/ui/library/radio-group";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Input } from "@/core/ui/library/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/core/ui/hooks/useToast";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { 
  Calendar, 
  CheckCircle, 
  ChevronLeft, 
  ChevronRight,
  Edit,
  FileText,
  Save,
  XCircle
} from "lucide-react";

type InterviewAnswer = {
  question_id: string;
  answer?: string;
  score?: number;
  interviewer_notes?: string;
};

type InterviewEvaluationProps = {
  interview: {
    id: string;
    interview_type: string;
    candidate_id: string;
    candidate: {
      id: string;
      name: string;
      position_applied: string;
      classification: string;
    };
  };
  open: boolean;
  onClose: () => void;
};

export const InterviewEvaluation = ({ interview, open, onClose }: InterviewEvaluationProps) => {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [showSummary, setShowSummary] = useState(false);
  const [answers, setAnswers] = useState<Record<string, InterviewAnswer>>({});
  const [isEditMode, setIsEditMode] = useState(false);
  const [showScheduleNext, setShowScheduleNext] = useState(false);
  const [nextInterviewData, setNextInterviewData] = useState({
    date: '',
    time: '',
    duration: '60',
    location: 'online',
    meeting_link: ''
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const companyScope = useCompanyScope();
  const companyId = companyScope.data.companyId;

  // Exemplos de perguntas por etapa (somente frontend)
  const getQuestionExample = (q: { question: string; category?: string }) => {
    switch (interview?.interview_type) {
      case 'triagem':
        return "Exemplo: 'Conte brevemente sobre sua experiência mais recente e por que se candidatou a esta vaga.'";
      case 'tecnica':
        return "Exemplo: 'Explique como você resolveria [problema X] passo a passo e quais trade-offs consideraria.'";
      case 'comportamental':
        return "Exemplo: 'Fale sobre uma situação em que você lidou com um conflito na equipe. O que você fez e qual foi o resultado?'";
      case 'final':
        return "Exemplo: 'Quais são suas expectativas para os próximos 6–12 meses e quando poderia iniciar?'";
      default:
        return "Exemplo: 'Aproxime a pergunta do contexto da vaga, pedindo detalhes práticos e resultados.'";
    }
  };

  // Mutation to reject candidate
  const rejectMutation = useMutation({
    mutationFn: async () => {
      await supabase
        .from('mod_rh_entrevistas')
        .update({
          status: 'realizada',
          score: 0,
          approved: false
        })
        .eq('id', interview!.id);
    },
    onSuccess: () => {
      toast({
        title: "Candidato reprovado",
        description: "O processo seletivo foi encerrado.",
        variant: "destructive"
      });
      queryClient.invalidateQueries({ queryKey: ['interviews'] });
      queryClient.invalidateQueries({ queryKey: ['candidates-pipeline'] });
      onClose();
    },
    onError: (error) => {
      toast({
        title: "Erro ao reprovar candidato",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Get next interview type
  const getNextInterviewType = (currentType: string): string | null => {
    const stageOrder = ['triagem', 'tecnica', 'comportamental', 'final'];
    const currentIndex = stageOrder.indexOf(currentType);
    return currentIndex >= 0 && currentIndex < stageOrder.length - 1 
      ? stageOrder[currentIndex + 1] 
      : null;
  };

  // ✅ CORRIGIDO: core_profiles é global, não filtrar por company
  const { data: interviewers = [] } = useQuery({
    queryKey: ['interviewers-eval'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vw_core_profiles')
        .select('user_id, first_name, last_name, email, role')
        .in('role', ['gerente_rh', 'gerente_geral', 'admin_grupo', 'superadmin']);

      if (error) throw error;
      
      return data?.map(p => ({
        user_id: p.user_id,
        name: `${p.first_name} ${p.last_name}`.trim() || p.email,
        email: p.email
      })) || [];
    }
  });

  // Mutation to approve and schedule next stage
  const approveAndScheduleMutation = useMutation({
    mutationFn: async () => {
      const totalScore = Object.values(answers).reduce((sum, answer) => sum + (answer.score ?? 0), 0);
      const maxScore = questions.reduce((sum, q) => sum + (q.weight * 10), 0);
      const finalScore = maxScore > 0 ? Math.round((totalScore / maxScore) * 10) : 7;
      
      // Update current interview
      await supabase
        .from('mod_rh_entrevistas')
        .update({
          status: 'realizada',
          score: Math.max(finalScore, 7),
          approved: true
        })
        .eq('id', interview!.id);

      // Schedule next interview if applicable
      const nextType = getNextInterviewType(interview!.interview_type);
      if (nextType && nextInterviewData.date && nextInterviewData.time) {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('Usuário não autenticado');

        if (!companyId) throw new Error('Company ID não encontrado');

        const scheduledDate = new Date(`${nextInterviewData.date}T${nextInterviewData.time}`);

        const { error: insertError } = await supabase
          .from('mod_rh_entrevistas')
          .insert({
            candidate_id: interview!.candidate_id,
            interviewer_id: user.id,
            interview_type: nextType,
            scheduled_date: scheduledDate.toISOString(),
            duration_minutes: parseInt(nextInterviewData.duration),
            location: nextInterviewData.location,
            meeting_link: nextInterviewData.meeting_link || null,
            status: 'agendada',
            company_id: companyId
          });

        if (insertError) throw insertError;
      }
    },
    onSuccess: () => {
      const nextType = getNextInterviewType(interview!.interview_type);
      
      toast({
        title: "Candidato aprovado!",
        description: nextType 
          ? `Próxima etapa (${nextType}) agendada com sucesso.`
          : "Processo seletivo concluído com sucesso!",
      });
      queryClient.invalidateQueries({ queryKey: ['interviews'] });
      queryClient.invalidateQueries({ queryKey: ['candidates-pipeline'] });
      setShowScheduleNext(false);
      onClose();
    },
    onError: (error) => {
      toast({
        title: "Erro ao aprovar candidato",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Mutation to approve candidate (without scheduling next)
  const approveMutation = useMutation({
    mutationFn: async () => {
      const totalScore = Object.values(answers).reduce((sum, answer) => sum + (answer.score ?? 0), 0);
      const maxScore = questions.reduce((sum, q) => sum + (q.weight * 10), 0);
      const finalScore = maxScore > 0 ? Math.round((totalScore / maxScore) * 10) : 7;
      
      await supabase
        .from('mod_rh_entrevistas')
        .update({
          status: 'realizada',
          score: Math.max(finalScore, 7),
          approved: true
        })
        .eq('id', interview!.id);
    },
    onSuccess: () => {
      toast({
        title: "Candidato aprovado!",
        description: "Entrevista finalizada com sucesso.",
      });
      queryClient.invalidateQueries({ queryKey: ['interviews'] });
      queryClient.invalidateQueries({ queryKey: ['candidates-pipeline'] });
      onClose();
    },
    onError: (error) => {
      toast({
        title: "Erro ao aprovar candidato",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Fetch interview questions
  const { data: questions = [], isLoading: questionsLoading } = useQuery({
    queryKey: ['interview-questions', interview?.interview_type],
    queryFn: async () => {
      if (!interview) return [];
      
      console.log('[InterviewEvaluation] 🔍 Buscando perguntas para tipo:', interview.interview_type);
      
      const { data, error } = await supabase
        .from('interview_questions')
        .select('*')
        .eq('interview_type', interview.interview_type)
        .eq('is_active', true)
        .order('weight', { ascending: false });

      if (error) {
        console.error('[InterviewEvaluation] ❌ Erro ao buscar perguntas:', error);
        throw error;
      }
      
      console.log('[InterviewEvaluation] ✅ Perguntas encontradas:', data?.length || 0);
      return data;
    },
    enabled: !!interview && open
  });

  // Fetch existing answers
  const { data: existingAnswers = [], isLoading: answersLoading } = useQuery({
    queryKey: ['interview-answers', interview?.id],
    queryFn: async () => {
      if (!interview) return [];
      
      console.log('[InterviewEvaluation] 🔍 Buscando respostas existentes para interview:', interview.id);
      
      const { data, error } = await supabase
        .from('interview_answers')
        .select('*')
        .eq('interview_id', interview.id);

      if (error) {
        console.error('[InterviewEvaluation] ❌ Erro ao buscar respostas:', error);
        throw error;
      }
      
      console.log('[InterviewEvaluation] ✅ Respostas encontradas:', data?.length || 0);
      return data;
    },
    enabled: !!interview && open
  });

  // Save answers mutation
  const saveAnswersMutation = useMutation({
    mutationFn: async () => {
      // Delete existing answers
      await supabase
        .from('interview_answers')
        .delete()
        .eq('interview_id', interview.id);

      // Insert new answers
      const answersToInsert = Object.values(answers).map(answer => ({
        interview_id: interview.id,
        question_id: answer.question_id,
        answer: answer.answer,
        score: answer.score,
        interviewer_notes: answer.interviewer_notes
      }));

      if (answersToInsert.length > 0) {
        const { error } = await supabase
          .from('interview_answers')
          .insert(answersToInsert);

        if (error) throw error;
      }

      // Update interview status
      await supabase
        .from('mod_rh_entrevistas')
        .update({ status: 'realizada' })
        .eq('id', interview.id);
    },
    onSuccess: () => {
      toast({
        title: "Entrevista finalizada",
        description: "As respostas foram salvas com sucesso."
      });
      queryClient.invalidateQueries({ queryKey: ['interviews'] });
      queryClient.invalidateQueries({ queryKey: ['candidates-pipeline'] });
      onClose();
    },
    onError: (error) => {
      toast({
        title: "Erro ao salvar respostas",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Check if interview has been evaluated
  const isInterviewEvaluated = existingAnswers.length > 0 && existingAnswers.some(a => a.score !== null);

  // Initialize answers from existing data
  useEffect(() => {
    if (existingAnswers.length > 0) {
      const answersMap: Record<string, InterviewAnswer> = {};
      existingAnswers.forEach(answer => {
        answersMap[answer.question_id] = {
          question_id: answer.question_id,
          answer: answer.answer,
          score: answer.score,
          interviewer_notes: answer.interviewer_notes
        };
      });
      setAnswers(answersMap);
      // If interview has scores, show summary view
      if (isInterviewEvaluated) {
        setShowSummary(true);
      }
    } else if (questions.length > 0) {
      const initialAnswers: Record<string, InterviewAnswer> = {};
      questions.forEach(question => {
        initialAnswers[question.id] = {
          question_id: question.id
        };
      });
      setAnswers(initialAnswers);
      // Reset to evaluation mode for new interviews
      setShowSummary(false);
      setCurrentQuestionIndex(0);
    }
  }, [existingAnswers, questions, isInterviewEvaluated]);

  const currentQuestion = questions[currentQuestionIndex];
  const currentAnswer = currentQuestion ? answers[currentQuestion.id] : undefined;
  const progress = questions.length > 0 ? ((currentQuestionIndex + 1) / questions.length) * 100 : 0;

  const updateAnswer = (field: keyof InterviewAnswer, value: unknown) => {
    if (!currentQuestion) return;
    
    setAnswers(prev => ({
      ...prev,
      [currentQuestion.id]: {
        ...prev[currentQuestion.id],
        question_id: currentQuestion.id,
        [field]: value
      }
    }));
  };

  const nextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else {
      setShowSummary(true);
    }
  };

  const previousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const calculateTotalScore = () => {
    const totalScore = Object.values(answers).reduce((sum, answer) => sum + (answer.score ?? 0), 0);
    const maxScore = questions.reduce((sum, q) => sum + (q.weight * 10), 0);
    return maxScore > 0 ? Math.round((totalScore / maxScore) * 10) : 0;
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        {!interview ? (
          <div className="flex items-center justify-center py-12">
            <div className="flex flex-col items-center gap-4">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
              <p className="text-sm text-muted-foreground">Carregando dados da entrevista...</p>
            </div>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>
                Avaliação de Entrevista - {interview.candidate?.name || 'Candidato não encontrado'}
              </DialogTitle>
              <div className="text-sm text-muted-foreground">
                Vaga: {interview.candidate?.position_applied || '-'} | 
                Tipo: {interview.interview_type} |
                Classificação: {interview.candidate?.classification || '-'}
              </div>
            </DialogHeader>

            <div className="space-y-6">
          {questionsLoading || answersLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="flex flex-col items-center gap-4">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                <p className="text-sm text-muted-foreground">Carregando perguntas e respostas...</p>
              </div>
            </div>
          ) : questions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <XCircle className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Nenhuma pergunta encontrada</h3>
              <p className="text-sm text-muted-foreground">
                Não há perguntas cadastradas para o tipo de entrevista "{interview.interview_type}".
              </p>
            </div>
          ) : showSummary ? (
            // Summary view
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Resumo da Avaliação</h3>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsEditMode(!isEditMode)}
                  >
                    <Edit className="w-4 h-4 mr-2" />
                    {isEditMode ? "Visualizar" : "Editar Respostas"}
                  </Button>
                  <Badge variant={calculateTotalScore() >= 7 ? "default" : "destructive"}>
                    Nota Final: {calculateTotalScore()}/10
                  </Badge>
                </div>
              </div>

              <div className="grid gap-4">
                {questions.map((question, index) => {
                  const answer = answers[question.id];
                  return (
                    <Card key={question.id}>
                      <CardHeader>
                        <div className="flex justify-between items-start">
                          <CardTitle className="text-sm font-medium">
                            {index + 1}. {question.question}
                          </CardTitle>
                          <Badge variant="outline">
                            {answer?.score || 0}/{question.weight * 10}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <p className="text-xs text-muted-foreground italic">
                          Exemplo de como perguntar: {getQuestionExample(question)}
                        </p>
                        <div>
                          <Label className="text-xs">Resposta do Candidato:</Label>
                          {isEditMode ? (
                            <Textarea
                              value={answer?.answer || ''}
                              onChange={(e) => {
                                setAnswers(prev => ({
                                  ...prev,
                                  [question.id]: {
                                    ...prev[question.id],
                                    question_id: question.id,
                                    answer: e.target.value
                                  }
                                }));
                              }}
                              className="mt-1"
                              rows={2}
                            />
                          ) : (
                            <p className="text-sm mt-1">{answer?.answer || 'Não respondida'}</p>
                          )}
                        </div>
                        
                        {isEditMode && (
                          <div>
                            <Label className="text-xs">Pontuação (1-10):</Label>
                            <RadioGroup
                              value={answer?.score?.toString() || ''}
                              onValueChange={(value) => {
                                setAnswers(prev => ({
                                  ...prev,
                                  [question.id]: {
                                    ...prev[question.id],
                                    question_id: question.id,
                                    score: parseInt(value)
                                  }
                                }));
                              }}
                              className="flex flex-wrap gap-2 mt-1"
                            >
                              {Array.from({ length: 10 }, (_, i) => (
                                <div key={i + 1} className="flex items-center space-x-1">
                                  <RadioGroupItem value={(i + 1).toString()} id={`${question.id}-score-${i + 1}`} />
                                  <Label htmlFor={`${question.id}-score-${i + 1}`} className="text-xs">{i + 1}</Label>
                                </div>
                              ))}
                            </RadioGroup>
                          </div>
                        )}
                        
                        <div>
                          <Label className="text-xs">Observações do Entrevistador:</Label>
                          {isEditMode ? (
                            <Textarea
                              value={answer?.interviewer_notes || ''}
                              onChange={(e) => {
                                setAnswers(prev => ({
                                  ...prev,
                                  [question.id]: {
                                    ...prev[question.id],
                                    question_id: question.id,
                                    interviewer_notes: e.target.value
                                  }
                                }));
                              }}
                              className="mt-1"
                              rows={2}
                            />
                          ) : (
                            <p className="text-sm mt-1">{answer?.interviewer_notes || 'Sem observações'}</p>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>

              {showScheduleNext ? (
                // Schedule next interview form
                <div className="space-y-4 border-t pt-4">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-primary" />
                    <h4 className="font-semibold">Agendar Próxima Etapa: {getNextInterviewType(interview.interview_type)}</h4>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Data</Label>
                      <Input
                        type="date"
                        value={nextInterviewData.date}
                        onChange={(e) => setNextInterviewData(prev => ({ ...prev, date: e.target.value }))}
                        required
                      />
                    </div>
                    <div>
                      <Label>Horário</Label>
                      <Input
                        type="time"
                        value={nextInterviewData.time}
                        onChange={(e) => setNextInterviewData(prev => ({ ...prev, time: e.target.value }))}
                        required
                      />
                    </div>
                    <div>
                      <Label>Duração (minutos)</Label>
                      <Input
                        type="number"
                        value={nextInterviewData.duration}
                        onChange={(e) => setNextInterviewData(prev => ({ ...prev, duration: e.target.value }))}
                        min="30"
                        step="15"
                      />
                    </div>
                    <div>
                      <Label>Local</Label>
                      <Select
                        value={nextInterviewData.location}
                        onValueChange={(value) => setNextInterviewData(prev => ({ ...prev, location: value }))}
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
                  </div>

                  {nextInterviewData.location === 'online' && (
                    <div>
                      <Label>Link da Reunião</Label>
                      <Input
                        type="url"
                        placeholder="https://meet.google.com/..."
                        value={nextInterviewData.meeting_link}
                        onChange={(e) => setNextInterviewData(prev => ({ ...prev, meeting_link: e.target.value }))}
                      />
                    </div>
                  )}

                  <div className="flex justify-between pt-4">
                    <Button
                      variant="outline"
                      onClick={() => setShowScheduleNext(false)}
                    >
                      Cancelar
                    </Button>
                    <Button
                      onClick={() => approveAndScheduleMutation.mutate()}
                      disabled={approveAndScheduleMutation.isPending || !nextInterviewData.date || !nextInterviewData.time}
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      {approveAndScheduleMutation.isPending ? "Aprovando..." : "Aprovar e Agendar"}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex justify-between">
                  <Button
                    variant="destructive"
                    onClick={() => rejectMutation.mutate()}
                    disabled={rejectMutation.isPending}
                  >
                    <XCircle className="w-4 h-4 mr-2" />
                    {rejectMutation.isPending ? "Reprovando..." : "Reprovar"}
                  </Button>
                  
                  <div className="flex gap-2">
                    {getNextInterviewType(interview.interview_type) && (
                      <Button
                        variant="outline"
                        className="border-primary text-primary hover:bg-primary/10"
                        onClick={() => setShowScheduleNext(true)}
                      >
                        <Calendar className="w-4 h-4 mr-2" />
                        Aprovar e Agendar Próxima Etapa
                      </Button>
                    )}
                    
                    <Button
                      variant="outline"
                      className="border-blue-500 text-blue-600 hover:bg-blue-50"
                      onClick={() => approveMutation.mutate()}
                      disabled={approveMutation.isPending}
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      {approveMutation.isPending ? "Aprovando..." : "Aprovar"}
                    </Button>
                    
                    <Button onClick={() => saveAnswersMutation.mutate()} disabled={saveAnswersMutation.isPending}>
                      <Save className="w-4 h-4 mr-2" />
                      {saveAnswersMutation.isPending ? "Salvando..." : "Finalizar sem Decisão"}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            // Question view
            <>
              {/* Progress */}
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Pergunta {currentQuestionIndex + 1} de {questions.length}</span>
                  <span>{Math.round(progress)}% concluído</span>
                </div>
                <Progress value={progress} />
              </div>

              {/* Current Question */}
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-medium">
                    {currentQuestion?.question}
                  </h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Peso: {currentQuestion?.weight} pontos
                  </p>
                  <p className="text-xs text-muted-foreground italic mt-1">
                    Exemplo de como perguntar: {currentQuestion ? getQuestionExample(currentQuestion) : ''}
                  </p>
                </div>

                {/* Candidate Answer */}
                <div className="space-y-2">
                  <Label>Resposta do Candidato</Label>
                  <Textarea
                    value={currentAnswer?.answer || ''}
                    onChange={(e) => updateAnswer('answer', e.target.value)}
                    placeholder="Digite a resposta do candidato..."
                    rows={4}
                  />
                </div>

                {/* Score */}
                <div className="space-y-3">
                  <Label>Pontuação (1-10)</Label>
                  <RadioGroup
                    value={currentAnswer?.score?.toString() || ''}
                    onValueChange={(value) => updateAnswer('score', parseInt(value))}
                    className="flex flex-wrap gap-4"
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="" id="score-none" />
                      <Label htmlFor="score-none">Não avaliada</Label>
                    </div>
                    {Array.from({ length: 10 }, (_, i) => (
                      <div key={i + 1} className="flex items-center space-x-2">
                        <RadioGroupItem value={(i + 1).toString()} id={`score-${i + 1}`} />
                        <Label htmlFor={`score-${i + 1}`}>{i + 1}</Label>
                      </div>
                    ))}
                  </RadioGroup>
                  <p className="text-xs text-muted-foreground">
                    Nota mínima para aprovação: 7 pontos
                  </p>
                </div>

                {/* Interviewer Notes */}
                <div className="space-y-2">
                  <Label>Observações do Entrevistador</Label>
                  <Textarea
                    value={currentAnswer?.interviewer_notes || ''}
                    onChange={(e) => updateAnswer('interviewer_notes', e.target.value)}
                    placeholder="Observações sobre a resposta, comportamento, etc..."
                    rows={3}
                  />
                </div>
              </div>

              {/* Navigation */}
              <div className="flex justify-between">
                <Button
                  variant="outline"
                  onClick={previousQuestion}
                  disabled={currentQuestionIndex === 0}
                >
                  <ChevronLeft className="w-4 h-4 mr-2" />
                  Anterior
                </Button>

                <Button onClick={nextQuestion}>
                  {currentQuestionIndex === questions.length - 1 ? 'Finalizar' : 'Próxima'}
                  <ChevronRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </>
          )}
        </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};