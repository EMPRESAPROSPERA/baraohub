import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Separator } from "@/core/ui/library/separator";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/core/ui/hooks/useToast";
import { Calendar, FileText, Mail, MapPin, Phone, Star, User } from "lucide-react";
import { ResumeUpload } from "./ResumeUpload";
type Candidate = {
  id: string;
  name: string;
  email: string;
  phone: string;
  position_applied: string;
  experience_years: number;
  classification: string;
  classification_score: number;
  status: string;
  created_at: string;
  skills: unknown;
  education_level?: string;
  linkedin_profile?: string;
  resume_url?: string;
  resume_file_url?: string;
  source?: string;
};
interface CandidateDetailsProps {
  candidate: Candidate | null;
  isOpen: boolean;
  onClose: () => void;
}
export const CandidateDetails = ({
  candidate,
  isOpen,
  onClose
}: CandidateDetailsProps) => {
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState({
    status: "",
    notes: "",
    classification: "",
    score: ""
  });
  const {
    toast
  } = useToast();
  const queryClient = useQueryClient();
  const updateCandidateMutation = useMutation({
    mutationFn: async (data: unknown) => {
      const {
        error
      } = await supabase.from('candidates').update({
        status: data.status,
        classification: data.classification,
        classification_score: parseInt(data.score)
      }).eq('id', candidate?.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Avalia��o salva",
        description: "A avalia��o do candidato foi atualizada com sucesso."
      });
      setIsEvaluating(false);
      queryClient.invalidateQueries({
        queryKey: ['candidates']
      });
      onClose();
    },
    onError: error => {
      toast({
        title: "Erro ao salvar avalia��o",
        description: error.message,
        variant: "destructive"
      });
    }
  });
  const handleEvaluate = () => {
    if (!evaluation.status || !evaluation.classification || !evaluation.score) {
      toast({
        title: "Campos obrigat�rios",
        description: "Por favor, preencha todos os campos da avalia��o.",
        variant: "destructive"
      });
      return;
    }
    updateCandidateMutation.mutate(evaluation);
  };
  const getClassificationBadge = (classification: string, score: number) => {
    const variants = {
      A: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      B: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      C: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
      D: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
    };
    return <Badge className={variants[classification as keyof typeof variants] || variants.C}>
        {classification} ({score})
      </Badge>;
  };
  const getStatusBadge = (status: string) => {
    const variants = {
      novo: "bg-muted/50 dark:bg-muted/30 text-foreground dark:text-foreground dark:bg-gray-800 dark:text-gray-200",
      em_processo: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      contratado: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      rejeitado: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
    };
    const labels = {
      novo: "Novo",
      em_processo: "Em Processo",
      contratado: "Contratado",
      rejeitado: "Rejeitado"
    };
    return <Badge className={variants[status as keyof typeof variants] || variants.novo}>
        {labels[status as keyof typeof labels] || status}
      </Badge>;
  };
  if (!candidate) return null;
  return <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="w-5 h-5" />
            Detalhes do Candidato - {candidate.name}
          </DialogTitle>
          <DialogDescription>
            Informa��es completas do candidato e op��es de avalia��o
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Informa��es B�sicas */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <Label className="text-sm font-medium text-muted-foreground">Nome Completo</Label>
                <p className="text-lg font-semibold">{candidate.name}</p>
              </div>
              
              <div>
                <Label className="text-sm font-medium text-muted-foreground">Vaga Aplicada</Label>
                <p>{candidate.position_applied}</p>
              </div>

              <div>
                <Label className="text-sm font-medium text-muted-foreground">Experi�ncia</Label>
                <p>{candidate.experience_years} anos</p>
              </div>

              {candidate.education_level && <div>
                  <Label className="text-sm font-medium text-muted-foreground">Escolaridade</Label>
                  <p>{candidate.education_level}</p>
                </div>}
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-muted-foreground" />
                <span>{candidate.email}</span>
              </div>

              {candidate.phone && <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-muted-foreground" />
                  <span>{candidate.phone}</span>
                </div>}

              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-muted-foreground" />
                <span>Cadastrado em {new Date(candidate.created_at).toLocaleDateString()}</span>
              </div>

              {candidate.source && <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-muted-foreground" />
                  <span>Fonte: {candidate.source}</span>
                </div>}
            </div>
          </div>

          {/* Status e Classifica��o Atual */}
          <div className="flex gap-4">
            <div>
              <Label className="text-sm font-medium text-muted-foreground">Status Atual</Label>
              <div className="mt-1">
                {getStatusBadge(candidate.status)}
              </div>
            </div>
            
            <div>
              <Label className="text-sm font-medium text-muted-foreground">Classifica��o</Label>
              <div className="mt-1">
                {getClassificationBadge(candidate.classification, candidate.classification_score)}
              </div>
            </div>
          </div>

          {/* Habilidades */}
          {candidate.skills && candidate.skills.length > 0 && <div>
              <Label className="text-sm font-medium text-muted-foreground">Habilidades</Label>
              <div className="flex flex-wrap gap-2 mt-2">
                {candidate.skills.map((skill: string, idx: number) => <Badge key={idx} variant="outline">
                    {skill}
                  </Badge>)}
              </div>
            </div>}

          {/* Links */}
          <div className="flex gap-4">
            {candidate.linkedin_profile && <Button variant="outline" size="sm" asChild>
                <a href={candidate.linkedin_profile} target="_blank" rel="noopener noreferrer">
                  LinkedIn
                </a>
              </Button>}
            
            {candidate.resume_url && <Button variant="outline" size="sm" asChild>
                <a href={candidate.resume_url} target="_blank" rel="noopener noreferrer">
                  <FileText className="w-4 h-4 mr-2" />
                  Curr�culo
                </a>
              </Button>}
          </div>

          {/* Resume Upload */}
          <ResumeUpload
            candidateId={candidate.id}
            currentResumeUrl={candidate.resume_file_url}
            onUploadSuccess={(url) => {
              // Refresh candidate data or update local state
              queryClient.invalidateQueries({ queryKey: ['candidates'] });
            }}
          />

          <Separator />

          {/* Avalia��o */}
          {!isEvaluating ? <div className="flex justify-end">
              <Button onClick={() => setIsEvaluating(true)}>
                <Star className="w-4 h-4 mr-2" />
                Avaliar Candidato
              </Button>
            </div> : <div className="space-y-4">
              <h3 className="text-lg font-semibold">Avaliar Candidato primeira impressao</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Status *</Label>
                  <Select value={evaluation.status} onValueChange={value => setEvaluation({
                ...evaluation,
                status: value
              })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="em_processo">Em Processo</SelectItem>
                      <SelectItem value="contratado">Contratado</SelectItem>
                      <SelectItem value="rejeitado">Rejeitado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Classifica��o *</Label>
                  <Select value={evaluation.classification} onValueChange={value => setEvaluation({
                ...evaluation,
                classification: value
              })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Classifica��o" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="A">Classe A</SelectItem>
                      <SelectItem value="B">Classe B</SelectItem>
                      <SelectItem value="C">Classe C</SelectItem>
                      <SelectItem value="D">Classe D</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Pontua��o (0-100) *</Label>
                  <Select value={evaluation.score} onValueChange={value => setEvaluation({
                ...evaluation,
                score: value
              })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Pontua��o" />
                    </SelectTrigger>
                    <SelectContent>
                      {[...Array(11)].map((_, i) => {
                    const score = i * 10;
                    return <SelectItem key={score} value={score.toString()}>
                            {score}
                          </SelectItem>;
                  })}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Observa��es</Label>
                <Textarea value={evaluation.notes} onChange={e => setEvaluation({
              ...evaluation,
              notes: e.target.value
            })} placeholder="Adicione observa��es sobre a avalia��o..." rows={3} />
              </div>

              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setIsEvaluating(false)}>
                  Cancelar
                </Button>
                <Button onClick={handleEvaluate} disabled={updateCandidateMutation.isPending}>
                  {updateCandidateMutation.isPending ? "Salvando..." : "Salvar Avalia��o"}
                </Button>
              </div>
            </div>}
        </div>
      </DialogContent>
    </Dialog>;
};