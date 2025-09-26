import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { ChevronLeft, ChevronRight, Play, Save, Star, User, FileText, XCircle, CheckCircle } from "lucide-react";

type Interview = {
  id: string;
  interview_type: string;
  scheduled_date: string;
  candidate_id: string;
  status: string;
  candidate: {
    id: string;
    name: string;
    position_applied: string;
    classification: string;
    resume_file_url?: string;
  };
};

type Question = {
  id: string;
  category: string;
  question: string;
  weight: number;
};

type Answer = {
  question_id: string;
  answer: string;
  interviewer_notes: string;
  score: number | null;
};

interface InterviewEvaluationProps {
  interview: Interview | null;
  isOpen: boolean;
  onClose: () => void;
}

export const InterviewEvaluation = ({ interview, isOpen, onClose }: InterviewEvaluationProps) => {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [isCompleted, setIsCompleted] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch questions for the interview type
  const { data: questions = [] } = useQuery({
    queryKey: ['interview-questions', interview?.interview_type],
    queryFn: async () => {
      if (!interview) return [];
      const { data, error } = await supabase
        .from('interview_questions')
        .select('*')
        .eq('interview_type', interview.interview_type)
        .eq('is_active', true)
        .order('weight', { ascending: false });

      if (error) throw error;

      // Filtrar perguntas apenas do tipo de entrevista atual
      return (data || []).sort((a: any, b: any) => {
        return (b.weight ?? 0) - (a.weight ?? 0);
      });
    },
    enabled: !!interview
  });

  // Check if interview already has answers
  const { data: existingAnswers } = useQuery({
    queryKey: ['interview-answers', interview?.id],
    queryFn: async () => {
      if (!interview) return [];
      
      const { data, error } = await supabase
        .from('interview_answers')
        .select('*')
        .eq('interview_id', interview.id);

      if (error) throw error;
      return data;
    },
    enabled: !!interview
  });

  // Load existing answers into state
  useEffect(() => {
    if (existingAnswers && existingAnswers.length > 0) {
      const answersMap: Record<string, Answer> = {};
      existingAnswers.forEach(answer => {
        answersMap[answer.question_id] = {
          question_id: answer.question_id,
          answer: answer.answer || '',
          interviewer_notes: answer.interviewer_notes || '',
          score: typeof answer.score === 'number' ? answer.score : null
        };
      });
      setAnswers(answersMap);
      setIsCompleted(existingAnswers.length === questions.length);
    }
  }, [existingAnswers, questions.length]);

  // Save answers mutation
  const saveAnswersMutation = useMutation({
    mutationFn: async () => {
      if (!interview) throw new Error('No interview selected');

      const answersToSave = Object.values(answers).map(answer => {
        const normalizedScore =
          typeof answer.score === 'number' && answer.score >= 1 && answer.score <= 10
            ? answer.score
            : null;
        return {
          interview_id: interview.id,
          question_id: answer.question_id,
          answer: answer.answer,
          interviewer_notes: answer.interviewer_notes,
          score: normalizedScore,
        };
      });

      // Delete existing answers first
      await supabase
        .from('interview_answers')
        .delete()
        .eq('interview_id', interview.id);

      // Insert new answers
      const { error: answersError } = await supabase
        .from('interview_answers')
        .insert(answersToSave);

      if (answersError) throw answersError;

      const totalScore = Object.values(answers).reduce((sum, answer) => sum + (answer.score ?? 0), 0);
      const maxScore = questions.reduce((sum, q) => sum + (q.weight * 10), 0);
      const finalScore = maxScore > 0 ? Math.round((totalScore / maxScore) * 10) : 0;

      const { error: interviewError } = await supabase
        .from('interviews')
        .update({
          status: 'realizada',
          score: finalScore,
          approved: finalScore >= 7
        })
        .eq('id', interview.id);

      if (interviewError) throw interviewError;

      // Auto-schedule next interview if approved and not final stage
      if (finalScore >= 7 && interview.interview_type !== 'final') {
        const nextStages = {
          'triagem': 'tecnica',
          'tecnica': 'comportamental', 
          'comportamental': 'final'
        };

        const nextStage = nextStages[interview.interview_type as keyof typeof nextStages];
        
        if (nextStage) {
          // Check if next stage is already scheduled
          const { data: existingInterview } = await supabase
            .from('interviews')
            .select('id')
            .eq('candidate_id', interview.candidate_id)
            .eq('interview_type', nextStage)
            .single();

          if (!existingInterview) {
            // Auto-schedule next interview for tomorrow
            const nextDate = new Date();
            nextDate.setDate(nextDate.getDate() + 1);
            nextDate.setHours(14, 0, 0, 0); // 2 PM default

            const { data: { user } } = await supabase.auth.getUser();
            const { data: profile } = await supabase
              .from('profiles')
              .select('company_id, user_id')
              .eq('user_id', user?.id)
              .single();

            if (profile) {
              await supabase
                .from('interviews')
                .insert({
                  candidate_id: interview.candidate_id,
                  company_id: profile.company_id,
                  interview_type: nextStage,
                  interviewer_id: profile.user_id,
                  scheduled_date: nextDate.toISOString(),
                  location: 'online',
                  duration_minutes: 60,
                  status: 'agendada'
                });
            }
          }
        }
      }
    },
    onSuccess: () => {
      const totalScore = Object.values(answers).reduce((sum, answer) => sum + (answer.score ?? 0), 0);
      const maxScore = questions.reduce((sum, q) => sum + (q.weight * 10), 0);
      const finalScore = maxScore > 0 ? Math.round((totalScore / maxScore) * 10) : 0;
      
      const isApproved = finalScore >= 7;
      const isNextStageScheduled = interview?.interview_type !== 'final' && isApproved;
      
      toast({
        title: "Entrevista finalizada",
        description: isNextStageScheduled 
          ? "Candidato aprovado! Próxima etapa foi agendada automaticamente."
          : isApproved 
            ? "Candidato aprovado!"
            : "Entrevista concluída. Candidato não atingiu a pontuação mínima.",
      });
      queryClient.invalidateQueries({ queryKey: ['interviews'] });
      queryClient.invalidateQueries({ queryKey: ['candidates-pipeline'] });
      onClose();
    },
    onError: (error) => {
      toast({
        title: "Erro ao salvar entrevista",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const currentQuestion = questions[currentQuestionIndex];
  const currentAnswer = currentQuestion ? answers[currentQuestion.id] : null;
  const progress = questions.length > 0 ? ((currentQuestionIndex + 1) / questions.length) * 100 : 0;

  const updateAnswer = (field: keyof Answer, value: string | number) => {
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
      setIsCompleted(true);
    }
  };

  const previousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
    setIsCompleted(false);
  };

  const getInterviewTypeBadge = (type: string) => {
    const variants = {
      triagem: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      tecnica: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200", 
      comportamental: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      final: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200"
    };

    const labels = {
      triagem: "1ª Etapa - Triagem",
      tecnica: "2ª Etapa - Técnica",
      comportamental: "3ª Etapa - Comportamental", 
      final: "4ª Etapa - Final"
    };

    const descriptions = {
      triagem: "Sondagem inicial do candidato",
      tecnica: "Avaliação de conhecimentos técnicos",
      comportamental: "Análise de perfil comportamental",
      final: "Entrevista final e decisão"
    };

    return (
      <div className="flex flex-col">
        <Badge className={variants[type as keyof typeof variants] || variants.triagem}>
          {labels[type as keyof typeof labels] || type}
        </Badge>
        <span className="text-xs text-muted-foreground mt-1">
          {descriptions[type as keyof typeof descriptions]}
        </span>
      </div>
    );
  };

  if (!interview) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Play className="w-5 h-5" />
            Entrevista - {interview.candidate.name}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Interview Info */}
          <div className="flex justify-between items-start">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <User className="w-4 h-4" />
                <span className="font-medium">{interview.candidate.name}</span>
                {getInterviewTypeBadge(interview.interview_type)}
              </div>
              <p className="text-sm text-muted-foreground">
                {interview.candidate.position_applied} • Classe {interview.candidate.classification}
              </p>
            </div>
            {interview.candidate.resume_file_url && (
              <Button variant="outline" size="sm" asChild>
                <a href={interview.candidate.resume_file_url} target="_blank" rel="noopener noreferrer">
                  <FileText className="w-4 h-4 mr-2" />
                  Ver Currículo
                </a>
              </Button>
            )}
          </div>

          <Separator />

          {questions.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Nenhuma pergunta cadastrada para este tipo de entrevista.</p>
            </div>
          ) : isCompleted ? (
            // Summary view
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Resumo da Entrevista</h3>
              
              <div className="space-y-4">
                {questions.map((question, index) => {
                  const answer = answers[question.id];
                  return (
                      <div key={question.id} className="border rounded-lg p-4 space-y-3">
                        <div className="flex justify-between items-start mb-2">
                          <h4 className="font-medium">
                            {index + 1}. {question.question}
                          </h4>
                          <div className="flex items-center gap-1">
                            <Star className="w-4 h-4 text-yellow-500" />
                            <span>{answer?.score || 0}/10</span>
                          </div>
                        </div>
                        
                        <div className="space-y-2">
                          <Label className="text-sm text-muted-foreground">Resposta:</Label>
                          <Textarea
                            value={answer?.answer || ''}
                            onChange={(e) => updateAnswer('answer', e.target.value)}
                            placeholder="Digite a resposta do candidato..."
                            rows={3}
                            className="text-sm"
                          />
                        </div>
                        
                        {answer?.interviewer_notes && (
                          <div className="space-y-2">
                            <Label className="text-sm text-muted-foreground">Observações:</Label>
                            <Textarea
                              value={answer.interviewer_notes}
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
                              placeholder="Observações do entrevistador..."
                              rows={2}
                              className="text-sm"
                            />
                          </div>
                        )}
                      </div>
                  );
                })}
              </div>

              <div className="flex justify-between">
                <Button
                  variant="destructive"
                  onClick={() => {
                    // Reprovar candidato e encerrar processo
                    const mutation = useMutation({
                      mutationFn: async () => {
                        await supabase
                          .from('interviews')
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
                      }
                    });
                    mutation.mutate();
                  }}
                >
                  <XCircle className="w-4 h-4 mr-2" />
                  Reprovar e Encerrar
                </Button>
                
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="border-blue-500 text-blue-600 hover:bg-blue-50"
                    onClick={() => {
                      // Aprovar esta etapa
                      const totalScore = Object.values(answers).reduce((sum, answer) => sum + (answer.score ?? 0), 0);
                      const maxScore = questions.reduce((sum, q) => sum + (q.weight * 10), 0);
                      const finalScore = maxScore > 0 ? Math.round((totalScore / maxScore) * 10) : 7;
                      
                      const mutation = useMutation({
                        mutationFn: async () => {
                          await supabase
                            .from('interviews')
                            .update({
                              status: 'realizada',
                              score: Math.max(finalScore, 7), // Garantir aprovação
                              approved: true
                            })
                            .eq('id', interview!.id);
                        },
                        onSuccess: () => {
                          const isNextStageScheduled = interview?.interview_type !== 'final';
                          
                          toast({
                            title: "Candidato aprovado!",
                            description: isNextStageScheduled 
                              ? "Próxima etapa será agendada automaticamente."
                              : "Processo seletivo concluído com sucesso!",
                          });
                          queryClient.invalidateQueries({ queryKey: ['interviews'] });
                          queryClient.invalidateQueries({ queryKey: ['candidates-pipeline'] });
                          onClose();
                        }
                      });
                      mutation.mutate();
                    }}
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Aprovar {interview.interview_type === 'triagem' ? '1ª Etapa' : 
                            interview.interview_type === 'tecnica' ? '2ª Etapa' :
                            interview.interview_type === 'comportamental' ? '3ª Etapa' : '4ª Etapa'}
                  </Button>
                  
                  <Button onClick={() => saveAnswersMutation.mutate()} disabled={saveAnswersMutation.isPending}>
                    <Save className="w-4 h-4 mr-2" />
                    {saveAnswersMutation.isPending ? "Salvando..." : "Finalizar Entrevista"}
                  </Button>
                </div>
              </div>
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
      </DialogContent>
    </Dialog>
  );
};