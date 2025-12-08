import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Badge } from "@/core/ui/library/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Switch } from "@/core/ui/library/switch";
import { Plus, Pencil, Trash2, TreePine, Search, Save, X } from 'lucide-react';
import { useMadeirasNacionais } from '../hooks/useMadeirasNacionais';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { toast } from 'sonner';
import { useDebounce } from '@/core/hooks/useDebounce';

interface Madeira {
  id: string;
  nome_popular: string;
  nome_cientifico: string;
  tipo_origem: 'nativa' | 'exotica';
  mostrar_no_dof: boolean;
  trabalhamos_com: boolean;
  hub_company_id: string;
  created_at: string;
  updated_at: string;
  // Campo legado mantido para compatibilidade
  is_nacional?: boolean;
}

export const MadeirasManager = () => {
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;
  const queryClient = useQueryClient();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingMadeira, setEditingMadeira] = useState<Madeira | null>(null);
  const [editingInlineId, setEditingInlineId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterOrigem, setFilterOrigem] = useState<'all' | 'nativa' | 'exotica'>('all');
  const debouncedSearch = useDebounce(searchTerm, 300);
  
  // Estado para edição inline
  const [inlineEditData, setInlineEditData] = useState<Partial<Madeira>>({});

  // Form state
  const [nomePopular, setNomePopular] = useState('');
  const [nomeCientifico, setNomeCientifico] = useState('');
  const [tipoOrigem, setTipoOrigem] = useState<'nativa' | 'exotica'>('nativa');
  const [mostrarNoDof, setMostrarNoDof] = useState(true);
  const [trabalhamosCom, setTrabalhamosCom] = useState(true);

  // Buscar todas as madeiras (nativas e exóticas)
  const { data: madeiras = [], isLoading } = useQuery<Madeira[]>({
    queryKey: ['madeiras-all', companyId, debouncedSearch, filterOrigem],
    queryFn: async () => {
      if (!companyId) return [];

      let query = supabase
        .from('mod_estoque_produto_madeira')
        .select('*')
        .eq('hub_company_id', companyId);

      if (filterOrigem !== 'all') {
        query = query.eq('tipo_origem', filterOrigem);
      }

      if (debouncedSearch) {
        const term = debouncedSearch.toLowerCase();
        query = query.or(`nome_popular.ilike.%${term}%,nome_cientifico.ilike.%${term}%`);
      }

      // Ordenar: primeiro por trabalhamos_com (true primeiro), depois por nome_popular
      const { data, error } = await query
        .order('trabalhamos_com', { ascending: false }) // true primeiro (descending = true primeiro)
        .order('nome_popular', { ascending: true });

      if (error) {
        console.error('Erro ao buscar madeiras:', error);
        throw error;
      }

      return data || [];
    },
    enabled: !!companyId,
    staleTime: Infinity, // Desabilitar refetch automático, usar apenas Realtime
  });

  // Realtime subscription para atualizações em tempo real
  useEffect(() => {
    if (!companyId) return;

    const channel = supabase
      .channel('madeiras-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'mod_estoque_produto_madeira',
          filter: `hub_company_id=eq.${companyId}`
        },
        (payload) => {
          // Atualizar dados diretamente sem invalidar (evita reposicionamento)
          queryClient.setQueryData<Madeira[]>(
            ['madeiras-all', companyId, debouncedSearch, filterOrigem],
            (oldData) => {
              const currentData = oldData || [];

              if (payload.eventType === 'INSERT') {
                const newMadeira = payload.new as Madeira;
                // Aplicar filtros
                if (filterOrigem !== 'all' && newMadeira.tipo_origem !== filterOrigem) {
                  return currentData;
                }
                if (debouncedSearch) {
                  const term = debouncedSearch.toLowerCase();
                  const matches = newMadeira.nome_popular.toLowerCase().includes(term) ||
                    newMadeira.nome_cientifico.toLowerCase().includes(term);
                  if (!matches) return currentData;
                }
                // Verificar se já existe para evitar duplicatas
                if (currentData.some(m => m.id === newMadeira.id)) {
                  return currentData;
                }
                // Adicionar nova madeira e ordenar corretamente
                return [...currentData, newMadeira].sort((a, b) => {
                  // Primeiro por trabalhamos_com (true primeiro), depois por nome
                  if (a.trabalhamos_com !== b.trabalhamos_com) {
                    return a.trabalhamos_com ? -1 : 1;
                  }
                  return a.nome_popular.localeCompare(b.nome_popular);
                });
              }

              if (payload.eventType === 'UPDATE') {
                const updatedMadeira = payload.new as Madeira;
                // Verificar se passa pelos filtros
                let shouldInclude = true;
                if (filterOrigem !== 'all' && updatedMadeira.tipo_origem !== filterOrigem) {
                  shouldInclude = false;
                }
                if (debouncedSearch && shouldInclude) {
                  const term = debouncedSearch.toLowerCase();
                  shouldInclude = updatedMadeira.nome_popular.toLowerCase().includes(term) ||
                    updatedMadeira.nome_cientifico.toLowerCase().includes(term);
                }
                
                const filtered = currentData.filter(m => m.id !== updatedMadeira.id);
                if (shouldInclude) {
                  return [...filtered, updatedMadeira].sort((a, b) => {
                    // Primeiro por trabalhamos_com (true primeiro), depois por nome
                    if (a.trabalhamos_com !== b.trabalhamos_com) {
                      return a.trabalhamos_com ? -1 : 1;
                    }
                    return a.nome_popular.localeCompare(b.nome_popular);
                  });
                }
                return filtered;
              }

              if (payload.eventType === 'DELETE') {
                const deletedId = payload.old.id;
                return currentData.filter(m => m.id !== deletedId);
              }

              return currentData;
            }
          );

          // Também atualizar query sem filtros para manter sincronizado
          queryClient.setQueryData<Madeira[]>(
            ['madeiras-all', companyId, '', 'all'],
            (oldData) => {
              const currentData = oldData || [];

              if (payload.eventType === 'INSERT') {
                const newMadeira = payload.new as Madeira;
                // Verificar se já existe para evitar duplicatas
                if (currentData.some(m => m.id === newMadeira.id)) {
                  return currentData;
                }
                return [...currentData, newMadeira].sort((a, b) => {
                  // Primeiro por trabalhamos_com (true primeiro), depois por nome
                  if (a.trabalhamos_com !== b.trabalhamos_com) {
                    return a.trabalhamos_com ? -1 : 1;
                  }
                  return a.nome_popular.localeCompare(b.nome_popular);
                });
              }

              if (payload.eventType === 'UPDATE') {
                const updatedMadeira = payload.new as Madeira;
                return currentData.map(m => m.id === updatedMadeira.id ? updatedMadeira : m)
                  .sort((a, b) => {
                    // Primeiro por trabalhamos_com (true primeiro), depois por nome
                    if (a.trabalhamos_com !== b.trabalhamos_com) {
                      return a.trabalhamos_com ? -1 : 1;
                    }
                    return a.nome_popular.localeCompare(b.nome_popular);
                  });
              }

              if (payload.eventType === 'DELETE') {
                const deletedId = payload.old.id;
                return currentData.filter(m => m.id !== deletedId);
              }

              return currentData;
            }
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [companyId, debouncedSearch, filterOrigem, queryClient]);

  // Mutation para criar/atualizar madeira
  const mutation = useMutation({
    mutationFn: async (data: { nome_popular: string; nome_cientifico: string; tipo_origem: 'nativa' | 'exotica'; mostrar_no_dof: boolean; trabalhamos_com: boolean }) => {
      if (!companyId) throw new Error('Company ID não encontrado');

      if (editingMadeira) {
        // Atualizar
        const { data: updated, error } = await supabase
          .from('mod_estoque_produto_madeira')
          .update({
            nome_popular: data.nome_popular,
            nome_cientifico: data.nome_cientifico,
            tipo_origem: data.tipo_origem,
            mostrar_no_dof: data.mostrar_no_dof,
            trabalhamos_com: data.trabalhamos_com,
            updated_at: new Date().toISOString(),
          })
          .eq('id', editingMadeira.id)
          .eq('hub_company_id', companyId)
          .select()
          .single();

        if (error) {
          console.error('Erro detalhado ao atualizar madeira:', error);
          throw error;
        }

        // Sincronizar com mod_estoque_especies_catalogo se mostrar_no_dof = true
        if (data.mostrar_no_dof && updated) {
          const { data: existingSpecies } = await supabase
            .from('mod_estoque_especies_catalogo')
            .select('id')
            .eq('hub_company_id', companyId)
            .eq('popular_name', data.nome_popular)
            .eq('scientific_name', data.nome_cientifico)
            .maybeSingle();

          if (!existingSpecies) {
            // Criar ou atualizar em mod_estoque_especies_catalogo
            await supabase
              .from('mod_estoque_especies_catalogo')
              .upsert({
                hub_company_id: companyId,
                popular_name: data.nome_popular,
                scientific_name: data.nome_cientifico,
                is_global: false,
              }, {
                onConflict: 'hub_company_id,popular_name,scientific_name',
                ignoreDuplicates: false
              });
          } else if (existingSpecies) {
            // Atualizar existente se necessário
            await supabase
              .from('mod_estoque_especies_catalogo')
              .update({
                popular_name: data.nome_popular,
                scientific_name: data.nome_cientifico,
              })
              .eq('id', existingSpecies.id);
          }
        }
      } else {
        // Criar
        const { data: created, error } = await supabase
          .from('mod_estoque_produto_madeira')
          .insert({
            nome_popular: data.nome_popular,
            nome_cientifico: data.nome_cientifico,
            tipo_origem: data.tipo_origem,
            mostrar_no_dof: data.mostrar_no_dof,
            trabalhamos_com: data.trabalhamos_com,
            hub_company_id: companyId,
          })
          .select()
          .single();

        if (error) {
          console.error('Erro detalhado ao criar madeira:', error);
          throw error;
        }

        // Sincronizar com mod_estoque_especies_catalogo se mostrar_no_dof = true
        if (data.mostrar_no_dof && created) {
          await supabase
            .from('mod_estoque_especies_catalogo')
            .upsert({
              hub_company_id: companyId,
              popular_name: data.nome_popular,
              scientific_name: data.nome_cientifico,
              is_global: false,
            }, {
              onConflict: 'hub_company_id,popular_name,scientific_name',
              ignoreDuplicates: false
            });
        }
      }
    },
    onSuccess: async (data, variables) => {
      // Invalidar queries para garantir atualização imediata
      // O Realtime também vai atualizar, mas isso garante resposta imediata
      await queryClient.invalidateQueries({ queryKey: ['madeiras-all', companyId] });
      await queryClient.refetchQueries({ queryKey: ['madeiras-all', companyId] });
      
      // Preservar posição do scroll
      const scrollY = window.scrollY;
      
      setIsDialogOpen(false);
      resetForm();
      
      // Restaurar scroll após atualização
      requestAnimationFrame(() => {
        window.scrollTo({ top: scrollY, behavior: 'auto' });
      });
      
      toast.success(editingMadeira ? 'Madeira atualizada com sucesso!' : 'Madeira cadastrada com sucesso!');
    },
    onError: (error: any) => {
      console.error('Erro ao salvar madeira:', error);
      toast.error(error.message || 'Erro ao salvar madeira');
    },
  });

  // Mutation para atualização inline (sem sincronização com mod_estoque_especies_catalogo)
  const inlineUpdateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Madeira> }) => {
      if (!companyId) throw new Error('Company ID não encontrado');

      // Atualização otimista: atualizar o cache imediatamente
      queryClient.setQueryData<Madeira[]>(
        ['madeiras-all', companyId, debouncedSearch, filterOrigem],
        (oldData) => {
          if (!oldData) return oldData;
          return oldData.map(m => 
            m.id === id 
              ? { ...m, ...data, updated_at: new Date().toISOString() }
              : m
          ).sort((a, b) => {
            // Ordenar: trabalhamos_com primeiro (true primeiro), depois nome
            if (a.trabalhamos_com !== b.trabalhamos_com) {
              return a.trabalhamos_com ? -1 : 1;
            }
            return a.nome_popular.localeCompare(b.nome_popular);
          });
        }
      );

      const { data: updated, error } = await supabase
        .from('mod_estoque_produto_madeira')
        .update({
          ...data,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .eq('hub_company_id', companyId)
        .select()
        .single();

      if (error) {
        // Reverter atualização otimista em caso de erro
        queryClient.invalidateQueries({ queryKey: ['madeiras-all', companyId] });
        console.error('Erro ao atualizar madeira inline:', error);
        throw error;
      }

      // Atualizar cache com dados do servidor (garantir sincronização)
      queryClient.setQueryData<Madeira[]>(
        ['madeiras-all', companyId, debouncedSearch, filterOrigem],
        (oldData) => {
          if (!oldData) return oldData;
          return oldData.map(m => 
            m.id === id ? updated as Madeira : m
          ).sort((a, b) => {
            // Ordenar: trabalhamos_com primeiro (true primeiro), depois nome
            if (a.trabalhamos_com !== b.trabalhamos_com) {
              return a.trabalhamos_com ? -1 : 1;
            }
            return a.nome_popular.localeCompare(b.nome_popular);
          });
        }
      );

      // Também atualizar query sem filtros
      queryClient.setQueryData<Madeira[]>(
        ['madeiras-all', companyId, '', 'all'],
        (oldData) => {
          if (!oldData) return oldData;
          return oldData.map(m => 
            m.id === id ? updated as Madeira : m
          ).sort((a, b) => {
            if (a.trabalhamos_com !== b.trabalhamos_com) {
              return a.trabalhamos_com ? -1 : 1;
            }
            return a.nome_popular.localeCompare(b.nome_popular);
          });
        }
      );

      return updated;
    },
    onSuccess: () => {
      setEditingInlineId(null);
      setInlineEditData({});
      // Invalidar queries relacionadas para garantir sincronização
      queryClient.invalidateQueries({ queryKey: ['madeiras-nacionais', companyId] });
      queryClient.invalidateQueries({ queryKey: ['madeiras-para-dof', companyId] });
      toast.success('Madeira atualizada com sucesso!');
    },
    onError: (error: any) => {
      console.error('Erro ao atualizar madeira inline:', error);
      // Reverter para dados do servidor
      queryClient.invalidateQueries({ queryKey: ['madeiras-all', companyId] });
      toast.error(error.message || 'Erro ao atualizar madeira');
    },
  });

  // Mutation para deletar madeira
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      if (!companyId) throw new Error('Company ID não encontrado');

      const { error } = await supabase
        .from('mod_estoque_produto_madeira')
        .delete()
        .eq('id', id)
        .eq('hub_company_id', companyId);

      if (error) throw error;
    },
    onSuccess: async (data, variables) => {
      const deletedId = variables; // variables é o id passado para a mutation
      
      // O Realtime vai atualizar automaticamente, mas invalidamos também para garantir resposta imediata
      await queryClient.invalidateQueries({ queryKey: ['madeiras-all', companyId] });
      await queryClient.refetchQueries({ queryKey: ['madeiras-all', companyId] });
      
      // Remover das queries relacionadas também
      queryClient.setQueryData<Madeira[]>(
        ['madeiras-nacionais', companyId],
        (oldData) => oldData?.filter(m => m.id !== deletedId) || []
      );
      queryClient.setQueryData<Madeira[]>(
        ['madeiras-para-dof', companyId],
        (oldData) => oldData?.filter(m => m.id !== deletedId) || []
      );
      
      toast.success('Madeira excluída com sucesso!');
    },
    onError: (error: any) => {
      console.error('Erro ao excluir madeira:', error);
      toast.error(error.message || 'Erro ao excluir madeira');
    },
  });

  const resetForm = () => {
    setNomePopular('');
    setNomeCientifico('');
    setTipoOrigem('nativa');
    setMostrarNoDof(true);
    setTrabalhamosCom(true);
    setEditingMadeira(null);
  };

  const handleEdit = (madeira: Madeira) => {
    setEditingMadeira(madeira);
    setNomePopular(madeira.nome_popular);
    setNomeCientifico(madeira.nome_cientifico);
    setTipoOrigem(madeira.tipo_origem);
    setMostrarNoDof(madeira.mostrar_no_dof);
    setTrabalhamosCom(madeira.trabalhamos_com ?? true);
    setIsDialogOpen(true);
  };

  const handleEditInline = (madeira: Madeira) => {
    setEditingInlineId(madeira.id);
    setInlineEditData({
      nome_popular: madeira.nome_popular,
      nome_cientifico: madeira.nome_cientifico,
      tipo_origem: madeira.tipo_origem,
      mostrar_no_dof: madeira.mostrar_no_dof,
      trabalhamos_com: madeira.trabalhamos_com ?? true,
    });
  };

  const handleCancelInline = () => {
    setEditingInlineId(null);
    setInlineEditData({});
  };

  const handleSaveInline = (id: string) => {
    if (!inlineEditData.nome_popular?.trim() || !inlineEditData.nome_cientifico?.trim()) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }
    inlineUpdateMutation.mutate({ id, data: inlineEditData });
  };

  const handleDelete = (id: string, nome: string) => {
    if (window.confirm(`Tem certeza que deseja excluir a madeira "${nome}"?`)) {
      deleteMutation.mutate(id);
    }
  };

  const handleSubmit = (e?: React.MouseEvent | React.FormEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    
    if (!nomePopular.trim() || !nomeCientifico.trim()) {
      toast.error('Preencha todos os campos obrigatórios');
      return false;
    }

    mutation.mutate({
      nome_popular: nomePopular.trim(),
      nome_cientifico: nomeCientifico.trim(),
      tipo_origem: tipoOrigem,
      mostrar_no_dof: mostrarNoDof,
      trabalhamos_com: trabalhamosCom,
    });
    
    return false;
  };

  const handleDialogOpenChange = (open: boolean) => {
    // Salvar posição do scroll antes de abrir/fechar dialog
    const scrollY = window.scrollY;
    
    setIsDialogOpen(open);
    if (!open) {
      resetForm();
      // Restaurar posição do scroll após fechar
      requestAnimationFrame(() => {
        window.scrollTo({ top: scrollY, behavior: 'auto' });
      });
    }
  };

  const nativaCount = madeiras.filter(m => m.tipo_origem === 'nativa').length;
  const exoticaCount = madeiras.filter(m => m.tipo_origem === 'exotica').length;

  return (
      <div className="space-y-6">
        <div className="flex justify-between items-start gap-4">
          <div className="flex-1">
            <h2 className="text-3xl font-bold flex items-center gap-3 mb-2 text-slate-900 dark:text-slate-100">
              <div className="p-2 rounded-lg bg-gradient-to-br from-emerald-100 to-green-100 dark:from-emerald-900 dark:to-green-900 border border-emerald-200 dark:border-emerald-700">
                <TreePine className="h-6 w-6 text-emerald-700 dark:text-emerald-300" />
              </div>
              Gerenciar Madeiras
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm">
              Cadastre e gerencie madeiras nativas e exóticas. Edite diretamente na tabela ou use o formulário para novos cadastros.
            </p>
          </div>
        <Dialog open={isDialogOpen} onOpenChange={handleDialogOpenChange}>
          <DialogTrigger asChild>
            <Button onClick={() => resetForm()}>
              <Plus className="h-4 w-4 mr-2" />
              Nova Madeira
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingMadeira ? 'Editar Madeira' : 'Nova Madeira'}
              </DialogTitle>
              <DialogDescription>
                Preencha os dados da madeira abaixo
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="nome_popular">Nome Popular *</Label>
                <Input
                  id="nome_popular"
                  placeholder="Ex: Cumaru, Cedrinho, Eucalipto"
                  value={nomePopular}
                  onChange={(e) => setNomePopular(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="nome_cientifico">Nome Científico *</Label>
                <Input
                  id="nome_cientifico"
                  placeholder="Ex: Dipteryx odorata"
                  value={nomeCientifico}
                  onChange={(e) => setNomeCientifico(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tipo_origem">Tipo de Origem *</Label>
                <Select value={tipoOrigem} onValueChange={(value: 'nativa' | 'exotica') => setTipoOrigem(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="nativa">Nativa (Brasileira)</SelectItem>
                    <SelectItem value="exotica">Exótica (Importada)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center justify-between space-x-2">
                <Label htmlFor="mostrar_no_dof" className="flex-1">
                  Mostrar no DOF
                </Label>
                <Switch
                  id="mostrar_no_dof"
                  checked={mostrarNoDof}
                  onCheckedChange={setMostrarNoDof}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Quando ativado, esta madeira aparecerá nas opções de cadastro de DOF
              </p>
              <div className="flex items-center justify-between space-x-2">
                <Label htmlFor="trabalhamos_com" className="flex-1">
                  Trabalhamos com esta madeira
                </Label>
                <Switch
                  id="trabalhamos_com"
                  checked={trabalhamosCom}
                  onCheckedChange={setTrabalhamosCom}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Quando desativado, a madeira aparecerá por último na listagem
              </p>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => handleDialogOpenChange(false)}>
                Cancelar
              </Button>
              <Button 
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleSubmit(e);
                }} 
                disabled={mutation.isPending}
              >
                {mutation.isPending ? 'Salvando...' : editingMadeira ? 'Atualizar' : 'Cadastrar'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filtros e Estatísticas */}
      <Card className="shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Filtros e Estatísticas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label className="text-sm font-medium">Buscar</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Nome popular ou científico..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 h-10"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium">Origem</Label>
              <Select value={filterOrigem} onValueChange={(value: 'all' | 'nativa' | 'exotica') => setFilterOrigem(value)}>
                <SelectTrigger className="h-10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as origens</SelectItem>
                  <SelectItem value="nativa">Nativas</SelectItem>
                  <SelectItem value="exotica">Exóticas</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end gap-4">
              <div className="flex-1 p-4 rounded-lg bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 border border-slate-200 dark:border-slate-700">
                <p className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Total</p>
                <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{madeiras.length}</p>
              </div>
              <div className="flex-1 p-4 rounded-lg bg-gradient-to-br from-emerald-50 to-green-100 dark:from-emerald-950 dark:to-green-900 border border-emerald-200 dark:border-emerald-800">
                <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300 mb-1">Nativas</p>
                <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">{nativaCount}</p>
              </div>
              <div className="flex-1 p-4 rounded-lg bg-gradient-to-br from-blue-50 to-cyan-100 dark:from-blue-950 dark:to-cyan-900 border border-blue-200 dark:border-blue-800">
                <p className="text-xs font-medium text-blue-700 dark:text-blue-300 mb-1">Exóticas</p>
                <p className="text-2xl font-bold text-blue-700 dark:text-blue-300">{exoticaCount}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabela de Madeiras */}
      <Card>
        <CardHeader>
          <CardTitle>Lista de Madeiras</CardTitle>
          <CardDescription>
            {madeiras.length === 0 
              ? 'Nenhuma madeira cadastrada' 
              : `${madeiras.length} madeira(s) cadastrada(s)`
            }
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">Carregando madeiras...</p>
            </div>
          ) : madeiras.length === 0 ? (
            <div className="text-center py-12">
              <TreePine className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Nenhuma madeira cadastrada</h3>
              <p className="text-muted-foreground mb-6">
                Comece cadastrando sua primeira madeira
              </p>
              <Button onClick={() => setIsDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Cadastrar Madeira
              </Button>
            </div>
          ) : (
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-950 shadow-sm">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gradient-to-r from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                    <TableHead className="font-semibold text-slate-900 dark:text-slate-100">Nome Popular</TableHead>
                    <TableHead className="font-semibold text-slate-900 dark:text-slate-100">Nome Científico</TableHead>
                    <TableHead className="font-semibold text-center text-slate-900 dark:text-slate-100">Origem</TableHead>
                    <TableHead className="font-semibold text-center text-slate-900 dark:text-slate-100">Mostrar no DOF</TableHead>
                    <TableHead className="font-semibold text-center text-slate-900 dark:text-slate-100">Trabalhamos com</TableHead>
                    <TableHead className="font-semibold text-slate-900 dark:text-slate-100">Cadastrada em</TableHead>
                    <TableHead className="text-right font-semibold text-slate-900 dark:text-slate-100">Ações</TableHead>
                  </TableRow>
                </TableHeader>
              <TableBody>
                {madeiras.map((madeira) => {
                  const isEditing = editingInlineId === madeira.id;
                  const editData = isEditing ? inlineEditData : null;
                  const isNotWorking = !(madeira.trabalhamos_com ?? true);
                  
                  return (
                    <TableRow 
                      key={madeira.id}
                      className={`
                        transition-all duration-200 border-b border-slate-100 dark:border-slate-800
                        ${isEditing ? 'bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30 border-l-4 border-l-blue-500 dark:border-l-blue-400 shadow-sm' : ''}
                        ${isNotWorking ? 'opacity-70 bg-slate-50/50 dark:bg-slate-900/30' : 'bg-white dark:bg-slate-950'}
                        ${!isEditing && !isNotWorking ? 'hover:bg-slate-50 dark:hover:bg-slate-900/50' : ''}
                      `}
                    >
                      <TableCell className="font-medium py-4">
                        {isEditing ? (
                          <Input
                            value={editData?.nome_popular || ''}
                            onChange={(e) => setInlineEditData({ ...inlineEditData, nome_popular: e.target.value })}
                            className="h-9 font-medium"
                            placeholder="Nome popular"
                          />
                        ) : (
                          <span className="text-foreground">{madeira.nome_popular}</span>
                        )}
                      </TableCell>
                      <TableCell className="py-4">
                        {isEditing ? (
                          <Input
                            value={editData?.nome_cientifico || ''}
                            onChange={(e) => setInlineEditData({ ...inlineEditData, nome_cientifico: e.target.value })}
                            className="h-9 italic"
                            placeholder="Nome científico"
                          />
                        ) : (
                          <span className="text-muted-foreground italic text-sm">{madeira.nome_cientifico}</span>
                        )}
                      </TableCell>
                      <TableCell className="py-4">
                        <div className="flex justify-center">
                          {isEditing ? (
                            <Select
                              value={editData?.tipo_origem || 'nativa'}
                              onValueChange={(value: 'nativa' | 'exotica') => setInlineEditData({ ...inlineEditData, tipo_origem: value })}
                            >
                              <SelectTrigger className="h-9 w-28">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="nativa">Nativa</SelectItem>
                                <SelectItem value="exotica">Exótica</SelectItem>
                              </SelectContent>
                            </Select>
                          ) : (
                            <Badge 
                              variant={madeira.tipo_origem === 'nativa' ? 'default' : 'secondary'}
                              className={`px-3 py-1 font-medium ${
                                madeira.tipo_origem === 'nativa' 
                                  ? 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800' 
                                  : 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-950 dark:text-blue-300 dark:border-blue-800'
                              }`}
                            >
                              {madeira.tipo_origem === 'nativa' ? 'Nativa' : 'Exótica'}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="py-4">
                        <div className="flex justify-center">
                          {isEditing ? (
                            <Switch
                              checked={editData?.mostrar_no_dof ?? false}
                              onCheckedChange={(checked) => setInlineEditData({ ...inlineEditData, mostrar_no_dof: checked })}
                            />
                          ) : (
                            <Badge 
                              variant={madeira.mostrar_no_dof ? 'outline' : 'secondary'}
                              className={`px-3 py-1 font-medium ${
                                madeira.mostrar_no_dof 
                                  ? 'bg-green-50 text-green-700 border-green-300 dark:bg-green-950 dark:text-green-300 dark:border-green-800' 
                                  : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                              }`}
                            >
                              {madeira.mostrar_no_dof ? 'Sim' : 'Não'}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="py-4">
                        <div className="flex justify-center">
                          {isEditing ? (
                            <Switch
                              checked={editData?.trabalhamos_com ?? true}
                              onCheckedChange={(checked) => setInlineEditData({ ...inlineEditData, trabalhamos_com: checked })}
                            />
                          ) : (
                            <Badge 
                              variant={madeira.trabalhamos_com ?? true ? 'default' : 'destructive'}
                              className={`px-3 py-1 font-medium ${
                                madeira.trabalhamos_com ?? true 
                                  ? 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800' 
                                  : 'bg-red-100 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-800'
                              }`}
                            >
                              {madeira.trabalhamos_com ?? true ? 'Sim' : 'Não'}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="py-4">
                        <span className="text-sm text-muted-foreground">
                          {new Date(madeira.created_at).toLocaleDateString('pt-BR', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric'
                          })}
                        </span>
                      </TableCell>
                      <TableCell className="py-4">
                        <div className="flex justify-end gap-1">
                          {isEditing ? (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleSaveInline(madeira.id)}
                                disabled={inlineUpdateMutation.isPending}
                                className="h-8 w-8 p-0 hover:bg-emerald-100 hover:text-emerald-700 dark:hover:bg-emerald-900/30 dark:hover:text-emerald-300 transition-colors"
                                title="Salvar alterações"
                              >
                                <Save className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={handleCancelInline}
                                disabled={inlineUpdateMutation.isPending}
                                className="h-8 w-8 p-0 hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-900/30 dark:hover:text-red-400 transition-colors"
                                title="Cancelar edição"
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </>
                          ) : (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEditInline(madeira)}
                                disabled={editingInlineId !== null}
                                className="h-8 w-8 p-0 hover:bg-blue-100 hover:text-blue-700 dark:hover:bg-blue-900/30 dark:hover:text-blue-300 transition-colors"
                                title="Editar madeira"
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDelete(madeira.id, madeira.nome_popular)}
                                disabled={deleteMutation.isPending || editingInlineId !== null}
                                className="h-8 w-8 p-0 hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-900/30 dark:hover:text-red-400 transition-colors"
                                title="Excluir madeira"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

