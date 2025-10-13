import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, Plus, Users, Video } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

interface Reuniao {
  id: string;
  titulo: string;
  tipo: 'missao' | 'one-on-one' | 'setor';
  setor?: string;
  data_hora: string;
  duracao_minutos: number;
  local: string;
  participantes: string[];
  pauta: string;
  status: 'agendada' | 'em-andamento' | 'concluida' | 'cancelada';
  company_id: string;
  created_at: string;
}

export const ReunioesTab = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    titulo: '',
    tipo: 'setor' as const,
    setor: '',
    data_hora: '',
    duracao_minutos: 60,
    local: '',
    participantes: '',
    pauta: ''
  });

  const { data: reunioes, isLoading } = useQuery({
    queryKey: ['reunioes'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Não autenticado');

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('user_id', user.id)
        .single();

      if (!profile) throw new Error('Perfil não encontrado');

      const { data, error } = await supabase
        .from('reunioes')
        .select('*')
        .eq('company_id', profile.company_id)
        .order('data_hora', { ascending: false });

      if (error) throw error;
      return data as Reuniao[];
    }
  });

  const createReuniao = useMutation({
    mutationFn: async (reuniao: Omit<Reuniao, 'id' | 'created_at' | 'company_id'>) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Não autenticado');

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('user_id', user.id)
        .single();

      if (!profile) throw new Error('Perfil não encontrado');

      const { data, error } = await supabase
        .from('reunioes')
        .insert({
          titulo: reuniao.titulo,
          tipo: reuniao.tipo,
          setor: reuniao.setor,
          data_hora: reuniao.data_hora,
          duracao_minutos: reuniao.duracao_minutos,
          local: reuniao.local,
          participantes: reuniao.participantes,
          pauta: reuniao.pauta,
          status: reuniao.status,
          company_id: profile.company_id,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reunioes'] });
      toast({
        title: "Reunião criada",
        description: "A reunião foi agendada com sucesso",
      });
      setIsDialogOpen(false);
      setFormData({
        titulo: '',
        tipo: 'setor',
        setor: '',
        data_hora: '',
        duracao_minutos: 60,
        local: '',
        participantes: '',
        pauta: ''
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao criar reunião",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createReuniao.mutate({
      titulo: formData.titulo,
      tipo: formData.tipo,
      setor: formData.setor,
      data_hora: formData.data_hora,
      duracao_minutos: formData.duracao_minutos,
      local: formData.local,
      participantes: formData.participantes.split(',').map(p => p.trim()),
      pauta: formData.pauta,
      status: 'agendada'
    });
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, any> = {
      'agendada': 'default',
      'em-andamento': 'secondary',
      'concluida': 'success',
      'cancelada': 'destructive'
    };
    return variants[status] || 'default';
  };

  const getTipoLabel = (tipo: string) => {
    const labels: Record<string, string> = {
      'missao': 'Missão',
      'one-on-one': 'One-on-One',
      'setor': 'Setor'
    };
    return labels[tipo] || tipo;
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Reuniões Agendadas</CardTitle>
              <CardDescription>Gerencie reuniões por setor da empresa</CardDescription>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Nova Reunião
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Agendar Nova Reunião</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="titulo">Título da Reunião</Label>
                      <Input
                        id="titulo"
                        value={formData.titulo}
                        onChange={(e) => setFormData({ ...formData, titulo: e.target.value })}
                        placeholder="Ex: Reunião de Planejamento"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="tipo">Tipo de Reunião</Label>
                      <Select
                        value={formData.tipo}
                        onValueChange={(value: any) => setFormData({ ...formData, tipo: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="missao">Missão</SelectItem>
                          <SelectItem value="one-on-one">One-on-One</SelectItem>
                          <SelectItem value="setor">Setor</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {formData.tipo === 'setor' && (
                    <div className="space-y-2">
                      <Label htmlFor="setor">Setor</Label>
                      <Select
                        value={formData.setor}
                        onValueChange={(value) => setFormData({ ...formData, setor: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione o setor" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="marketing">Marketing</SelectItem>
                          <SelectItem value="comercial">Comercial</SelectItem>
                          <SelectItem value="financeiro">Financeiro</SelectItem>
                          <SelectItem value="producao">Produção</SelectItem>
                          <SelectItem value="rh">RH</SelectItem>
                          <SelectItem value="logistica">Logística</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="data_hora">Data e Hora</Label>
                      <Input
                        id="data_hora"
                        type="datetime-local"
                        value={formData.data_hora}
                        onChange={(e) => setFormData({ ...formData, data_hora: e.target.value })}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="duracao">Duração (minutos)</Label>
                      <Input
                        id="duracao"
                        type="number"
                        value={formData.duracao_minutos}
                        onChange={(e) => setFormData({ ...formData, duracao_minutos: parseInt(e.target.value) })}
                        min="15"
                        step="15"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="local">Local/Link</Label>
                    <Input
                      id="local"
                      value={formData.local}
                      onChange={(e) => setFormData({ ...formData, local: e.target.value })}
                      placeholder="Sala de reunião ou link do Meet/Zoom"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="participantes">Participantes (separados por vírgula)</Label>
                    <Input
                      id="participantes"
                      value={formData.participantes}
                      onChange={(e) => setFormData({ ...formData, participantes: e.target.value })}
                      placeholder="João Silva, Maria Santos, Pedro Costa"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="pauta">Pauta</Label>
                    <Textarea
                      id="pauta"
                      value={formData.pauta}
                      onChange={(e) => setFormData({ ...formData, pauta: e.target.value })}
                      placeholder="Descreva os pontos a serem discutidos..."
                      rows={4}
                      required
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                      Cancelar
                    </Button>
                    <Button type="submit" disabled={createReuniao.isPending}>
                      {createReuniao.isPending ? 'Agendando...' : 'Agendar Reunião'}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Carregando reuniões...</div>
          ) : !reunioes || reunioes.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Nenhuma reunião agendada. Clique em "Nova Reunião" para começar.
            </div>
          ) : (
            <div className="space-y-4">
              {reunioes.map((reuniao) => (
                <Card key={reuniao.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h4 className="font-semibold">{reuniao.titulo}</h4>
                          <Badge variant={getStatusBadge(reuniao.status)}>
                            {reuniao.status}
                          </Badge>
                          <Badge variant="outline">{getTipoLabel(reuniao.tipo)}</Badge>
                          {reuniao.setor && <Badge variant="secondary">{reuniao.setor}</Badge>}
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            {new Date(reuniao.data_hora).toLocaleDateString('pt-BR')}
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {new Date(reuniao.data_hora).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} 
                            ({reuniao.duracao_minutos}min)
                          </div>
                          <div className="flex items-center gap-1">
                            <Video className="h-4 w-4" />
                            {reuniao.local}
                          </div>
                          <div className="flex items-center gap-1">
                            <Users className="h-4 w-4" />
                            {reuniao.participantes.length} participantes
                          </div>
                        </div>
                        <p className="text-sm mt-2">{reuniao.pauta}</p>
                      </div>
                      <Button variant="outline" size="sm">
                        Ver Detalhes
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
