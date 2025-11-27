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
import { Plus, Pencil, Trash2, TreePine, Search } from 'lucide-react';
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
  const [searchTerm, setSearchTerm] = useState('');
  const [filterOrigem, setFilterOrigem] = useState<'all' | 'nativa' | 'exotica'>('all');
  const debouncedSearch = useDebounce(searchTerm, 300);

  // Form state
  const [nomePopular, setNomePopular] = useState('');
  const [nomeCientifico, setNomeCientifico] = useState('');
  const [tipoOrigem, setTipoOrigem] = useState<'nativa' | 'exotica'>('nativa');
  const [mostrarNoDof, setMostrarNoDof] = useState(true);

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

      const { data, error } = await query.order('nome_popular');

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
              if (!oldData) return oldData;

              if (payload.eventType === 'INSERT') {
                const newMadeira = payload.new as Madeira;
                // Aplicar filtros
                if (filterOrigem !== 'all' && newMadeira.tipo_origem !== filterOrigem) {
                  return oldData;
                }
                if (debouncedSearch) {
                  const term = debouncedSearch.toLowerCase();
                  const matches = newMadeira.nome_popular.toLowerCase().includes(term) ||
                    newMadeira.nome_cientifico.toLowerCase().includes(term);
                  if (!matches) return oldData;
                }
                // Adicionar nova madeira e ordenar
                return [...oldData, newMadeira].sort((a, b) => 
                  a.nome_popular.localeCompare(b.nome_popular)
                );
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
                
                const filtered = oldData.filter(m => m.id !== updatedMadeira.id);
                if (shouldInclude) {
                  return [...filtered, updatedMadeira].sort((a, b) => 
                    a.nome_popular.localeCompare(b.nome_popular)
                  );
                }
                return filtered;
              }

              if (payload.eventType === 'DELETE') {
                const deletedId = payload.old.id;
                return oldData.filter(m => m.id !== deletedId);
              }

              return oldData;
            }
          );

          // Também atualizar query sem filtros para manter sincronizado
          queryClient.setQueryData<Madeira[]>(
            ['madeiras-all', companyId, '', 'all'],
            (oldData) => {
              if (!oldData) return oldData;

              if (payload.eventType === 'INSERT') {
                const newMadeira = payload.new as Madeira;
                return [...oldData, newMadeira].sort((a, b) => 
                  a.nome_popular.localeCompare(b.nome_popular)
                );
              }

              if (payload.eventType === 'UPDATE') {
                const updatedMadeira = payload.new as Madeira;
                return oldData.map(m => m.id === updatedMadeira.id ? updatedMadeira : m)
                  .sort((a, b) => a.nome_popular.localeCompare(b.nome_popular));
              }

              if (payload.eventType === 'DELETE') {
                const deletedId = payload.old.id;
                return oldData.filter(m => m.id !== deletedId);
              }

              return oldData;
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
    mutationFn: async (data: { nome_popular: string; nome_cientifico: string; tipo_origem: 'nativa' | 'exotica'; mostrar_no_dof: boolean }) => {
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

        // Sincronizar com species_catalog se mostrar_no_dof = true
        if (data.mostrar_no_dof && updated) {
          const { data: existingSpecies } = await supabase
            .from('species_catalog')
            .select('id')
            .eq('hub_company_id', companyId)
            .eq('popular_name', data.nome_popular)
            .eq('scientific_name', data.nome_cientifico)
            .maybeSingle();

          if (!existingSpecies) {
            // Criar ou atualizar em species_catalog
            await supabase
              .from('species_catalog')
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
              .from('species_catalog')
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
            hub_company_id: companyId,
          })
          .select()
          .single();

        if (error) {
          console.error('Erro detalhado ao criar madeira:', error);
          throw error;
        }

        // Sincronizar com species_catalog se mostrar_no_dof = true
        if (data.mostrar_no_dof && created) {
          await supabase
            .from('species_catalog')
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
      // O Realtime vai atualizar a query principal automaticamente
      // Não fazer nenhuma atualização manual aqui para evitar re-render
      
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
    onSuccess: () => {
      // O Realtime vai atualizar automaticamente, apenas remover das queries relacionadas
      queryClient.setQueryData<Madeira[]>(
        ['madeiras-nacionais', companyId],
        (oldData) => oldData?.filter(m => m.id !== id) || []
      );
      queryClient.setQueryData<Madeira[]>(
        ['madeiras-para-dof', companyId],
        (oldData) => oldData?.filter(m => m.id !== id) || []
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
    setEditingMadeira(null);
  };

  const handleEdit = (madeira: Madeira) => {
    setEditingMadeira(madeira);
    setNomePopular(madeira.nome_popular);
    setNomeCientifico(madeira.nome_cientifico);
    setTipoOrigem(madeira.tipo_origem);
    setMostrarNoDof(madeira.mostrar_no_dof);
    setIsDialogOpen(true);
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
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <TreePine className="h-6 w-6" />
            Gerenciar Madeiras
          </h2>
          <p className="text-muted-foreground">
            Cadastre e gerencie madeiras nativas e exóticas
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
      <Card>
        <CardHeader>
          <CardTitle>Filtros</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Buscar</Label>
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Nome popular ou científico..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Origem</Label>
              <Select value={filterOrigem} onValueChange={(value: 'all' | 'nativa' | 'exotica') => setFilterOrigem(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  <SelectItem value="nativa">Nativas</SelectItem>
                  <SelectItem value="exotica">Exóticas</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Total</p>
                <p className="text-2xl font-bold">{madeiras.length}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Nativas</p>
                <p className="text-2xl font-bold text-green-600">{nativaCount}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Exóticas</p>
                <p className="text-2xl font-bold text-blue-600">{exoticaCount}</p>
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
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome Popular</TableHead>
                  <TableHead>Nome Científico</TableHead>
                  <TableHead>Origem</TableHead>
                  <TableHead>Mostrar no DOF</TableHead>
                  <TableHead>Cadastrada em</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {madeiras.map((madeira) => (
                  <TableRow key={madeira.id}>
                    <TableCell className="font-medium">{madeira.nome_popular}</TableCell>
                    <TableCell className="text-muted-foreground italic">
                      {madeira.nome_cientifico}
                    </TableCell>
                    <TableCell>
                      <Badge variant={madeira.tipo_origem === 'nativa' ? 'default' : 'secondary'}>
                        {madeira.tipo_origem === 'nativa' ? 'Nativa' : 'Exótica'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={madeira.mostrar_no_dof ? 'outline' : 'secondary'}>
                        {madeira.mostrar_no_dof ? 'Sim' : 'Não'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {new Date(madeira.created_at).toLocaleDateString('pt-BR')}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(madeira)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(madeira.id, madeira.nome_popular)}
                          disabled={deleteMutation.isPending}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

