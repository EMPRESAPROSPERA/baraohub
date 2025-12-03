import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Textarea } from "@/core/ui/library/textarea";
import { Label } from "@/core/ui/library/label";
import { Badge } from "@/core/ui/library/badge";
import { FileText, Plus, Calendar, Users, CheckCircle, Pencil, Trash2 } from "lucide-react";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/core/ui/library/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Input } from "@/core/ui/library/input";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";

interface AtaReuniao {
  id: string;
  reuniao_id: string;
  conteudo: string;
  decisoes: string[];
  proximos_passos: string[];
  created_by: string;
  created_at: string;
  mod_gestao_reunioes: {
    titulo: string;
    data_hora: string;
    tipo: string;
  };
}

export const AtasTab = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: companyScopeData } = useCompanyScope();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    reuniao_id: '',
    conteudo: '',
    decisoes: '',
    proximos_passos: ''
  });

  // Buscar reuniões disponíveis
  const { data: reunioes } = useQuery({
    queryKey: ['reunioes-para-ata', companyScopeData.companyId],
    queryFn: async () => {
      if (!companyScopeData.companyId) throw new Error('Empresa não identificada');

      const { data, error } = await supabase
        .from('mod_gestao_reunioes')
        .select('*')
        .eq('hub_company_id', companyScopeData.companyId)
        .order('data_hora', { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!companyScopeData.companyId,
  });

  // Buscar atas existentes
  const { data: atas, isLoading } = useQuery({
    queryKey: ['atas-reuniao', companyScopeData.companyId],
    queryFn: async () => {
      console.log('[AtasTab] 🔍 Buscando atas para company:', companyScopeData.companyId);
      
      if (!companyScopeData.companyId) throw new Error('Empresa não identificada');

      const { data, error } = await supabase
        .from('mod_gestao_atas_reuniao')
        .select(`
          *,
          mod_gestao_reunioes (
            titulo,
            data_hora,
            tipo
          )
        `)
        .eq('hub_company_id', companyScopeData.companyId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('[AtasTab] ❌ Erro ao buscar atas:', error);
        throw error;
      }
      
      console.log('[AtasTab] ✅ Atas encontradas:', data?.length || 0);
      console.log('[AtasTab] 📊 Dados:', data);
      
      return data as AtaReuniao[];
    },
    enabled: !!companyScopeData.companyId,
  });

  console.log('[AtasTab] 📦 Estado atual:', { 
    'atas?.length': atas?.length, 
    isLoading, 
    'companyScopeData.companyId': companyScopeData.companyId 
  });

  const createAta = useMutation({
    mutationFn: async (ata: typeof formData) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Não autenticado');

      if (!companyScopeData.companyId) throw new Error('Empresa não identificada');

      const { data, error } = await supabase
        .from('mod_gestao_atas_reuniao')
        .insert({
          reuniao_id: ata.reuniao_id,
          company_id: companyScopeData.companyId,
          hub_company_id: companyScopeData.companyId,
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
      setEditingId(null);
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

  const updateAta = useMutation({
    mutationFn: async ({ id, ata }: { id: string; ata: typeof formData }) => {
      const { data, error } = await supabase
        .from('mod_gestao_atas_reuniao')
        .update({
          reuniao_id: ata.reuniao_id,
          conteudo: ata.conteudo,
          decisoes: ata.decisoes.split('\n').filter(d => d.trim()),
          proximos_passos: ata.proximos_passos.split('\n').filter(p => p.trim()),
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['atas-reuniao'] });
      toast({
        title: "Ata atualizada",
        description: "A ata da reunião foi atualizada com sucesso",
      });
      setIsDialogOpen(false);
      setEditingId(null);
      setFormData({
        reuniao_id: '',
        conteudo: '',
        decisoes: '',
        proximos_passos: ''
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao atualizar ata",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const deleteAta = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('mod_gestao_atas_reuniao')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['atas-reuniao'] });
      toast({
        title: "Ata excluída",
        description: "A ata da reunião foi excluída com sucesso",
      });
      setDeletingId(null);
    },
    onError: (error) => {
      toast({
        title: "Erro ao excluir ata",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      updateAta.mutate({ id: editingId, ata: formData });
    } else {
      createAta.mutate(formData);
    }
  };

  const handleEdit = (ata: AtaReuniao) => {
    setEditingId(ata.id);
    setFormData({
      reuniao_id: ata.reuniao_id,
      conteudo: ata.conteudo,
      decisoes: ata.decisoes.join('\n'),
      proximos_passos: ata.proximos_passos.join('\n')
    });
    setIsDialogOpen(true);
  };

  const handleDelete = (id: string) => {
    deleteAta.mutate(id);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingId(null);
    setFormData({
      reuniao_id: '',
      conteudo: '',
      decisoes: '',
      proximos_passos: ''
    });
  };

  const handleOpenChange = (open: boolean) => {
    if (open) {
      setIsDialogOpen(true);
    } else {
      handleCloseDialog();
    }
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
            <Dialog open={isDialogOpen} onOpenChange={handleOpenChange}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Nova Ata
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>{editingId ? 'Editar Ata de Reunião' : 'Registrar Ata de Reunião'}</DialogTitle>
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
                    <Button type="button" variant="outline" onClick={handleCloseDialog}>
                      Cancelar
                    </Button>
                    <Button type="submit" disabled={createAta.isPending || updateAta.isPending}>
                      {createAta.isPending || updateAta.isPending ? 'Salvando...' : editingId ? 'Atualizar Ata' : 'Salvar Ata'}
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
                           <h4 className="font-semibold text-lg">{ata.mod_gestao_reunioes.titulo}</h4>
                           <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                             <Calendar className="h-4 w-4" />
                             {new Date(ata.mod_gestao_reunioes.data_hora).toLocaleString('pt-BR')}
                            <Badge variant="outline">
                              {ata.mod_gestao_reunioes.tipo === 'missao' ? 'Missão' : 
                               ata.mod_gestao_reunioes.tipo === 'one-on-one' ? 'One-on-One' : 
                               ata.mod_gestao_reunioes.tipo === 'daily' ? 'Daily' : 'Setor'}
                            </Badge>
                           </div>
                         </div>
                         <div className="flex gap-2">
                           <Button
                             variant="outline"
                             size="icon"
                             onClick={() => handleEdit(ata)}
                             title="Editar ata"
                           >
                             <Pencil className="h-4 w-4" />
                           </Button>
                           <Button
                             variant="outline"
                             size="icon"
                             onClick={() => setDeletingId(ata.id)}
                             title="Excluir ata"
                           >
                             <Trash2 className="h-4 w-4" />
                           </Button>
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

      <AlertDialog open={!!deletingId} onOpenChange={() => setDeletingId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir esta ata? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deletingId && handleDelete(deletingId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
