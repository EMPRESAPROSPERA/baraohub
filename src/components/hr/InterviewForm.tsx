import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface InterviewFormProps {
  onSuccess: () => void;
  onCancel: () => void;
}

export const InterviewForm = ({ onSuccess, onCancel }: InterviewFormProps) => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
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

  const { data: profile } = useQuery({
    queryKey: ['current-profile'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('No user found');
      
      const { data, error } = await supabase
        .from('core_profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();
      
      if (error) throw error;
      return data;
    }
  });

  const { data: candidates = [] } = useQuery({
    queryKey: ['candidates-for-interview'],
    queryFn: async () => {
      if (!profile) return [];
      
      const { data, error } = await supabase
        .from('candidates')
        .select('id, name, position_applied, classification')
        .eq('hub_company_id', profile.company_id)
        .in('status', ['novo', 'em_processo'])
        .order('classification_score', { ascending: false });
      
      if (error) throw error;
      return data;
    },
    enabled: !!profile
  });

  const { data: interviewers = [] } = useQuery({
    queryKey: ['interviewers'],
    queryFn: async () => {
      if (!profile) return [];
      
      const { data, error } = await supabase
        .from('core_profiles')
        .select('user_id, name, role')
        .eq('hub_company_id', profile.company_id)
        .neq('role', 'colaborador');
      
      if (error) throw error;
      return data;
    },
    enabled: !!profile
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (!profile) throw new Error('Profile not found');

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
      
      const { error } = await supabase
        .from('interviews')
        .insert({
          candidate_id: formData.candidate_id,
          interviewer_id: formData.interviewer_id,
          company_id: profile.company_id,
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
    } catch (error: any) {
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