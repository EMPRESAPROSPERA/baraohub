/**
 * WhatsApp Contacts List - Lista de Contatos WhatsApp
 */

import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/core/ui/library/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Phone, Mail, MessageSquare, Search, Loader2, User, Calendar, Users, Filter, X, UserPlus, Server } from 'lucide-react';
import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { TABLES } from '@/core/utils/supabase-tables';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { CreateContactFromWhatsAppDialog } from './CreateContactFromWhatsAppDialog';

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
  const { filteredContacts, individualContacts, groupContacts, stats } = useMemo(() => {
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
    
    return {
      filteredContacts: filtered,
      individualContacts: individuals,
      groupContacts: groups,
      stats: statistics
    };
  }, [contacts, searchTerm, filterType, filterStatus]);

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

        {/* Contador de resultados filtrados */}
        {filteredContacts.length < stats.total && (
          <div className="text-sm text-muted-foreground">
            Exibindo {filteredContacts.length} de {stats.total} contatos
          </div>
        )}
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
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Contatos Individuais ({individualContacts.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1">
                {individualContacts.map((contact) => (
                  <div
                    key={contact.id}
                    className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer"
                  >
                    <Avatar className="h-9 w-9">
                      {contact.ev_profile_pic_url && (
                        <AvatarImage 
                          src={contact.ev_profile_pic_url} 
                          alt={contact.ev_push_name || 'Contato'}
                          referrerPolicy="no-referrer"
                        />
                      )}
                      <AvatarFallback className="bg-primary/10">
                        <User className="h-4 w-4 text-primary" />
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {contact.ev_push_name || 'Sem nome'}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {contact.ev_remote_jid?.replace('@s.whatsapp.net', '').replace('@lid', '') || 'N/A'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {contact.last_seen_at && (
                        <div className="text-xs text-muted-foreground hidden sm:block">
                          {format(new Date(contact.last_seen_at), "dd/MM HH:mm", { locale: ptBR })}
                        </div>
                      )}
                      {!contact.is_active && (
                        <Badge variant="outline" className="text-xs">
                          Inativo
                        </Badge>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedContact(contact);
                          setIsCreateDialogOpen(true);
                        }}
                        className="h-8"
                      >
                        <UserPlus className="h-3 w-3 mr-1" />
                        Criar Contato
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Grupos */}
          {groupContacts.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Grupos ({groupContacts.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1">
                {groupContacts.map((contact) => (
                  <div
                    key={contact.id}
                    className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer"
                  >
                    <Avatar className="h-9 w-9">
                      {contact.ev_profile_pic_url && (
                        <AvatarImage 
                          src={contact.ev_profile_pic_url} 
                          alt={contact.ev_push_name || 'Grupo'}
                          referrerPolicy="no-referrer"
                        />
                      )}
                      <AvatarFallback className="bg-purple-100 dark:bg-purple-900/20">
                        <Users className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {contact.ev_push_name || 'Sem nome'}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {contact.ev_remote_jid?.replace('@g.us', '').replace('@lid', '') || 'N/A'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant="outline" className="text-xs">
                        Grupo
                      </Badge>
                      {!contact.is_active && (
                        <Badge variant="outline" className="text-xs">
                          Inativo
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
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

