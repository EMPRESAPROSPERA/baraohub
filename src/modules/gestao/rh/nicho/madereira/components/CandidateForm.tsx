import { useState } from "react";
import { Button } from "@/core/ui/library/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";

interface CandidateFormProps {
  onSuccess: () => void;
  onCancel: () => void;
}

export const CandidateForm = ({ onSuccess, onCancel }: CandidateFormProps) => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;
  
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    position_applied: "",
    experience_years: 0,
    education_level: "",
    skills: "",
    linkedin_profile: "",
    source: ""
  });

  const { data: userResp } = useQuery({
    queryKey: ['current-user'],
    queryFn: async () => supabase.auth.getUser(),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const user = userResp?.data?.user;
      if (!user) throw new Error('Usuário não autenticado');

      // Buscar o ID do perfil vinculado ao usuário autenticado para satisfazer a FK
      const { data: profile } = await supabase
        .from('vw_core_profiles')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!profile) throw new Error('Perfil de usuário não encontrado');

      const skillsArray = formData.skills.split(',').map(skill => skill.trim()).filter(Boolean);
      
      // ✅ CORRIGIDO: Usar companyId do hook e o ID do perfil correto para created_by
      const { error } = await supabase
        .from('mod_rh_candidatos')
        .insert({
          ...formData,
          skills: skillsArray,
          company_id: companyId,
          created_by: profile.id
        });

      if (error) throw error;

      toast({
        title: "Candidato cadastrado",
        description: "Candidato foi adicionado ao banco de talentos com sucesso.",
      });

      onSuccess();
    } catch (error: unknown) {
      toast({
        title: "Erro ao cadastrar candidato",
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
        <CardTitle>Cadastrar Novo Candidato</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">Nome Completo</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="phone">Telefone</Label>
              <Input
                id="phone"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="position_applied">Vaga Pretendida</Label>
              <Input
                id="position_applied"
                value={formData.position_applied}
                onChange={(e) => setFormData({ ...formData, position_applied: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="experience_years">Anos de Experiência</Label>
              <Input
                id="experience_years"
                type="number"
                min="0"
                value={formData.experience_years}
                onChange={(e) => setFormData({ ...formData, experience_years: parseInt(e.target.value) || 0 })}
              />
            </div>
            <div>
              <Label htmlFor="education_level">Nível de Escolaridade</Label>
              <Select value={formData.education_level} onValueChange={(value) => setFormData({ ...formData, education_level: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o nível" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ensino_fundamental">Ensino Fundamental</SelectItem>
                  <SelectItem value="ensino_medio">Ensino Médio</SelectItem>
                  <SelectItem value="tecnologo">Tecnólogo</SelectItem>
                  <SelectItem value="graduacao">Graduação</SelectItem>
                  <SelectItem value="pos_graduacao">Pós-graduação</SelectItem>
                  <SelectItem value="mestrado">Mestrado</SelectItem>
                  <SelectItem value="doutorado">Doutorado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="skills">Habilidades (separadas por vírgula)</Label>
            <Textarea
              id="skills"
              value={formData.skills}
              onChange={(e) => setFormData({ ...formData, skills: e.target.value })}
              placeholder="Ex: JavaScript, React, Node.js, Gestão de Projetos"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="linkedin_profile">Perfil LinkedIn</Label>
              <Input
                id="linkedin_profile"
                value={formData.linkedin_profile}
                onChange={(e) => setFormData({ ...formData, linkedin_profile: e.target.value })}
                placeholder="https://linkedin.com/in/..."
              />
            </div>
            <div>
              <Label htmlFor="source">Como chegou até nós</Label>
              <Select value={formData.source} onValueChange={(value) => setFormData({ ...formData, source: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a origem" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="site">Site da empresa</SelectItem>
                  <SelectItem value="linkedin">LinkedIn</SelectItem>
                  <SelectItem value="indicacao">Indicação</SelectItem>
                  <SelectItem value="recrutador">Recrutador</SelectItem>
                  <SelectItem value="evento">Evento</SelectItem>
                  <SelectItem value="outros">Outros</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex gap-2 pt-4">
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Cadastrando..." : "Cadastrar Candidato"}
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