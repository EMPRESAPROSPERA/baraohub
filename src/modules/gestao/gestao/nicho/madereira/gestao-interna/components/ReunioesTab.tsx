import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Badge } from "@/core/ui/library/badge";
import { Calendar, Clock, Plus, Users, Video, Edit, Trash2 } from "lucide-react";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/core/ui/library/alert-dialog";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { format } from "date-fns";

interface Reuniao {
  id: string;
  titulo: string;
  tipo: 'missao' | 'one-on-one' | 'setor' | 'daily';
  setor?: string;
  data_hora: string;
  duracao_minutos: number;
  local: string;
  participantes: string[];
  pauta: string;
  status: 'agendada' | 'em-andamento' | 'concluida' | 'cancelada';
  company_id: string;
  hub_company_id: string;
  created_at: string;
}

interface UserProfile {
  user_id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: string;
}

export const ReunioesTab = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: companyScopeData, isLoading: isCompanyScopeLoading, isCompanyScopeReady } = useCompanyScope();
  
  console.log('[ReunioesTab] 🚀 Componente renderizado:', { 
    companyScopeData, 
    isCompanyScopeLoading,
    isCompanyScopeReady 
  });
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [selectedReuniao, setSelectedReuniao] = useState<Reuniao | null>(null);
  const [editingReuniao, setEditingReuniao] = useState<Reuniao | null>(null);
  const [selectedParticipantes, setSelectedParticipantes] = useState<string[]>([]);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [reuniaoToDelete, setReuniaoToDelete] = useState<string | null>(null);
  // Helper para obter data/hora mínima (hoje)
  const getMinDateTime = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  };

  // Helper para obter data/hora padrão (agora)
  const getDefaultDateTime = () => getMinDateTime();

  const [formData, setFormData] = useState<{
    titulo: string;
    tipo: 'missao' | 'one-on-one' | 'setor' | 'daily';
    setor: string;
    data_hora: string;
    duracao_minutos: number;
    local: string;
    pauta: string;
  }>({
    titulo: '',
    tipo: 'setor',
    setor: '',
    data_hora: getDefaultDateTime(),
    duracao_minutos: 60,
    local: '',
    pauta: ''
  });

  // Buscar todos os usuários da empresa para seleção de participantes
  const { data: usuarios, isLoading: isLoadingUsuarios } = useQuery({
    queryKey: ['usuarios-empresa', companyScopeData?.companyId],
    queryFn: async () => {
      if (!companyScopeData?.companyId) {
        console.warn('[ReunioesTab] ⚠️ companyId não disponível para buscar usuários');
        throw new Error('Empresa não identificada');
      }

      console.log('[ReunioesTab] 🔍 Buscando usuários para company:', companyScopeData.companyId);

      // ✅ DIAGNÓSTICO: Verificar role atual do usuário antes da query
      const { data: currentUserProfile } = await supabase
        .from('core_profiles')
        .select('role, email')
        .eq('user_id', (await supabase.auth.getUser()).data.user?.id)
        .single();

      console.log('[ReunioesTab] 👤 Role atual do usuário:', currentUserProfile);

      // ✅ CORRIGIDO: Fazer duas queries separadas pois não há FK entre core_user_companies e core_profiles
      // Passo 1: Buscar user_ids vinculados à empresa
      const { data: userCompanies, error: errorCompanies } = await supabase
        .from('core_user_companies')
        .select('user_id')
        .eq('company_id', companyScopeData.companyId);

      if (errorCompanies) {
        console.error('[ReunioesTab] ❌ ERRO RLS em core_user_companies:', {
          error: errorCompanies,
          message: errorCompanies.message,
          code: errorCompanies.code,
          details: errorCompanies.details,
          hint: errorCompanies.hint,
          userRole: currentUserProfile?.role,
          companyId: companyScopeData.companyId
        });
        throw errorCompanies;
      }

      const userIds = userCompanies?.map(uc => uc.user_id) || [];
      console.log('[ReunioesTab] 📋 User IDs vinculados à empresa:', userIds.length, userIds);

      if (userIds.length === 0) {
        console.warn('[ReunioesTab] ⚠️ Nenhum usuário vinculado à empresa');
        return [];
      }

      // Passo 2: Buscar perfis dos usuários vinculados
      const { data: profiles, error: errorProfiles } = await supabase
        .from('core_profiles')
        .select('user_id, first_name, last_name, email, role, status')
        .in('user_id', userIds)
        .eq('status', 'approved')
        .order('first_name', { ascending: true });

      if (errorProfiles) {
        console.error('[ReunioesTab] ❌ ERRO RLS em core_profiles:', {
          error: errorProfiles,
          message: errorProfiles.message,
          code: errorProfiles.code,
          details: errorProfiles.details,
          hint: errorProfiles.hint,
          userRole: currentUserProfile?.role,
          userIdsCount: userIds.length
        });
        throw errorProfiles;
      }

      const usuarios = profiles || [];
      console.log('[ReunioesTab] ✅ Usuários da empresa carregados:', usuarios.length, usuarios);

      return usuarios as UserProfile[];
    },
    enabled: !!companyScopeData?.companyId && !isCompanyScopeLoading,
  });

  const { data: reunioes, isLoading } = useQuery({
    queryKey: ['reunioes', companyScopeData?.companyId],
    queryFn: async () => {
      console.log('[ReunioesTab] 🔍 Buscando reuniões para company:', companyScopeData?.companyId);
      
      if (!companyScopeData?.companyId) throw new Error('Empresa não identificada');

      // ✅ CORRIGIDO: Usar hub_company_id (migrado para padrão multi-tenant)
      const { data, error } = await supabase
        .from('mod_gestao_reunioes')
        .select('*')
        .eq('hub_company_id', companyScopeData?.companyId)
        .order('data_hora', { ascending: false });

      if (error) {
        console.error('[ReunioesTab] ❌ Erro ao buscar reuniões:', error);
        throw error;
      }

      console.log('[ReunioesTab] ✅ Reuniões encontradas:', data?.length || 0);
      console.log('[ReunioesTab] 📊 Dados completos:', data);
      
      return data as Reuniao[];
    },
    enabled: !!companyScopeData?.companyId && !isCompanyScopeLoading,
  });

  console.log('[ReunioesTab] 📦 Após useQuery:', { 
    'reunioes': reunioes, 
    'reunioes?.length': reunioes?.length,
    'isLoading': isLoading,
    'companyScopeData?.companyId': companyScopeData?.companyId
  });

  const createReuniao = useMutation({
    mutationFn: async (reuniao: Omit<Reuniao, 'id' | 'created_at' | 'company_id' | 'hub_company_id'>) => {
      if (!companyScopeData?.companyId) throw new Error('Empresa não identificada');

      // Converter datetime-local para ISO string com timezone
      const dataHoraISO = new Date(reuniao.data_hora).toISOString();

      // ✅ CORRIGIDO: Usar hub_company_id (migrado para padrão multi-tenant)
      const { data, error } = await supabase
        .from('mod_gestao_reunioes')
        .insert({
          titulo: reuniao.titulo,
          tipo: reuniao.tipo,
          setor: reuniao.setor,
          data_hora: dataHoraISO,
          duracao_minutos: reuniao.duracao_minutos,
          local: reuniao.local,
          participantes: reuniao.participantes,
          pauta: reuniao.pauta,
          status: reuniao.status,
          company_id: companyScopeData?.companyId,
          hub_company_id: companyScopeData?.companyId,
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
      resetForm();
    },
    onError: (error) => {
      toast({
        title: "Erro ao criar reunião",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const deleteReuniao = useMutation({
    mutationFn: async (reuniaoId: string) => {
      const { error } = await supabase
        .from('mod_gestao_reunioes')
        .delete()
        .eq('id', reuniaoId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reunioes'] });
      toast({
        title: "Reunião excluída",
        description: "A reunião foi excluída com sucesso",
      });
      setDeleteConfirmOpen(false);
      setReuniaoToDelete(null);
    },
    onError: (error) => {
      toast({
        title: "Erro ao excluir reunião",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const updateReuniao = useMutation({
    mutationFn: async ({ id, ...reuniao }: Partial<Reuniao> & { id: string }) => {
      // Converter datetime-local para ISO string com timezone
      const dataHoraISO = reuniao.data_hora ? new Date(reuniao.data_hora).toISOString() : undefined;

      const { data, error } = await supabase
        .from('mod_gestao_reunioes')
        .update({
          titulo: reuniao.titulo,
          tipo: reuniao.tipo,
          setor: reuniao.setor,
          data_hora: dataHoraISO,
          duracao_minutos: reuniao.duracao_minutos,
          local: reuniao.local,
          participantes: reuniao.participantes,
          pauta: reuniao.pauta,
          status: reuniao.status,
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reunioes'] });
      toast({
        title: "Reunião atualizada",
        description: "As alterações foram salvas com sucesso",
      });
      setIsDialogOpen(false);
      resetForm();
    },
    onError: (error) => {
      toast({
        title: "Erro ao atualizar reunião",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validação: data não pode ser anterior a hoje
    const selectedDate = new Date(formData.data_hora);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (selectedDate < today) {
      toast({
        title: "Data inválida",
        description: "A data da reunião não pode ser anterior à data atual.",
        variant: "destructive",
      });
      return;
    }
    
    if (editingReuniao) {
      updateReuniao.mutate({
        id: editingReuniao.id,
        titulo: formData.titulo,
        tipo: formData.tipo,
        setor: formData.setor,
        data_hora: formData.data_hora,
        duracao_minutos: formData.duracao_minutos,
        local: formData.local,
        participantes: selectedParticipantes,
        pauta: formData.pauta,
        status: editingReuniao.status
      });
    } else {
      createReuniao.mutate({
        titulo: formData.titulo,
        tipo: formData.tipo,
        setor: formData.setor,
        data_hora: formData.data_hora,
        duracao_minutos: formData.duracao_minutos,
        local: formData.local,
        participantes: selectedParticipantes,
        pauta: formData.pauta,
        status: 'agendada'
      });
    }
  };

  const resetForm = () => {
    setFormData({
      titulo: '',
      tipo: 'setor',
      setor: '',
      data_hora: getDefaultDateTime(),
      duracao_minutos: 60,
      local: '',
      pauta: ''
    });
    setSelectedParticipantes([]);
    setEditingReuniao(null);
  };

  const handleEditReuniao = (reuniao: Reuniao) => {
    setEditingReuniao(reuniao);
    
    // Converter data UTC para datetime-local format
    const dataLocal = new Date(reuniao.data_hora);
    const offset = dataLocal.getTimezoneOffset() * 60000;
    const dataAjustada = new Date(dataLocal.getTime() - offset);
    const dataFormatada = dataAjustada.toISOString().slice(0, 16);
    
    setFormData({
      titulo: reuniao.titulo,
      tipo: reuniao.tipo,
      setor: reuniao.setor || '',
      data_hora: dataFormatada,
      duracao_minutos: reuniao.duracao_minutos,
      local: reuniao.local,
      pauta: reuniao.pauta
    });
    setSelectedParticipantes(reuniao.participantes);
    setIsDialogOpen(true);
  };

  const handleParticipanteToggle = (userId: string) => {
    setSelectedParticipantes(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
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
      'setor': 'Setor',
      'daily': 'Daily'
    };
    return labels[tipo] || tipo;
  };

  const getSetorLabel = (setor?: string) => {
    if (!setor) return '';
    const labels: Record<string, string> = {
      'marketing': 'Marketing',
      'comercial': 'Comercial',
      'financeiro': 'Financeiro',
      'producao': 'Produção',
      'rh': 'RH',
      'logistica': 'Logística',
      'geral': 'Geral',
      'lideranca': 'Liderança'
    };
    return labels[setor] || setor;
  };

  const isLider = (role: string) => {
    return ['admin_grupo', 'gerente_geral', 'gerente_rh', 'gerente_comercial', 
            'gerente_financeiro', 'gerente_marketing', 'gerente_producao', 
            'gerente_logistica'].includes(role);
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
            <Dialog open={isDialogOpen} onOpenChange={(open) => {
              setIsDialogOpen(open);
              if (!open) resetForm();
            }}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Nova Reunião
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>
                    {editingReuniao ? 'Editar Reunião' : 'Agendar Nova Reunião'}
                  </DialogTitle>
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
                          <SelectItem value="daily">Daily</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {(formData.tipo === 'setor' || formData.tipo === 'daily') && (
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
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="data_hora">Data e Hora</Label>
                      <Input
                        id="data_hora"
                        type="datetime-local"
                        value={formData.data_hora}
                        onChange={(e) => setFormData({ ...formData, data_hora: e.target.value })}
                        min={getMinDateTime()}
                        required
                      />
                      <p className="text-xs text-muted-foreground">A data não pode ser anterior a hoje.</p>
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
                    <Label>Participantes</Label>
                    {isLoadingUsuarios ? (
                      <div className="border rounded-md p-3 text-sm text-muted-foreground">
                        Carregando usuários...
                      </div>
                    ) : !usuarios || usuarios.length === 0 ? (
                      <div className="border rounded-md p-3 text-sm text-muted-foreground">
                        Nenhum usuário encontrado para esta empresa
                      </div>
                    ) : formData.setor === 'lideranca' ? (
                      <div className="border rounded-md p-3 max-h-48 overflow-y-auto space-y-2">
                        {usuarios?.filter(u => isLider(u.role)).map((usuario) => (
                          <div key={usuario.user_id} className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              id={`user-${usuario.user_id}`}
                              checked={selectedParticipantes.includes(usuario.user_id)}
                              onChange={() => handleParticipanteToggle(usuario.user_id)}
                              className="rounded"
                            />
                            <label 
                              htmlFor={`user-${usuario.user_id}`}
                              className="text-sm cursor-pointer flex-1"
                            >
                              {usuario.first_name} {usuario.last_name} ({usuario.role})
                            </label>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="border rounded-md p-3 max-h-48 overflow-y-auto space-y-2">
                        {usuarios?.map((usuario) => (
                          <div key={usuario.user_id} className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              id={`user-${usuario.user_id}`}
                              checked={selectedParticipantes.includes(usuario.user_id)}
                              onChange={() => handleParticipanteToggle(usuario.user_id)}
                              className="rounded"
                            />
                            <label 
                              htmlFor={`user-${usuario.user_id}`}
                              className="text-sm cursor-pointer flex-1"
                            >
                              {usuario.first_name} {usuario.last_name} - {usuario.email}
                            </label>
                          </div>
                        ))}
                      </div>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {selectedParticipantes.length} participante(s) selecionado(s)
                    </p>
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
                    <Button type="button" variant="outline" onClick={() => {
                      setIsDialogOpen(false);
                      resetForm();
                    }}>
                      Cancelar
                    </Button>
                    <Button type="submit" disabled={createReuniao.isPending || updateReuniao.isPending}>
                      {editingReuniao 
                        ? (updateReuniao.isPending ? 'Salvando...' : 'Salvar Alterações')
                        : (createReuniao.isPending ? 'Agendando...' : 'Agendar Reunião')
                      }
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
                      <div className="flex gap-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleEditReuniao(reuniao)}
                        >
                          <Edit className="h-4 w-4 mr-1" />
                          Editar
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => {
                            setSelectedReuniao(reuniao);
                            setIsDetailsDialogOpen(true);
                          }}
                        >
                          Ver Detalhes
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => {
                            setReuniaoToDelete(reuniao.id);
                            setDeleteConfirmOpen(true);
                          }}
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                          Excluir
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog para ver detalhes da reunião */}
      <Dialog open={isDetailsDialogOpen} onOpenChange={setIsDetailsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{selectedReuniao?.titulo}</DialogTitle>
          </DialogHeader>
          {selectedReuniao && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <Badge variant={getStatusBadge(selectedReuniao.status)}>
                  {selectedReuniao.status}
                </Badge>
                <Badge variant="outline">{getTipoLabel(selectedReuniao.tipo)}</Badge>
                {selectedReuniao.setor && (
                  <Badge variant="secondary">{getSetorLabel(selectedReuniao.setor)}</Badge>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs text-muted-foreground">Data e Hora</Label>
                  <p className="flex items-center gap-1 mt-1">
                    <Calendar className="h-4 w-4" />
                    {new Date(selectedReuniao.data_hora).toLocaleString('pt-BR')}
                  </p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Duração</Label>
                  <p className="flex items-center gap-1 mt-1">
                    <Clock className="h-4 w-4" />
                    {selectedReuniao.duracao_minutos} minutos
                  </p>
                </div>
              </div>

              <div>
                <Label className="text-xs text-muted-foreground">Local/Link</Label>
                <p className="flex items-center gap-1 mt-1">
                  <Video className="h-4 w-4" />
                  {selectedReuniao.local}
                </p>
              </div>

              <div>
                <Label className="text-xs text-muted-foreground">Participantes</Label>
                <div className="mt-2 space-y-1">
                  {selectedReuniao.participantes.map((participanteId, idx) => {
                    const usuario = usuarios?.find(u => u.user_id === participanteId);
                    return (
                      <div key={idx} className="text-sm">
                        • {usuario ? `${usuario.first_name} ${usuario.last_name}` : participanteId} {usuario?.email && `(${usuario.email})`}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <Label className="text-xs text-muted-foreground">Pauta</Label>
                <p className="mt-1 text-sm whitespace-pre-wrap">{selectedReuniao.pauta}</p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir esta reunião? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setReuniaoToDelete(null)}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => reuniaoToDelete && deleteReuniao.mutate(reuniaoToDelete)}
              className="bg-destructive hover:bg-destructive/90"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
