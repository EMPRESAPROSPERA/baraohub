/**
 * WhatsApp Contacts List - Lista de Contatos WhatsApp
 */

import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/core/ui/library/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Phone, Mail, MessageSquare, Search, Loader2, User, Calendar, Users, Filter, X, UserPlus, Server, ChevronLeft, ChevronRight, Grid3x3, List } from 'lucide-react';
import { useState, useMemo, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { TABLES } from '@/core/utils/supabase-tables';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { CreateContactFromWhatsAppDialog } from './CreateContactFromWhatsAppDialog';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious, PaginationEllipsis } from '@/core/ui/library/pagination';
import { ScrollArea } from '@/core/ui/library/scroll-area';

interface WhatsAppContact {
  id: string;
  ev_id?: string;
  ev_push_name: string;
  ev_remote_jid: string;
  ev_profile_pic_url?: string | null;
  ev_is_group?: boolean | null;
  ev_instance_id?: string | null;
  ev_is_saved?: boolean | null;
  ev_type?: string | null;
  instance_id: string;
  instance_name?: string | null;
  last_seen_at?: string | null;
  tags?: string[] | null;
  ev_created_at: string;
  ev_updated_at: string;
  is_active?: boolean | null;
}

interface WhatsAppInstance {
  id: string;
  instance_name: string;
  is_active: boolean;
  status?: string;
}

