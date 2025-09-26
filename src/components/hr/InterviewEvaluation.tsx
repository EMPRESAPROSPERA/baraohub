import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { 
  ChevronLeft, 
  ChevronRight, 
  CheckCircle, 
  XCircle,
  Save,
  FileText,
  Edit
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

  const { toast } = useToast();
  const queryClient = useQueryClient();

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
    },
    onError: (error) => {
      toast({
        title: "Erro ao reprovar candidato",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Mutation to approve candidate
  const approveMutation = useMutation({
    mutationFn: async () => {
      const totalScore = Object.values(answers).reduce((sum, answer) => sum + (answer.score ?? 0), 0);
      const maxScore = questions.reduce((sum, q) => sum + (q.weight * 10), 0);
      const finalScore = maxScore > 0 ? Math.round((totalScore / maxScore) * 10) : 7;
      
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
      return data;
    },
    enabled: !!interview
  });

  // Fetch existing answers
  const { data: existingAnswers = [] } = useQuery({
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
        .from('interviews')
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
    } else if (questions.length > 0) {
      const initialAnswers: Record<string, InterviewAnswer> = {};
      questions.forEach(question => {
        initialAnswers[question.id] = {
          question_id: question.id
        };
      });
      setAnswers(initialAnswers);
    }
  }, [existingAnswers, questions]);

  const currentQuestion = questions[currentQuestionIndex];
  const currentAnswer = currentQuestion ? answers[currentQuestion.id] : undefined;
  const progress = questions.length > 0 ? ((currentQuestionIndex + 1) / questions.length) * 100 : 0;

  const updateAnswer = (field: keyof InterviewAnswer, value: any) => {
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

  if (!interview) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            Avaliação de Entrevista - {interview.candidate.name}
          </DialogTitle>
          <div className="text-sm text-muted-foreground">
            Vaga: {interview.candidate.position_applied} | 
            Tipo: {interview.interview_type} |
            Classificação: {interview.candidate.classification}
          </div>
        </DialogHeader>

        <div className="space-y-6">
          {showSummary ? (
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
                  <Button
                    variant="outline"
                    className="border-blue-500 text-blue-600 hover:bg-blue-50"
                    onClick={() => approveMutation.mutate()}
                    disabled={approveMutation.isPending}
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    {approveMutation.isPending ? "Aprovando..." : 
                      `Aprovar ${interview.interview_type === 'triagem' ? '1ª Etapa' : 
                        interview.interview_type === 'tecnica' ? '2ª Etapa' :
                        interview.interview_type === 'comportamental' ? '3ª Etapa' : '4ª Etapa'}`}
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
      </DialogContent>
    </Dialog>
  );
};