import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/core/ui/library/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";

interface InterviewFormProps {
  onSuccess: () => void;
  onCancel: () => void;
}

export const InterviewForm = ({ onSuccess, onCancel }: InterviewFormProps) => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;
  
  const [formData, setFormData] = useState({
    candidate_id: "",
    interviewer_id: "",
    interview_type: "",
    scheduled_date: "",
    scheduled_time: "",
    duration_minutes: 60,
    location: "online",
    meeting_link: ""
  });

  const { data: candidates = [] } = useQuery({
    queryKey: ['candidates-for-interview', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      
      // ✅ CORRIGIDO: candidates usa company_id
      const { data, error } = await supabase
        .from('mod_rh_candidatos')
        .select('id, name, position_applied, classification')
        .eq('company_id', companyId)
        .in('status', ['novo', 'em_processo'])
        .order('classification_score', { ascending: false });
      
      if (error) throw error;
      return data;
    },
    enabled: !!companyId
  });

  // ✅ CORRIGIDO: core_profiles é global, não filtrar por company
  const { data: interviewers = [] } = useQuery({
    queryKey: ['interviewers-form', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      
      const { data, error } = await supabase
        .from('vw_core_profiles')
        .select('id, first_name, last_name, role, email')
        .in('role', ['admin', 'manager', 'superadmin']);
      
      if (error) throw error;
      
      return data?.map(p => ({
        user_id: p.id,
        name: `${p.first_name || ''} ${p.last_name || ''}`.trim() || p.email,
        role: p.role
      })) || [];
    },
    enabled: !!companyId
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (!companyId) throw new Error('Company ID não encontrado');

      // Validação mínima para evitar UUID vazio e dados incompletos
      if (!formData.candidate_id || !formData.interviewer_id || !formData.interview_type || !formData.scheduled_date || !formData.scheduled_time) {
        toast({
          title: "Campos obrigatórios",
          description: "Selecione candidato, entrevistador, tipo, data e hora.",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      const scheduledDateTime = new Date(`${formData.scheduled_date}T${formData.scheduled_time}`);
      
      // ✅ CORRIGIDO: Usar companyId do hook
      const { error } = await supabase
        .from('mod_rh_entrevistas')
        .insert({
          candidate_id: formData.candidate_id,
          interviewer_id: formData.interviewer_id,
          company_id: companyId,
          interview_type: formData.interview_type,
          scheduled_date: scheduledDateTime.toISOString(),
          duration_minutes: formData.duration_minutes,
          location: formData.location,
          meeting_link: formData.meeting_link || null
        });

      if (error) throw error;

      toast({
        title: "Entrevista agendada",
        description: "A entrevista foi agendada com sucesso.",
      });

      onSuccess();
    } catch (error: unknown) {
      toast({
        title: "Erro ao agendar entrevista",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Agendar Nova Entrevista</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="candidate_id">Candidato</Label>
              <Select value={formData.candidate_id} onValueChange={(value) => setFormData({ ...formData, candidate_id: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o candidato" />
                </SelectTrigger>
                <SelectContent>
                  {candidates.map((candidate) => (
                    <SelectItem key={candidate.id} value={candidate.id}>
                      {candidate.name} - {candidate.position_applied} (Classe {candidate.classification})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="interviewer_id">Entrevistador</Label>
              <Select value={formData.interviewer_id} onValueChange={(value) => setFormData({ ...formData, interviewer_id: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o entrevistador" />
                </SelectTrigger>
                <SelectContent>
                  {interviewers.map((interviewer) => (
                    <SelectItem key={interviewer.user_id} value={interviewer.user_id}>
                      {interviewer.name} ({interviewer.role})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="interview_type">Tipo de Entrevista</Label>
              <Select value={formData.interview_type} onValueChange={(value) => setFormData({ ...formData, interview_type: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="triagem">Triagem Inicial</SelectItem>
                  <SelectItem value="tecnica">Entrevista Técnica</SelectItem>
                  <SelectItem value="comportamental">Entrevista Comportamental</SelectItem>
                  <SelectItem value="final">Entrevista Final</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="location">Modalidade</Label>
              <Select value={formData.location} onValueChange={(value) => setFormData({ ...formData, location: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="online">Online</SelectItem>
                  <SelectItem value="presencial">Presencial</SelectItem>
                  <SelectItem value="hibrido">Híbrido</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label htmlFor="scheduled_date">Data</Label>
              <Input
                id="scheduled_date"
                type="date"
                value={formData.scheduled_date}
                onChange={(e) => setFormData({ ...formData, scheduled_date: e.target.value })}
                required
              />
            </div>
            <div>
              <Label htmlFor="scheduled_time">Horário</Label>
              <Input
                id="scheduled_time"
                type="time"
                value={formData.scheduled_time}
                onChange={(e) => setFormData({ ...formData, scheduled_time: e.target.value })}
                required
              />
            </div>
            <div>
              <Label htmlFor="duration_minutes">Duração (min)</Label>
              <Select 
                value={formData.duration_minutes.toString()} 
                onValueChange={(value) => setFormData({ ...formData, duration_minutes: parseInt(value) })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="30">30 minutos</SelectItem>
                  <SelectItem value="45">45 minutos</SelectItem>
                  <SelectItem value="60">1 hora</SelectItem>
                  <SelectItem value="90">1h 30min</SelectItem>
                  <SelectItem value="120">2 horas</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {formData.location === 'online' && (
            <div>
              <Label htmlFor="meeting_link">Link da Reunião</Label>
              <Input
                id="meeting_link"
                value={formData.meeting_link}
                onChange={(e) => setFormData({ ...formData, meeting_link: e.target.value })}
                placeholder="https://meet.google.com/..."
              />
            </div>
          )}

          <div className="flex gap-2 pt-4">
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Agendando..." : "Agendar Entrevista"}
            </Button>
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancelar
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};