export const WhatsAppContactsList = () => {
  const { data: companyScope, isCompanyScopeReady } = useCompanyScope();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'individual' | 'group'>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [selectedInstanceId, setSelectedInstanceId] = useState<string>('all');
  const [selectedContact, setSelectedContact] = useState<WhatsAppContact | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const itemsPerPage = 50;

  // Buscar instâncias WhatsApp disponíveis
  const { data: instances, isLoading: isLoadingInstances } = useQuery({
    queryKey: ['whatsapp-instances-list'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('mod_comercial_atendimento_whatsapp_instances')
        .select('id, instance_name, is_active, status')
        .eq('is_active', true)
        .order('instance_name', { ascending: true });

      if (error) {
        console.error('[WhatsAppContactsList] Erro ao buscar instâncias:', error);
        throw error;
      }

      return (data || []) as WhatsAppInstance[];
    },
    staleTime: 60000, // Cache de 1 minuto
  });

  // Buscar contatos WhatsApp (via VIEW que respeita escopo da instância)
  const { data: contacts, isLoading, error } = useQuery({
    queryKey: ['whatsapp-contacts-with-scope', selectedInstanceId],
    queryFn: async () => {
      console.log('[WhatsAppContactsList] 🔍 Buscando contatos WhatsApp via VIEW', { instanceId: selectedInstanceId });

      // ✅ CORREÇÃO: Buscar todos os registros em lotes (Supabase tem limite padrão de 1000)
      const allContacts: WhatsAppContact[] = [];
      let from = 0;
      const batchSize = 1000;
      let hasMore = true;

      while (hasMore) {
        let batchQuery = supabase
          .from('vw_whatsapp_contacts_with_scope')
          .select('*')
          .order('last_seen_at', { ascending: false, nullsFirst: false })
          .order('ev_created_at', { ascending: false })
          .range(from, from + batchSize - 1);

        // Filtrar por instância se selecionada
        if (selectedInstanceId && selectedInstanceId !== 'all') {
          batchQuery = batchQuery.eq('instance_id', selectedInstanceId);
        }

        const { data, error } = await batchQuery;

        if (error) {
          console.error('[WhatsAppContactsList] ❌ Erro ao buscar contatos:', error);
          throw error;
        }

        if (data && data.length > 0) {
          allContacts.push(...(data as WhatsAppContact[]));
          from += batchSize;
          hasMore = data.length === batchSize;
        } else {
          hasMore = false;
        }
      }

      console.log('[WhatsAppContactsList] ✅ Contatos encontrados:', allContacts.length);
      
      return allContacts;
    },
    staleTime: 30000, // Cache de 30 segundos
    refetchOnWindowFocus: true,
    refetchOnMount: true,
  });

  // Filtrar e organizar contatos
  const { filteredContacts, individualContacts, groupContacts, stats, paginatedIndividuals, paginatedGroups, totalPages } = useMemo(() => {
    const all = contacts || [];
    
    // Aplicar filtros
    const filtered = all.filter(contact => {
      // Filtro de busca
      const matchesSearch = !searchTerm || 
        contact.ev_push_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        contact.ev_remote_jid?.includes(searchTerm.toLowerCase());
      
      // Filtro de tipo
      const matchesType = 
        filterType === 'all' || 
        (filterType === 'individual' && !contact.ev_is_group) ||
        (filterType === 'group' && contact.ev_is_group);
      
      // Filtro de status
      const matchesStatus = 
        filterStatus === 'all' || 
        (filterStatus === 'active' && contact.is_active) ||
        (filterStatus === 'inactive' && !contact.is_active);
      
      return matchesSearch && matchesType && matchesStatus;
    });
    
    // Separar por tipo
    const individuals = filtered
      .filter(c => !c.ev_is_group)
      .sort((a, b) => {
        const nameA = (a.ev_push_name || 'Sem nome').toLowerCase();
        const nameB = (b.ev_push_name || 'Sem nome').toLowerCase();
        return nameA.localeCompare(nameB, 'pt-BR');
      });
    
    const groups = filtered
      .filter(c => c.ev_is_group)
      .sort((a, b) => {
        const nameA = (a.ev_push_name || 'Sem nome').toLowerCase();
        const nameB = (b.ev_push_name || 'Sem nome').toLowerCase();
        return nameA.localeCompare(nameB, 'pt-BR');
      });
    
    // Calcular estatísticas
    const statistics = {
      total: all.length,
      filtered: filtered.length,
      individuals: individuals.length,
      groups: groups.length,
      active: all.filter(c => c.is_active).length,
      inactive: all.filter(c => !c.is_active).length,
    };
    
    // Paginação
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedInd = individuals.slice(startIndex, endIndex);
    const paginatedGrp = groups.slice(startIndex, endIndex);
    const totalPagesCount = Math.max(
      Math.ceil(individuals.length / itemsPerPage),
      Math.ceil(groups.length / itemsPerPage)
    );
    
    return {
      filteredContacts: filtered,
      individualContacts: individuals,
      groupContacts: groups,
      stats: statistics,
      paginatedIndividuals: paginatedInd,
      paginatedGroups: paginatedGrp,
      totalPages: totalPagesCount
    };
  }, [contacts, searchTerm, filterType, filterStatus, currentPage, itemsPerPage]);
  
  // Resetar página quando filtros mudarem
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterType, filterStatus, selectedInstanceId]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <p className="text-muted-foreground">Carregando contatos...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-full">
        <Card className="max-w-md">
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <div className="text-red-500">⚠️</div>
              <p className="font-semibold">Erro ao carregar contatos</p>
              <p className="text-sm text-muted-foreground">
                {error instanceof Error ? error.message : 'Erro desconhecido'}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="h-full overflow-auto p-6">
      {/* Header com estatísticas */}
      <div className="mb-6 space-y-4">
        <div>
          <h2 className="text-2xl font-bold">Contatos WhatsApp</h2>
          <p className="text-muted-foreground">
            {stats.total} {stats.total === 1 ? 'contato' : 'contatos'} no total
          </p>
        </div>

        {/* Estatísticas */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-primary">{stats.total}</div>
              <div className="text-sm text-muted-foreground">Total</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-blue-600">{stats.individuals}</div>
              <div className="text-sm text-muted-foreground">Individuais</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-purple-600">{stats.groups}</div>
              <div className="text-sm text-muted-foreground">Grupos</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-green-600">{stats.active}</div>
              <div className="text-sm text-muted-foreground">Ativos</div>
            </CardContent>
          </Card>
        </div>

        {/* Barra de Busca e Filtros */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome ou número..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-9"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          
          <Select 
            value={selectedInstanceId} 
            onValueChange={(value) => setSelectedInstanceId(value)}
            disabled={isLoadingInstances}
          >
            <SelectTrigger className="w-[220px]">
              <Server className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Instância" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as instâncias</SelectItem>
              {instances?.map((instance) => (
                <SelectItem key={instance.id} value={instance.id}>
                  {instance.instance_name}
                  {instance.status && (
                    <span className="ml-2 text-xs text-muted-foreground">
                      ({instance.status})
                    </span>
                  )}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={filterType} onValueChange={(value: any) => setFilterType(value)}>
            <SelectTrigger className="w-[180px]">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Tipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os tipos</SelectItem>
              <SelectItem value="individual">Individuais</SelectItem>
              <SelectItem value="group">Grupos</SelectItem>
            </SelectContent>
          </Select>
          
          <Select value={filterStatus} onValueChange={(value: any) => setFilterStatus(value)}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="active">✓ Ativos</SelectItem>
              <SelectItem value="inactive">✗ Inativos</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Contador de resultados filtrados e controles de visualização */}
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            {filteredContacts.length < stats.total ? (
              <>Exibindo {filteredContacts.length} de {stats.total} contatos</>
            ) : (
              <>{stats.total} {stats.total === 1 ? 'contato' : 'contatos'} encontrados</>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Visualização:</span>
            <div className="flex items-center gap-1 border rounded-md p-1">
              <Button
                variant={viewMode === 'grid' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('grid')}
                className="h-7 px-2"
              >
                <Grid3x3 className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('list')}
                className="h-7 px-2"
              >
                <List className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Lista de contatos */}
      {filteredContacts.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col items-center justify-center h-64 space-y-4">
              <Phone className="h-12 w-12 text-muted-foreground" />
              <div className="text-center">
                <h3 className="font-semibold text-lg">Nenhum contato encontrado</h3>
                <p className="text-sm text-muted-foreground mt-2">
                  {searchTerm 
                    ? 'Tente ajustar os termos de busca' 
                    : 'Os contatos do WhatsApp aparecerão aqui automaticamente'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Contatos Individuais */}
          {individualContacts.length > 0 && (
            <Card className="overflow-hidden">
              <CardHeader className="bg-gradient-to-r from-blue-50 to-blue-100/50 dark:from-blue-950/30 dark:to-blue-900/20 border-b">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <div className="p-2 rounded-lg bg-blue-500/10 dark:bg-blue-400/20">
                      <User className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div>
                      <div className="font-semibold">Contatos Individuais</div>
                      <div className="text-xs font-normal text-muted-foreground">
                        {individualContacts.length} {individualContacts.length === 1 ? 'contato' : 'contatos'}
                      </div>
                    </div>
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent className="p-4">
                {viewMode === 'grid' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                    {paginatedIndividuals.map((contact) => (
                      <div
                        key={contact.id}
                        className="group relative flex flex-col items-center p-4 border rounded-xl hover:border-primary/50 hover:shadow-md transition-all duration-200 bg-card cursor-pointer"
                        onClick={() => {
                          setSelectedContact(contact);
                          setIsCreateDialogOpen(true);
                        }}
                      >
                        <div className="relative mb-3">
                          <Avatar className="h-16 w-16 ring-2 ring-offset-2 ring-offset-background ring-primary/20 group-hover:ring-primary/40 transition-all">
                            {contact.ev_profile_pic_url && (
                              <AvatarImage 
                                src={contact.ev_profile_pic_url} 
                                alt={contact.ev_push_name || 'Contato'}
                                referrerPolicy="no-referrer"
                              />
                            )}
                            <AvatarFallback className="bg-gradient-to-br from-blue-500 to-blue-600 text-white text-lg font-semibold">
                              {(contact.ev_push_name || '?').charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          {contact.is_active && (
                            <div className="absolute bottom-0 right-0 h-4 w-4 bg-green-500 border-2 border-background rounded-full" />
                          )}
                        </div>
                        <div className="w-full text-center space-y-1">
                          <p className="font-semibold text-sm truncate w-full">
                            {contact.ev_push_name || 'Sem nome'}
                          </p>
                          <p className="text-xs text-muted-foreground truncate w-full">
                            {contact.ev_remote_jid?.replace('@s.whatsapp.net', '').replace('@lid', '') || 'N/A'}
                          </p>
                          {contact.last_seen_at && (
                            <p className="text-xs text-muted-foreground">
                              {format(new Date(contact.last_seen_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                            </p>
                          )}
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedContact(contact);
                            setIsCreateDialogOpen(true);
                          }}
                          className="mt-3 w-full"
                        >
                          <UserPlus className="h-3.5 w-3.5 mr-1.5" />
                          Criar Contato
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <ScrollArea className="h-[600px] pr-4">
                    <div className="space-y-2">
                      {paginatedIndividuals.map((contact) => (
                        <div
                          key={contact.id}
                          className="flex items-center gap-4 p-3 border rounded-lg hover:bg-muted/50 hover:border-primary/30 transition-all cursor-pointer group"
                          onClick={() => {
                            setSelectedContact(contact);
                            setIsCreateDialogOpen(true);
                          }}
                        >
                          <Avatar className="h-12 w-12 ring-2 ring-offset-2 ring-offset-background ring-primary/10 group-hover:ring-primary/30 transition-all">
                            {contact.ev_profile_pic_url && (
                              <AvatarImage 
                                src={contact.ev_profile_pic_url} 
                                alt={contact.ev_push_name || 'Contato'}
                                referrerPolicy="no-referrer"
                              />
                            )}
                            <AvatarFallback className="bg-gradient-to-br from-blue-500 to-blue-600 text-white">
                              {(contact.ev_push_name || '?').charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="font-semibold text-sm truncate">
                                {contact.ev_push_name || 'Sem nome'}
                              </p>
                              {contact.is_active && (
                                <div className="h-2 w-2 bg-green-500 rounded-full flex-shrink-0" />
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground truncate">
                              {contact.ev_remote_jid?.replace('@s.whatsapp.net', '').replace('@lid', '') || 'N/A'}
                            </p>
                            {contact.last_seen_at && (
                              <p className="text-xs text-muted-foreground mt-0.5">
                                Última vez: {format(new Date(contact.last_seen_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                              </p>
                            )}
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedContact(contact);
                              setIsCreateDialogOpen(true);
                            }}
                            className="shrink-0"
                          >
                            <UserPlus className="h-3.5 w-3.5 mr-1.5" />
                            Criar
                          </Button>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>
          )}

          {/* Grupos */}
          {groupContacts.length > 0 && (
            <Card className="overflow-hidden">
              <CardHeader className="bg-gradient-to-r from-purple-50 to-purple-100/50 dark:from-purple-950/30 dark:to-purple-900/20 border-b">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <div className="p-2 rounded-lg bg-purple-500/10 dark:bg-purple-400/20">
                      <Users className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                    </div>
                    <div>
                      <div className="font-semibold">Grupos</div>
                      <div className="text-xs font-normal text-muted-foreground">
                        {groupContacts.length} {groupContacts.length === 1 ? 'grupo' : 'grupos'}
                      </div>
                    </div>
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent className="p-4">
                {viewMode === 'grid' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                    {paginatedGroups.map((contact) => (
                      <div
                        key={contact.id}
                        className="group relative flex flex-col items-center p-4 border rounded-xl hover:border-purple-500/50 hover:shadow-md transition-all duration-200 bg-card cursor-pointer"
                      >
                        <div className="relative mb-3">
                          <Avatar className="h-16 w-16 ring-2 ring-offset-2 ring-offset-background ring-purple-500/20 group-hover:ring-purple-500/40 transition-all">
                            {contact.ev_profile_pic_url && (
                              <AvatarImage 
                                src={contact.ev_profile_pic_url} 
                                alt={contact.ev_push_name || 'Grupo'}
                                referrerPolicy="no-referrer"
                              />
                            )}
                            <AvatarFallback className="bg-gradient-to-br from-purple-500 to-purple-600 text-white text-lg font-semibold">
                              <Users className="h-8 w-8" />
                            </AvatarFallback>
                          </Avatar>
                          {contact.is_active && (
                            <div className="absolute bottom-0 right-0 h-4 w-4 bg-green-500 border-2 border-background rounded-full" />
                          )}
                        </div>
                        <div className="w-full text-center space-y-1">
                          <p className="font-semibold text-sm truncate w-full">
                            {contact.ev_push_name || 'Sem nome'}
                          </p>
                          <p className="text-xs text-muted-foreground truncate w-full">
                            {contact.ev_remote_jid?.replace('@g.us', '').replace('@lid', '') || 'N/A'}
                          </p>
                          <Badge variant="outline" className="text-xs mt-1">
                            Grupo
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <ScrollArea className="h-[400px] pr-4">
                    <div className="space-y-2">
                      {paginatedGroups.map((contact) => (
                        <div
                          key={contact.id}
                          className="flex items-center gap-4 p-3 border rounded-lg hover:bg-muted/50 hover:border-purple-500/30 transition-all cursor-pointer group"
                        >
                          <Avatar className="h-12 w-12 ring-2 ring-offset-2 ring-offset-background ring-purple-500/10 group-hover:ring-purple-500/30 transition-all">
                            {contact.ev_profile_pic_url && (
                              <AvatarImage 
                                src={contact.ev_profile_pic_url} 
                                alt={contact.ev_push_name || 'Grupo'}
                                referrerPolicy="no-referrer"
                              />
                            )}
                            <AvatarFallback className="bg-gradient-to-br from-purple-500 to-purple-600 text-white">
                              <Users className="h-6 w-6" />
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="font-semibold text-sm truncate">
                                {contact.ev_push_name || 'Sem nome'}
                              </p>
                              {contact.is_active && (
                                <div className="h-2 w-2 bg-green-500 rounded-full flex-shrink-0" />
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground truncate">
                              {contact.ev_remote_jid?.replace('@g.us', '').replace('@lid', '') || 'N/A'}
                            </p>
                          </div>
                          <Badge variant="outline" className="shrink-0">
                            Grupo
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>
          )}
          
          {/* Paginação */}
          {totalPages > 1 && (
            <div className="flex justify-center pt-4">
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                      className="gap-1"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      <span>Anterior</span>
                    </Button>
                  </PaginationItem>
                  
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }
                    
                    return (
                      <PaginationItem key={pageNum}>
                        <Button
                          variant={currentPage === pageNum ? 'default' : 'ghost'}
                          size="sm"
                          onClick={() => setCurrentPage(pageNum)}
                          className="h-9 w-9 p-0"
                        >
                          {pageNum}
                        </Button>
                      </PaginationItem>
                    );
                  })}
                  
                  {totalPages > 5 && currentPage < totalPages - 2 && (
                    <PaginationItem>
                      <PaginationEllipsis />
                    </PaginationItem>
                  )}
                  
                  {totalPages > 5 && (
                    <PaginationItem>
                      <Button
                        variant={currentPage === totalPages ? 'default' : 'ghost'}
                        size="sm"
                        onClick={() => setCurrentPage(totalPages)}
                        className="h-9 w-9 p-0"
                      >
                        {totalPages}
                      </Button>
                    </PaginationItem>
                  )}
                  
                  <PaginationItem>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      disabled={currentPage === totalPages}
                      className="gap-1"
                    >
                      <span>Próxima</span>
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
          
          {/* Info de paginação */}
          {totalPages > 1 && (
            <div className="text-center text-sm text-muted-foreground">
              Página {currentPage} de {totalPages} • {itemsPerPage} contatos por página
            </div>
          )}

          {/* Se não há contatos após filtros */}
          {individualContacts.length === 0 && groupContacts.length === 0 && contacts && contacts.length > 0 && (
            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-col items-center justify-center py-8 space-y-4">
                  <Filter className="h-12 w-12 text-muted-foreground opacity-50" />
                  <div className="text-center">
                    <h3 className="font-semibold text-lg">Nenhum contato encontrado</h3>
                    <p className="text-sm text-muted-foreground mt-2">
                      Tente ajustar os filtros ou termo de busca
                    </p>
                  </div>
                  <Button variant="outline" onClick={() => {
                    setSearchTerm('');
                    setFilterType('all');
                    setFilterStatus('all');
                  }}>
                    Limpar Filtros
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Nenhum contato no banco */}
      {filteredContacts.length === 0 && (!contacts || contacts.length === 0) && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col items-center justify-center h-64 space-y-4">
              <Phone className="h-12 w-12 text-muted-foreground" />
              <div className="text-center">
                <h3 className="font-semibold text-lg">Nenhum contato encontrado</h3>
                <p className="text-sm text-muted-foreground mt-2">
                  Os contatos do WhatsApp aparecerão aqui automaticamente
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Dialog para criar contato comercial */}
      <CreateContactFromWhatsAppDialog
        open={isCreateDialogOpen}
        onOpenChange={(open) => {
          setIsCreateDialogOpen(open);
          if (!open) {
            setSelectedContact(null);
          }
        }}
        whatsappContact={selectedContact}
      />
    </div>
  );
};

export default WhatsAppContactsList;

