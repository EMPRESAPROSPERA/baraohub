import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { FileText, Plus, Calendar, Users, CheckCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";

interface AtaReuniao {
  id: string;
  reuniao_id: string;
  conteudo: string;
  decisoes: string[];
  proximos_passos: string[];
  created_by: string;
  created_at: string;
  reunioes: {
    titulo: string;
    data_hora: string;
    tipo: string;
  };
}

export const AtasTab = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    reuniao_id: '',
    conteudo: '',
    decisoes: '',
    proximos_passos: ''
  });

  // Buscar reuniões disponíveis
  const { data: reunioes } = useQuery({
    queryKey: ['reunioes-para-ata'],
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
      return data;
    }
  });

  // Buscar atas existentes
  const { data: atas, isLoading } = useQuery({
    queryKey: ['atas-reuniao'],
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
        .from('atas_reuniao')
        .select(`
          *,
          reunioes (
            titulo,
            data_hora,
            tipo
          )
        `)
        .eq('company_id', profile.company_id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as AtaReuniao[];
    }
  });

  const createAta = useMutation({
    mutationFn: async (ata: typeof formData) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Não autenticado');

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('user_id', user.id)
        .single();

      if (!profile) throw new Error('Perfil não encontrado');

      const { data, error } = await supabase
        .from('atas_reuniao')
        .insert({
          reuniao_id: ata.reuniao_id,
          company_id: profile.company_id,
          conteudo: ata.conteudo,
          decisoes: ata.decisoes.split('\n').filter(d => d.trim()),
          proximos_passos: ata.proximos_passos.split('\n').filter(p => p.trim()),
          created_by: user.id
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['atas-reuniao'] });
      toast({
        title: "Ata criada",
        description: "A ata da reunião foi registrada com sucesso",
      });
      setIsDialogOpen(false);
      setFormData({
        reuniao_id: '',
        conteudo: '',
        decisoes: '',
        proximos_passos: ''
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao criar ata",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createAta.mutate(formData);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Atas de Reunião
              </CardTitle>
              <CardDescription>
                Registre e acompanhe as atas das reuniões realizadas
              </CardDescription>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Nova Ata
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Registrar Ata de Reunião</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="reuniao">Reunião</Label>
                    <Select
                      value={formData.reuniao_id}
                      onValueChange={(value) => setFormData({ ...formData, reuniao_id: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione a reunião" />
                      </SelectTrigger>
                      <SelectContent>
                        {reunioes?.map((reuniao) => (
                          <SelectItem key={reuniao.id} value={reuniao.id}>
                            {reuniao.titulo} - {new Date(reuniao.data_hora).toLocaleDateString('pt-BR')}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="conteudo">Conteúdo da Reunião</Label>
                    <Textarea
                      id="conteudo"
                      value={formData.conteudo}
                      onChange={(e) => setFormData({ ...formData, conteudo: e.target.value })}
                      placeholder="Descreva o que foi discutido na reunião..."
                      rows={6}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="decisoes">Decisões Tomadas (uma por linha)</Label>
                    <Textarea
                      id="decisoes"
                      value={formData.decisoes}
                      onChange={(e) => setFormData({ ...formData, decisoes: e.target.value })}
                      placeholder="Decisão 1&#10;Decisão 2&#10;Decisão 3"
                      rows={4}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="proximos_passos">Próximos Passos (um por linha)</Label>
                    <Textarea
                      id="proximos_passos"
                      value={formData.proximos_passos}
                      onChange={(e) => setFormData({ ...formData, proximos_passos: e.target.value })}
                      placeholder="Ação 1&#10;Ação 2&#10;Ação 3"
                      rows={4}
                      required
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                      Cancelar
                    </Button>
                    <Button type="submit" disabled={createAta.isPending}>
                      {createAta.isPending ? 'Salvando...' : 'Salvar Ata'}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Carregando atas...</div>
          ) : !atas || atas.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Nenhuma ata registrada. Clique em "Nova Ata" para começar.
            </div>
          ) : (
            <div className="space-y-4">
              {atas.map((ata) => (
                <Card key={ata.id}>
                  <CardContent className="p-6">
                    <div className="space-y-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="font-semibold text-lg">{ata.reunioes.titulo}</h4>
                          <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                            <Calendar className="h-4 w-4" />
                            {new Date(ata.reunioes.data_hora).toLocaleString('pt-BR')}
                           <Badge variant="outline">
                             {ata.reunioes.tipo === 'missao' ? 'Missão' : 
                              ata.reunioes.tipo === 'one-on-one' ? 'One-on-One' : 
                              ata.reunioes.tipo === 'daily' ? 'Daily' : 'Setor'}
                           </Badge>
                          </div>
                        </div>
                      </div>

                      <div>
                        <h5 className="font-medium mb-2">Conteúdo:</h5>
                        <p className="text-sm text-muted-foreground whitespace-pre-wrap">{ata.conteudo}</p>
                      </div>

                      {ata.decisoes && ata.decisoes.length > 0 && (
                        <div>
                          <h5 className="font-medium mb-2 flex items-center gap-2">
                            <CheckCircle className="h-4 w-4" />
                            Decisões Tomadas:
                          </h5>
                          <ul className="list-disc list-inside space-y-1">
                            {ata.decisoes.map((decisao, idx) => (
                              <li key={idx} className="text-sm text-muted-foreground">{decisao}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {ata.proximos_passos && ata.proximos_passos.length > 0 && (
                        <div>
                          <h5 className="font-medium mb-2 flex items-center gap-2">
                            <Users className="h-4 w-4" />
                            Próximos Passos:
                          </h5>
                          <ul className="list-disc list-inside space-y-1">
                            {ata.proximos_passos.map((passo, idx) => (
                              <li key={idx} className="text-sm text-muted-foreground">{passo}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div className="text-xs text-muted-foreground pt-2 border-t">
                        Registrada em {new Date(ata.created_at).toLocaleString('pt-BR')}
                      </div>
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
