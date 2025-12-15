import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Textarea } from "@/core/ui/library/textarea";
import { Label } from "@/core/ui/library/label";
import { Badge } from "@/core/ui/library/badge";
import { CheckSquare, Plus, Calendar, FileText, Edit } from "lucide-react";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";

interface PlanoAcao {
  id: string;
  titulo: string;
  what_o_que: string;
  why_por_que: string;
  where_onde: string;
  when_quando: string;
  who_quem: string;
  how_como: string;
  how_much_quanto: number | null;
  status: 'pendente' | 'em-andamento' | 'concluida' | 'cancelada';
  setor: string;
  created_at: string;
  mod_gestao_reunioes?: {
    titulo: string;
  };
}

export const PlanoAcaoTab = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: companyScopeData } = useCompanyScope();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedPlano, setSelectedPlano] = useState<PlanoAcao | null>(null);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  // Helper para obter data mínima (hoje)
  const getMinDate = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  };

  const [formData, setFormData] = useState({
    titulo: '',
    reuniao_id: '',
    what_o_que: '',
    why_por_que: '',
    where_onde: '',
    when_quando: getMinDate(),
    who_quem: '',
    how_como: '',
    how_much_quanto: '',
    setor: ''
  });

  const { data: reunioes } = useQuery({
    queryKey: ['reunioes-para-plano', companyScopeData.companyId],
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

  const { data: planos, isLoading } = useQuery({
    queryKey: ['planos-acao', companyScopeData.companyId],
    queryFn: async () => {
      console.log('[PlanoAcaoTab] 🔍 Buscando planos para company:', companyScopeData.companyId);
      
      if (!companyScopeData.companyId) throw new Error('Empresa não identificada');

      const { data, error } = await supabase
        .from('mod_gestao_planos_acao')
        .select(`
          *,
          mod_gestao_reunioes (
            titulo
          )
        `)
        .eq('hub_company_id', companyScopeData.companyId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('[PlanoAcaoTab] ❌ Erro ao buscar planos:', error);
        throw error;
      }
      
      console.log('[PlanoAcaoTab] ✅ Planos encontrados:', data?.length || 0);
      
      return data as PlanoAcao[];
    },
    enabled: !!companyScopeData.companyId,
  });

  console.log('[PlanoAcaoTab] 📦 Estado:', { 
    'planos?.length': planos?.length, 
    isLoading 
  });

  const createPlano = useMutation({
    mutationFn: async (plano: typeof formData) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Não autenticado');

      if (!companyScopeData.companyId) throw new Error('Empresa não identificada');

      const { data, error } = await supabase
        .from('mod_gestao_planos_acao')
        .insert({
          company_id: companyScopeData.companyId,
          hub_company_id: companyScopeData.companyId,
          reuniao_id: plano.reuniao_id || null,
          titulo: plano.titulo,
          what_o_que: plano.what_o_que,
          why_por_que: plano.why_por_que,
          where_onde: plano.where_onde,
          when_quando: plano.when_quando,
          who_quem: plano.who_quem,
          how_como: plano.how_como,
          how_much_quanto: plano.how_much_quanto ? parseFloat(plano.how_much_quanto) : null,
          setor: plano.setor,
          status: 'pendente',
          created_by: user.id
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['planos-acao'] });
      toast({
        title: "Plano de ação criado",
        description: "O plano de ação foi registrado com sucesso",
      });
      setIsDialogOpen(false);
      setFormData({
        titulo: '',
        reuniao_id: '',
        what_o_que: '',
        why_por_que: '',
        where_onde: '',
        when_quando: '',
        who_quem: '',
        how_como: '',
        how_much_quanto: '',
        setor: ''
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao criar plano",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase
        .from('mod_gestao_planos_acao')
        .update({ status })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['planos-acao'] });
      toast({
        title: "Status atualizado",
        description: "O status do plano foi atualizado",
      });
    }
  });

  const updatePlano = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: typeof formData }) => {
      const { error } = await supabase
        .from('mod_gestao_planos_acao')
        .update({
          titulo: data.titulo,
          reuniao_id: data.reuniao_id || null,
          what_o_que: data.what_o_que,
          why_por_que: data.why_por_que,
          where_onde: data.where_onde,
          when_quando: data.when_quando,
          who_quem: data.who_quem,
          how_como: data.how_como,
          how_much_quanto: data.how_much_quanto ? parseFloat(data.how_much_quanto) : null,
          setor: data.setor
        })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['planos-acao'] });
      toast({
        title: "Plano atualizado",
        description: "O plano de ação foi atualizado com sucesso",
      });
      setIsEditDialogOpen(false);
      setSelectedPlano(null);
      setFormData({
        titulo: '',
        reuniao_id: '',
        what_o_que: '',
        why_por_que: '',
        where_onde: '',
        when_quando: '',
        who_quem: '',
        how_como: '',
        how_much_quanto: '',
        setor: ''
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao atualizar plano",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validação: data não pode ser anterior a hoje
    const selectedDate = new Date(formData.when_quando);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (selectedDate < today) {
      toast({
        title: "Data inválida",
        description: "A data do plano não pode ser anterior à data atual.",
        variant: "destructive",
      });
      return;
    }
    
    if (selectedPlano) {
      updatePlano.mutate({ id: selectedPlano.id, data: formData });
    } else {
      createPlano.mutate(formData);
    }
  };

  const handleEdit = (plano: PlanoAcao) => {
    setSelectedPlano(plano);
    setFormData({
      titulo: plano.titulo,
      reuniao_id: plano.mod_gestao_reunioes ? (plano as any).reuniao_id : '',
      what_o_que: plano.what_o_que,
      why_por_que: plano.why_por_que,
      where_onde: plano.where_onde,
      when_quando: plano.when_quando,
      who_quem: plano.who_quem,
      how_como: plano.how_como,
      how_much_quanto: plano.how_much_quanto?.toString() || '',
      setor: plano.setor
    });
    setIsEditDialogOpen(true);
  };

  const handleView = (plano: PlanoAcao) => {
    setSelectedPlano(plano);
    setIsViewDialogOpen(true);
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, any> = {
      'pendente': 'secondary',
      'em-andamento': 'default',
      'concluida': 'success',
      'cancelada': 'destructive'
    };
    return variants[status] || 'default';
  };

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      'pendente': 'Pendente',
      'em-andamento': 'Em Andamento',
      'concluida': 'Concluída',
      'cancelada': 'Cancelada'
    };
    return labels[status] || status;
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <CheckSquare className="h-5 w-5" />
                Plano de Ação 5W2H
              </CardTitle>
              <CardDescription>
                Crie e acompanhe planos de ação estruturados
              </CardDescription>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Novo Plano
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Criar Plano de Ação 5W2H</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="titulo">Título do Plano</Label>
                      <Input
                        id="titulo"
                        value={formData.titulo}
                        onChange={(e) => setFormData({ ...formData, titulo: e.target.value })}
                        placeholder="Ex: Implementar novo sistema"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="reuniao">Reunião (opcional)</Label>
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
                              {reuniao.titulo}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="setor">Setor</Label>
                      <Select
                        value={formData.setor}
                        onValueChange={(value) => setFormData({ ...formData, setor: value })}
                        required
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione o setor" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="geral">Geral</SelectItem>
                          <SelectItem value="lideranca">Liderança</SelectItem>
                          <SelectItem value="marketing">Marketing</SelectItem>
                          <SelectItem value="comercial">Comercial</SelectItem>
                          <SelectItem value="financeiro">Financeiro</SelectItem>
                          <SelectItem value="producao">Produção</SelectItem>
                          <SelectItem value="rh">RH</SelectItem>
                          <SelectItem value="logistica">Logística</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="border-t pt-4 space-y-4">
                    <h4 className="font-semibold text-lg">Metodologia 5W2H</h4>
                    
                    <div className="space-y-2">
                      <Label htmlFor="what">What (O Quê?) - O que será feito?</Label>
                      <Textarea
                        id="what"
                        value={formData.what_o_que}
                        onChange={(e) => setFormData({ ...formData, what_o_que: e.target.value })}
                        placeholder="Descreva o que será realizado..."
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="why">Why (Por Quê?) - Por que será feito?</Label>
                      <Textarea
                        id="why"
                        value={formData.why_por_que}
                        onChange={(e) => setFormData({ ...formData, why_por_que: e.target.value })}
                        placeholder="Justifique a necessidade..."
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="where">Where (Onde?) - Onde será feito?</Label>
                      <Input
                        id="where"
                        value={formData.where_onde}
                        onChange={(e) => setFormData({ ...formData, where_onde: e.target.value })}
                        placeholder="Local ou departamento..."
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="when">When (Quando?) - Quando será feito?</Label>
                      <Input
                        id="when"
                        type="date"
                        value={formData.when_quando}
                        onChange={(e) => setFormData({ ...formData, when_quando: e.target.value })}
                        min={getMinDate()}
                        required
                      />
                      <p className="text-xs text-muted-foreground">A data não pode ser anterior a hoje.</p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="who">Who (Quem?) - Quem fará?</Label>
                      <Input
                        id="who"
                        value={formData.who_quem}
                        onChange={(e) => setFormData({ ...formData, who_quem: e.target.value })}
                        placeholder="Responsável pela execução..."
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="how">How (Como?) - Como será feito?</Label>
                      <Textarea
                        id="how"
                        value={formData.how_como}
                        onChange={(e) => setFormData({ ...formData, how_como: e.target.value })}
                        placeholder="Descreva o método/processo..."
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="howmuch">How Much (Quanto?) - Quanto custará?</Label>
                      <Input
                        id="howmuch"
                        type="number"
                        step="0.01"
                        value={formData.how_much_quanto}
                        onChange={(e) => setFormData({ ...formData, how_much_quanto: e.target.value })}
                        placeholder="Custo estimado (opcional)"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                      Cancelar
                    </Button>
                    <Button type="submit" disabled={createPlano.isPending}>
                      {createPlano.isPending ? 'Criando...' : 'Criar Plano'}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Carregando planos...</div>
          ) : !planos || planos.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Nenhum plano de ação criado. Clique em "Novo Plano" para começar.
            </div>
          ) : (
            <div className="space-y-4">
              {planos.map((plano) => (
                <Card key={plano.id}>
                  <CardContent className="p-6">
                    <div className="space-y-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="font-semibold text-lg">{plano.titulo}</h4>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant={getStatusBadge(plano.status)}>
                              {getStatusLabel(plano.status)}
                            </Badge>
                            <Badge variant="outline">{plano.setor}</Badge>
                            {plano.mod_gestao_reunioes && (
                              <Badge variant="secondary">
                                Reunião: {plano.mod_gestao_reunioes.titulo}
                              </Badge>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleView(plano)}
                          >
                            <FileText className="h-4 w-4 mr-1" />
                            Ver Detalhes
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleEdit(plano)}
                          >
                            <Edit className="h-4 w-4 mr-1" />
                            Editar
                          </Button>
                          <Select
                            value={plano.status}
                            onValueChange={(value) => updateStatus.mutate({ id: plano.id, status: value })}
                          >
                            <SelectTrigger className="w-40">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pendente">Pendente</SelectItem>
                              <SelectItem value="em-andamento">Em Andamento</SelectItem>
                              <SelectItem value="concluida">Concluída</SelectItem>
                              <SelectItem value="cancelada">Cancelada</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="font-medium text-muted-foreground">O Quê:</span>
                          <p className="mt-1">{plano.what_o_que}</p>
                        </div>
                        <div>
                          <span className="font-medium text-muted-foreground">Por Quê:</span>
                          <p className="mt-1">{plano.why_por_que}</p>
                        </div>
                        <div>
                          <span className="font-medium text-muted-foreground">Onde:</span>
                          <p className="mt-1">{plano.where_onde}</p>
                        </div>
                        <div>
                          <span className="font-medium text-muted-foreground">Quando:</span>
                          <p className="mt-1 flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            {plano.when_quando ? (() => {
                              const [year, month, day] = plano.when_quando.split('-');
                              return `${day}/${month}/${year}`;
                            })() : '-'}
                          </p>
                        </div>
                        <div>
                          <span className="font-medium text-muted-foreground">Quem:</span>
                          <p className="mt-1">{plano.who_quem}</p>
                        </div>
                        <div>
                          <span className="font-medium text-muted-foreground">Como:</span>
                          <p className="mt-1">{plano.how_como}</p>
                        </div>
                        {plano.how_much_quanto && (
                          <div>
                            <span className="font-medium text-muted-foreground">Quanto:</span>
                            <p className="mt-1">R$ {plano.how_much_quanto.toFixed(2)}</p>
                          </div>
                        )}
                      </div>

                      <div className="text-xs text-muted-foreground pt-2 border-t">
                        Criado em {new Date(plano.created_at).toLocaleString('pt-BR')}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog de visualização */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>{selectedPlano?.titulo}</DialogTitle>
          </DialogHeader>
          {selectedPlano && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <Badge variant={getStatusBadge(selectedPlano.status)}>
                  {getStatusLabel(selectedPlano.status)}
                </Badge>
                <Badge variant="outline">{selectedPlano.setor}</Badge>
                {selectedPlano.reunioes && (
                  <Badge variant="secondary">
                    Reunião: {selectedPlano.reunioes.titulo}
                  </Badge>
                )}
              </div>

              <div className="border-t pt-4 space-y-4">
                <div>
                  <Label className="text-sm font-medium">What (O Quê?)</Label>
                  <p className="mt-1 text-sm">{selectedPlano.what_o_que}</p>
                </div>

                <div>
                  <Label className="text-sm font-medium">Why (Por Quê?)</Label>
                  <p className="mt-1 text-sm">{selectedPlano.why_por_que}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium">Where (Onde?)</Label>
                    <p className="mt-1 text-sm">{selectedPlano.where_onde}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">When (Quando?)</Label>
                    <p className="mt-1 text-sm flex items-center gap-1">
                      <Calendar className="h-4 w-4" />
                      {selectedPlano.when_quando ? (() => {
                        const [year, month, day] = selectedPlano.when_quando.split('-');
                        return `${day}/${month}/${year}`;
                      })() : '-'}
                    </p>
                  </div>
                </div>

                <div>
                  <Label className="text-sm font-medium">Who (Quem?)</Label>
                  <p className="mt-1 text-sm">{selectedPlano.who_quem}</p>
                </div>

                <div>
                  <Label className="text-sm font-medium">How (Como?)</Label>
                  <p className="mt-1 text-sm">{selectedPlano.how_como}</p>
                </div>

                {selectedPlano.how_much_quanto && (
                  <div>
                    <Label className="text-sm font-medium">How Much (Quanto?)</Label>
                    <p className="mt-1 text-sm">R$ {selectedPlano.how_much_quanto.toFixed(2)}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog de edição */}
      <Dialog open={isEditDialogOpen} onOpenChange={(open) => {
        setIsEditDialogOpen(open);
        if (!open) {
          setSelectedPlano(null);
          setFormData({
            titulo: '',
            reuniao_id: '',
            what_o_que: '',
            why_por_que: '',
            where_onde: '',
            when_quando: '',
            who_quem: '',
            how_como: '',
            how_much_quanto: '',
            setor: ''
          });
        }
      }}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Plano de Ação 5W2H</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-titulo">Título do Plano</Label>
                <Input
                  id="edit-titulo"
                  value={formData.titulo}
                  onChange={(e) => setFormData({ ...formData, titulo: e.target.value })}
                  placeholder="Ex: Implementar novo sistema"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-reuniao">Reunião (opcional)</Label>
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
                        {reuniao.titulo}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-setor">Setor</Label>
              <Select
                value={formData.setor}
                onValueChange={(value) => setFormData({ ...formData, setor: value })}
                required
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o setor" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="geral">Geral</SelectItem>
                  <SelectItem value="lideranca">Liderança</SelectItem>
                  <SelectItem value="marketing">Marketing</SelectItem>
                  <SelectItem value="comercial">Comercial</SelectItem>
                  <SelectItem value="financeiro">Financeiro</SelectItem>
                  <SelectItem value="producao">Produção</SelectItem>
                  <SelectItem value="rh">RH</SelectItem>
                  <SelectItem value="logistica">Logística</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="border-t pt-4 space-y-4">
              <h4 className="font-semibold text-lg">Metodologia 5W2H</h4>
              
              <div className="space-y-2">
                <Label htmlFor="edit-what">What (O Quê?) - O que será feito?</Label>
                <Textarea
                  id="edit-what"
                  value={formData.what_o_que}
                  onChange={(e) => setFormData({ ...formData, what_o_que: e.target.value })}
                  placeholder="Descreva o que será realizado..."
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-why">Why (Por Quê?) - Por que será feito?</Label>
                <Textarea
                  id="edit-why"
                  value={formData.why_por_que}
                  onChange={(e) => setFormData({ ...formData, why_por_que: e.target.value })}
                  placeholder="Justifique a necessidade..."
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-where">Where (Onde?) - Onde será feito?</Label>
                <Input
                  id="edit-where"
                  value={formData.where_onde}
                  onChange={(e) => setFormData({ ...formData, where_onde: e.target.value })}
                  placeholder="Local ou departamento..."
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-when">When (Quando?) - Quando será feito?</Label>
                <Input
                  id="edit-when"
                  type="date"
                  value={formData.when_quando}
                  onChange={(e) => setFormData({ ...formData, when_quando: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-who">Who (Quem?) - Quem fará?</Label>
                <Input
                  id="edit-who"
                  value={formData.who_quem}
                  onChange={(e) => setFormData({ ...formData, who_quem: e.target.value })}
                  placeholder="Responsável pela execução..."
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-how">How (Como?) - Como será feito?</Label>
                <Textarea
                  id="edit-how"
                  value={formData.how_como}
                  onChange={(e) => setFormData({ ...formData, how_como: e.target.value })}
                  placeholder="Descreva o método/processo..."
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-howmuch">How Much (Quanto?) - Quanto custará?</Label>
                <Input
                  id="edit-howmuch"
                  type="number"
                  step="0.01"
                  value={formData.how_much_quanto}
                  onChange={(e) => setFormData({ ...formData, how_much_quanto: e.target.value })}
                  placeholder="Custo estimado (opcional)"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={updatePlano.isPending}>
                {updatePlano.isPending ? 'Atualizando...' : 'Atualizar Plano'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
