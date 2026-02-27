/**
 * Leads List - Lista de Leads Comerciais
 */

import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/core/ui/library/avatar";
import { Calendar, DollarSign, FileSpreadsheet, Filter, Loader2, Mail, Phone, Plus, Search, Tag, User, UserPlus, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { type Contact, type ContactStatus, useContactStats, useContacts } from '@/modules/comercial/_base/hooks';
import { CreateLeadDialog } from './CreateLeadDialog';
import { ImportLeadsDialog } from './ImportLeadsDialog';

// Usar tipo Contact do módulo base
type Lead = Contact;

const STATUS_LABELS: Record<ContactStatus, { label: string; color: string }> = {
  prospect: { label: 'Prospect', color: 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-300' },
  lead: { label: 'Lead', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' },
  qualified: { label: 'Qualificado', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300' },
  opportunity: { label: 'Oportunidade', color: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300' },
  proposal: { label: 'Proposta', color: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-300' },
  negotiation: { label: 'Negociação', color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300' },
  customer: { label: 'Cliente', color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' },
  lost: { label: 'Perdido', color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' },
  inactive: { label: 'Inativo', color: 'bg-slate-100 text-slate-700 dark:bg-slate-900/30 dark:text-slate-300' },
};

export const LeadsList = () => {
  const { data: companyScope } = useCompanyScope();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<ContactStatus | 'all'>('all');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);

  // Buscar contatos usando hook unificado
  const { data: contacts, isLoading, error } = useContacts({
    search: searchTerm || undefined,
    status: filterStatus !== 'all' ? filterStatus : undefined,
  });

  // Buscar estatísticas
  const { data: contactStats } = useContactStats();

  // Filtrar leads (já vem filtrado do hook, mas podemos aplicar filtros adicionais)
  const { filteredLeads, stats } = useMemo(() => {
    const all = contacts || [];
    
    const filtered = all.filter(contact => {
      // Filtro de busca (já aplicado no hook, mas manter para compatibilidade)
      const matchesSearch = !searchTerm || 
        contact.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        contact.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        contact.phone?.includes(searchTerm);
      
      // Filtro de status (já aplicado no hook, mas manter para compatibilidade)
      const matchesStatus = filterStatus === 'all' || contact.status === filterStatus;
      
      return matchesSearch && matchesStatus;
    });
    
    // Estatísticas (usar do hook se disponível, senão calcular)
    const statistics = contactStats || {
      total: all.length,
      prospect: all.filter(l => l.status === 'prospect').length,
      lead: all.filter(l => l.status === 'lead').length,
      qualified: all.filter(l => l.status === 'qualified').length,
      opportunity: all.filter(l => l.status === 'opportunity').length,
      proposal: all.filter(l => l.status === 'proposal').length,
      negotiation: all.filter(l => l.status === 'negotiation').length,
      customer: all.filter(l => l.status === 'customer').length,
      lost: all.filter(l => l.status === 'lost').length,
      inactive: all.filter(l => l.status === 'inactive').length,
    };
    
    return { filteredLeads: filtered, stats: statistics };
  }, [contacts, searchTerm, filterStatus, contactStats]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <p className="text-muted-foreground">Carregando leads...</p>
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
              <p className="font-semibold">Erro ao carregar leads</p>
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
      {/* Header */}
      <div className="mb-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Leads Comerciais</h2>
            <p className="text-muted-foreground">
              {stats.total} {stats.total === 1 ? 'lead' : 'leads'} no total
            </p>
          </div>
          
          {/* Botões de ação */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setIsImportDialogOpen(true)}
            >
              <FileSpreadsheet className="h-4 w-4 mr-2" />
              Importar Planilha
            </Button>
            <Button onClick={() => setIsCreateDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Novo Lead
            </Button>
          </div>
        </div>

        {/* Estatísticas */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-primary">{stats.total}</div>
              <div className="text-sm text-muted-foreground">Total</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-blue-600">{stats.lead + stats.prospect}</div>
              <div className="text-sm text-muted-foreground">Leads</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-purple-600">{stats.qualified}</div>
              <div className="text-sm text-muted-foreground">Qualificados</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-orange-600">{stats.negotiation + stats.proposal}</div>
              <div className="text-sm text-muted-foreground">Em Negociação</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-green-600">{stats.customer}</div>
              <div className="text-sm text-muted-foreground">Clientes</div>
            </CardContent>
          </Card>
        </div>

        {/* Barra de Busca e Filtros */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome, email ou telefone..."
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
          
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-[180px]">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os status</SelectItem>
              <SelectItem value="prospect">🆕 Prospect</SelectItem>
              <SelectItem value="lead">📞 Lead</SelectItem>
              <SelectItem value="qualified">⭐ Qualificado</SelectItem>
              <SelectItem value="opportunity">💼 Oportunidade</SelectItem>
              <SelectItem value="proposal">📄 Proposta</SelectItem>
              <SelectItem value="negotiation">🤝 Negociação</SelectItem>
              <SelectItem value="customer">✅ Cliente</SelectItem>
              <SelectItem value="lost">❌ Perdido</SelectItem>
              <SelectItem value="inactive">⏸️ Inativo</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Contador de resultados filtrados */}
        {filteredLeads.length < stats.total && (
          <div className="text-sm text-muted-foreground">
            Exibindo {filteredLeads.length} de {stats.total} leads
          </div>
        )}
      </div>

      {/* Lista de leads */}
      {filteredLeads.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col items-center justify-center h-64 space-y-4">
              <UserPlus className="h-12 w-12 text-muted-foreground" />
              <div className="text-center">
                <h3 className="font-semibold text-lg">Nenhum lead encontrado</h3>
                <p className="text-sm text-muted-foreground mt-2">
                  {searchTerm || filterStatus !== 'all'
                    ? 'Tente ajustar os filtros ou termo de busca' 
                    : 'Os leads aparecerão aqui automaticamente'}
                </p>
              </div>
              {(searchTerm || filterStatus !== 'all') && (
                <Button variant="outline" onClick={() => {
                  setSearchTerm('');
                  setFilterStatus('all');
                }}>
                  Limpar Filtros
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <UserPlus className="h-5 w-5" />
              Leads ({filteredLeads.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            {filteredLeads.map((lead) => {
              const statusInfo = STATUS_LABELS[lead.status as ContactStatus] || { label: lead.status, color: 'bg-gray-100 text-gray-700' };
              
              return (
                <div
                  key={lead.id}
                  className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer"
                >
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-primary/10">
                      <User className="h-5 w-5 text-primary" />
                    </AvatarFallback>
                  </Avatar>
                  
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium truncate">
                        {lead.name}
                      </p>
                      <Badge className={`text-xs ${statusInfo.color}`}>
                        {statusInfo.label}
                      </Badge>
                    </div>
                    
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      {lead.phone && (
                        <span className="flex items-center gap-1">
                          <Phone className="h-3 w-3" />
                          {lead.phone}
                        </span>
                      )}
                      {lead.email && (
                        <span className="flex items-center gap-1 truncate">
                          <Mail className="h-3 w-3" />
                          {lead.email}
                        </span>
                      )}
                    </div>
                    
                    {(lead.interest || lead.budget_range) && (
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        {lead.interest && (
                          <span className="flex items-center gap-1">
                            <Tag className="h-3 w-3" />
                            {lead.interest}
                          </span>
                        )}
                        {lead.budget_range && (
                          <span className="flex items-center gap-1">
                            <DollarSign className="h-3 w-3" />
                            {lead.budget_range}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    {lead.source && (
                      <Badge variant="outline" className="text-xs">
                        {lead.source}
                      </Badge>
                    )}
                    <div className="text-xs text-muted-foreground">
                      {format(new Date(lead.created_at), "dd/MM/yy", { locale: ptBR })}
                    </div>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* Dialogs */}
      <CreateLeadDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
      />
      <ImportLeadsDialog
        open={isImportDialogOpen}
        onOpenChange={setIsImportDialogOpen}
      />
    </div>
  );
};

export default LeadsList;

