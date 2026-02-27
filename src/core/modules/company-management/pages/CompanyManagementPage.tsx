import React, { useState } from 'react';
import { Building2, Edit, Factory, Globe2, Network, Paintbrush, Plus, Trash2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Skeleton } from "@/core/ui/library/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { useHubOrganization, useHubScopeSets } from '../hooks/useHubOrganization';
import { EditGroupModal } from '../components/EditGroupModal';
import { AddGroupModal } from '../components/AddGroupModal';
import { AddCompanyModal } from '../components/AddCompanyModal';
import { AddUnitModal } from '../components/AddUnitModal';
import { EditCompanyModal } from '../components/EditCompanyModal';
import { EditUnitModal } from '../components/EditUnitModal';
import { DeleteConfirmDialog } from '../components/DeleteConfirmDialog';
import { ManageCompanyTypesModal } from '../components/ManageCompanyTypesModal';
import { CompanyThemeModal } from '../components/CompanyThemeModal';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/core/lib/supabase';
import { toast } from 'sonner';

function ScopeSetList({ groupId }: { groupId?: string }) {
  const { data: scopeSets, isLoading } = useHubScopeSets(groupId);

  if (!groupId) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="space-y-2">
        {[1, 2].map((i) => (
          <Skeleton key={i} className="h-12 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  if (!scopeSets || scopeSets.length === 0) {
    return (
      <div className="text-center py-8">
        <Network className="h-12 w-12 mx-auto text-slate-300 dark:text-slate-700 mb-3" />
        <p className="text-sm text-slate-500 dark:text-slate-500">
          Nenhum conjunto de escopo encontrado
        </p>
        <p className="text-xs text-slate-400 dark:text-slate-600 mt-1">
          Crie novos escopos para controlar compartilhamento de dados
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {scopeSets.map((set) => (
        <div
          key={set.id}
          className="group flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-gradient-to-r from-white to-slate-50/50 dark:from-slate-900/50 dark:to-slate-950/30 px-5 py-4 hover:shadow-md hover:border-teal-300 dark:hover:border-teal-700 transition-all duration-200"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-teal-100 dark:bg-teal-950/50">
              <Network className="h-4 w-4 text-teal-600 dark:text-teal-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-slate-900 dark:text-white">{set.name}</span>
                {set.is_default && (
                  <Badge className="text-xs bg-teal-500/10 text-teal-700 dark:bg-teal-500/20 dark:text-teal-400 border border-teal-500/20">
                    Padrão
                  </Badge>
                )}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                {set.code || '—'} • {set.scope_kind}
              </p>
            </div>
          </div>
          {set.allow_hybrid && (
            <Badge variant="outline" className="text-xs border-teal-200 dark:border-teal-800">
              Híbrido
            </Badge>
          )}
        </div>
      ))}
    </div>
  );
}

const CompanyManagementPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { data: orgGroups, isLoading } = useHubOrganization();
  
  // Seleção de grupo ativo (permite múltiplos grupos)
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const activeGroup = orgGroups?.find(g => g.id === activeGroupId) || orgGroups?.[0];
  const companies = activeGroup?.hub_companies || [];
  const units = companies.flatMap((company) => company.hub_business_units || []);

  // Auto-selecionar primeiro grupo quando carregar
  React.useEffect(() => {
    if (orgGroups && orgGroups.length > 0 && !activeGroupId) {
      setActiveGroupId(orgGroups[0].id);
    }
  }, [orgGroups, activeGroupId]);

  // Estados dos modais - GRUPO
  const [isEditGroupOpen, setIsEditGroupOpen] = useState(false);
  const [isAddGroupOpen, setIsAddGroupOpen] = useState(false);
  
  // Estado para gerenciar tipos de empresa
  const [isManageTypesOpen, setIsManageTypesOpen] = useState(false);
  
  // Estados dos modais - EMPRESA
  const [isAddCompanyOpen, setIsAddCompanyOpen] = useState(false);
  const [isEditCompanyOpen, setIsEditCompanyOpen] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState<unknown>(null);
  const [isCompanyThemeOpen, setIsCompanyThemeOpen] = useState(false);
  const [selectedCompanyForTheme, setSelectedCompanyForTheme] = useState<{ id: string; name: string } | null>(null);
  
  // Estados dos modais - UNIDADE
  const [isAddUnitOpen, setIsAddUnitOpen] = useState(false);
  const [isEditUnitOpen, setIsEditUnitOpen] = useState(false);
  const [selectedUnit, setSelectedUnit] = useState<unknown>(null);
  const [selectedCompanyForUnit, setSelectedCompanyForUnit] = useState<{ id: string; name: string } | null>(null);
  
  // Estados do dialog de delete
  const [deleteDialog, setDeleteDialog] = useState<{
    isOpen: boolean;
    type: 'company' | 'unit' | null;
    id: string | null;
    name: string;
  }>({
    isOpen: false,
    type: null,
    id: null,
    name: ''
  });

  // Callback de sucesso (refetch)
  const handleSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ['hub-org-structure'] });
  };

  // Delete functions
  const handleDeleteCompany = async () => {
    if (!deleteDialog.id) return;
    
    try {
      const { error } = await supabase
        .from('vw_core_hub_companies')
        .delete()
        .eq('id', deleteDialog.id);

      if (error) throw error;

      toast.success('Empresa deletada com sucesso!');
      handleSuccess();
    } catch (error: unknown) {
      console.error('Erro ao deletar empresa:', error);
      toast.error(error.message || 'Erro ao deletar empresa');
    } finally {
      setDeleteDialog({ isOpen: false, type: null, id: null, name: '' });
    }
  };

  const handleDeleteUnit = async () => {
    if (!deleteDialog.id) return;
    
    try {
      const { error } = await supabase
        .from('core_hub_business_units')
        .delete()
        .eq('id', deleteDialog.id);

      if (error) throw error;

      toast.success('Unidade deletada com sucesso!');
      handleSuccess();
    } catch (error: unknown) {
      console.error('Erro ao deletar unidade:', error);
      toast.error(error.message || 'Erro ao deletar unidade');
    } finally {
      setDeleteDialog({ isOpen: false, type: null, id: null, name: '' });
    }
  };

  const handleDeleteConfirm = () => {
    if (deleteDialog.type === 'company') {
      handleDeleteCompany();
    } else if (deleteDialog.type === 'unit') {
      handleDeleteUnit();
    }
  };

  // Debug: Verificar dados carregados
  console.log('🏢 [CompanyManagement] Loading:', isLoading);
  console.log('🏢 [CompanyManagement] orgGroups:', orgGroups?.length || 0);
  console.log('🏢 [CompanyManagement] activeGroup:', activeGroup);
  console.log('🏢 [CompanyManagement] companies:', companies.length);
  console.log('🏢 [CompanyManagement] units:', units.length);

  return (
    <div className="h-[calc(100vh-6rem)] bg-gradient-to-br from-slate-50 via-white to-blue-50/30 dark:from-slate-950 dark:via-slate-900 dark:to-blue-950/20 mx-4 mb-2 rounded-3xl overflow-hidden flex flex-col shadow-2xl border border-slate-200/60 dark:border-slate-800/60 backdrop-blur-sm">
      {/* Header Premium */}
      <div className="flex-shrink-0 px-8 py-6 border-b border-slate-200/60 dark:border-slate-800/60 bg-gradient-to-r from-emerald-50/80 via-white to-sky-50/80 dark:from-emerald-950/30 dark:via-slate-900 dark:to-sky-950/30">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-gradient-to-br from-emerald-500 to-sky-500 text-white shadow-lg">
                <Building2 className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-emerald-600 via-teal-600 to-sky-600 bg-clip-text text-transparent">
                  Gestão Multi-Tenant
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Holdings, empresas e unidades operacionais
                </p>
              </div>
            </div>
          </div>
          <div className="flex gap-2 flex-wrap justify-end">
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => setIsManageTypesOpen(true)}
              className="gap-2 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Factory className="h-4 w-4" />
              <span className="hidden sm:inline">Tipos</span>
            </Button>
            <Button 
              onClick={() => setIsAddGroupOpen(true)}
              className="gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-md"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Novo Grupo</span>
            </Button>
            <Button 
              onClick={() => setIsAddCompanyOpen(true)}
              disabled={!activeGroup}
              className="gap-2 bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700 text-white shadow-md disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Nova Empresa</span>
            </Button>
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-auto p-6 space-y-6">
        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="border border-border/50">
                <CardContent className="p-6">
                  <Skeleton className="h-5 w-1/2 mb-4" />
                  <Skeleton className="h-3 w-full mb-2" />
                  <Skeleton className="h-3 w-3/4" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : !orgGroups || orgGroups.length === 0 ? (
          <Card className="border-2 border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <Building2 className="h-20 w-20 text-muted-foreground mb-4" />
              <h3 className="text-xl font-bold mb-2">Estrutura Multi-Tenant Não Configurada</h3>
              <p className="text-sm text-muted-foreground text-center max-w-md mb-6">
                Nenhum grupo econômico encontrado. Execute as migrations do sistema Hub Multi-Tenancy ou rode os seeds para criar a estrutura básica.
              </p>
              <div className="flex gap-3">
                <Button variant="outline" onClick={() => window.location.href = '/configuracoes/instalacao'}>
                  Ir para Instalação
                </Button>
                <Button onClick={() => alert('Feature em desenvolvimento: Criar grupo manualmente')}>
                  <Plus className="h-4 w-4 mr-2" />
                  Criar Grupo Manualmente
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Seletor de Grupos Premium (se houver múltiplos) */}
            {orgGroups && orgGroups.length > 1 && (
              <div className="bg-white dark:bg-slate-900/50 rounded-2xl p-2 border border-slate-200 dark:border-slate-800 shadow-sm">
                <Tabs value={activeGroupId || ''} onValueChange={setActiveGroupId} className="w-full">
                  <TabsList className="grid w-full bg-slate-100 dark:bg-slate-800/50 p-1 rounded-xl" style={{ gridTemplateColumns: `repeat(${orgGroups.length}, 1fr)` }}>
                    {orgGroups.map((group) => (
                      <TabsTrigger 
                        key={group.id} 
                        value={group.id} 
                        className="gap-2 data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:shadow-md transition-all duration-200 rounded-lg"
                      >
                        <Globe2 className="h-4 w-4" />
                        <span className="font-medium">{group.name}</span>
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </Tabs>
              </div>
            )}

            {/* Cards de Estatísticas Premium */}
            <div className="grid gap-5 md:grid-cols-3">
              {/* Card Grupo Econômico */}
              <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-emerald-50/30 dark:from-slate-900 dark:to-emerald-950/20 hover:shadow-xl transition-all duration-300 hover:scale-[1.02]">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 shadow-md">
                        <Globe2 className="h-5 w-5 text-white" />
                      </div>
                      <CardTitle className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                        Grupo Econômico
                      </CardTitle>
                    </div>
                    {activeGroup && (
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => setIsEditGroupOpen(true)}
                        className="h-8 w-8 p-0 hover:bg-emerald-100 dark:hover:bg-emerald-950/50 rounded-lg transition-colors"
                      >
                        <Edit className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {activeGroup ? (
                    <div className="space-y-3">
                      <div className="text-3xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent leading-tight">
                        {activeGroup.name}
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="outline" className="text-xs font-mono border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-400">
                          {activeGroup.code}
                        </Badge>
                        <Badge className="text-xs bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 border border-emerald-500/20">
                          {activeGroup.status}
                        </Badge>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500">Nenhum grupo</p>
                  )}
                </CardContent>
              </Card>

              {/* Card Empresas */}
              <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-sky-50/30 dark:from-slate-900 dark:to-sky-950/20 hover:shadow-xl transition-all duration-300 hover:scale-[1.02]">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 shadow-md">
                      <Building2 className="h-5 w-5 text-white" />
                    </div>
                    <CardTitle className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                      Empresas Controladas
                    </CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-5xl font-bold bg-gradient-to-r from-sky-600 to-blue-600 bg-clip-text text-transparent">
                    {companies.length}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-2">
                    no grupo {activeGroup?.name || '—'}
                  </p>
                </CardContent>
              </Card>

              {/* Card Unidades */}
              <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-purple-50/30 dark:from-slate-900 dark:to-purple-950/20 hover:shadow-xl transition-all duration-300 hover:scale-[1.02]">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-gradient-to-br from-purple-500 to-pink-600 shadow-md">
                      <Factory className="h-5 w-5 text-white" />
                    </div>
                    <CardTitle className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                      Unidades Operacionais
                    </CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-5xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                    {units.length}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-2">
                    filiais e unidades
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Lista de Empresas Premium */}
            {companies.length > 0 && (
              <Card className="border-0 shadow-lg bg-white dark:bg-slate-900/50 backdrop-blur-sm">
                <CardHeader className="border-b border-slate-200 dark:border-slate-800 pb-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-3 text-lg">
                        <div className="p-2 rounded-lg bg-sky-100 dark:bg-sky-950/50">
                          <Building2 className="h-5 w-5 text-sky-600 dark:text-sky-400" />
                        </div>
                        Empresas do Grupo
                      </CardTitle>
                      <CardDescription className="mt-1 ml-11">
                        {companies.length} empresa{companies.length !== 1 ? 's' : ''} controlada{companies.length !== 1 ? 's' : ''} com {units.length} unidade{units.length !== 1 ? 's' : ''} operacional{units.length !== 1 ? 'is' : ''}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                  {companies.map((company) => (
                    <div key={company.id} className="group relative border border-slate-200 dark:border-slate-800 rounded-2xl p-5 bg-gradient-to-br from-white to-slate-50/50 dark:from-slate-900/50 dark:to-slate-950/30 hover:shadow-lg hover:border-sky-300 dark:hover:border-sky-700 transition-all duration-300">
                      {/* Header da Empresa */}
                      <div className="flex items-start justify-between gap-4 mb-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                              {company.trade_name || company.legal_name}
                            </h3>
                          </div>
                          <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">
                            {company.legal_name !== company.trade_name && company.legal_name}
                          </p>
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant="outline" className="text-xs font-mono bg-slate-100 dark:bg-slate-800">
                              {company.code}
                            </Badge>
                            <Badge className="text-xs bg-sky-500/10 text-sky-700 dark:bg-sky-500/20 dark:text-sky-400 border border-sky-500/20">
                              {company.company_type}
                            </Badge>
                            <Badge className="text-xs bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 border border-emerald-500/20">
                              {company.status}
                            </Badge>
                            <Badge variant="outline" className="text-xs">
                              <Factory className="h-3 w-3 mr-1" />
                              {(company.hub_business_units || []).length} unidade{(company.hub_business_units || []).length !== 1 ? 's' : ''}
                            </Badge>
                          </div>
                        </div>
                        
                        {/* Botões de Ação */}
                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => {
                              setSelectedCompanyForUnit({ id: company.id, name: company.trade_name || company.legal_name });
                              setIsAddUnitOpen(true);
                            }}
                            className="gap-1 h-9 bg-white dark:bg-slate-900 hover:bg-sky-50 dark:hover:bg-sky-950/50 border-sky-200 dark:border-sky-800"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Unidade</span>
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => {
                              setSelectedCompanyForTheme({ id: company.id, name: company.trade_name || company.legal_name });
                              setIsCompanyThemeOpen(true);
                            }}
                            className="h-9 w-9 p-0 hover:bg-purple-100 dark:hover:bg-purple-950/50"
                            title="Configurar Tema"
                          >
                            <Paintbrush className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => {
                              setSelectedCompany(company);
                              setIsEditCompanyOpen(true);
                            }}
                            className="h-9 w-9 p-0 hover:bg-sky-100 dark:hover:bg-sky-950/50"
                          >
                            <Edit className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => setDeleteDialog({
                              isOpen: true,
                              type: 'company',
                              id: company.id,
                              name: company.trade_name || company.legal_name
                            })}
                            className="h-9 w-9 p-0 hover:bg-red-100 dark:hover:bg-red-950/50"
                          >
                            <Trash2 className="h-4 w-4 text-red-600 dark:text-red-400" />
                          </Button>
                        </div>
                      </div>

                      {/* Lista de Unidades */}
                      {company.hub_business_units && company.hub_business_units.length > 0 ? (
                        <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                          <div className="flex items-center gap-2 mb-3">
                            <Network className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wide">
                              Unidades Operacionais
                            </span>
                          </div>
                          <div className="grid gap-3 md:grid-cols-2">
                            {company.hub_business_units.map((unit) => (
                              <div 
                                key={unit.id} 
                                className="unit-card group/unit relative rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-gradient-to-br from-white to-purple-50/20 dark:from-slate-900/80 dark:to-purple-950/10 hover:shadow-md hover:border-purple-300 dark:hover:border-purple-700 transition-all duration-200"
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-1">
                                      <div className="p-1 rounded bg-purple-100 dark:bg-purple-950/50">
                                        <Factory className="h-3 w-3 text-purple-600 dark:text-purple-400" />
                                      </div>
                                      <h4 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                        {unit.name}
                                      </h4>
                                    </div>
                                    <div className="flex items-center gap-2 ml-7 flex-wrap">
                                      <Badge variant="outline" className="text-[10px] font-mono h-5">
                                        {unit.code}
                                      </Badge>
                                      <Badge className="text-[10px] h-5 bg-purple-500/10 text-purple-700 dark:bg-purple-500/20 dark:text-purple-400 border border-purple-500/20">
                                        {unit.status}
                                      </Badge>
                                    </div>
                                  </div>
                                  
                                  {/* Botões Hover */}
                                  <div className="flex gap-0.5 opacity-0 group-hover/unit:opacity-100 transition-opacity">
                                    <Button 
                                      variant="ghost" 
                                      size="sm" 
                                      onClick={() => {
                                        setSelectedUnit(unit);
                                        setIsEditUnitOpen(true);
                                      }}
                                      className="h-7 w-7 p-0 hover:bg-purple-100 dark:hover:bg-purple-950/50 rounded-lg"
                                    >
                                      <Edit className="h-3 w-3 text-purple-600 dark:text-purple-400" />
                                    </Button>
                                    <Button 
                                      variant="ghost" 
                                      size="sm" 
                                      onClick={() => setDeleteDialog({
                                        isOpen: true,
                                        type: 'unit',
                                        id: unit.id,
                                        name: unit.name
                                      })}
                                      className="h-7 w-7 p-0 hover:bg-red-100 dark:hover:bg-red-950/50 rounded-lg"
                                    >
                                      <Trash2 className="h-3 w-3 text-red-600 dark:text-red-400" />
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="mt-4 pt-4 border-t border-dashed border-slate-200 dark:border-slate-800">
                          <p className="text-xs text-center text-slate-500 dark:text-slate-500 py-2">
                            Nenhuma unidade cadastrada. Clique em "+ Unidade" para adicionar.
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Card de Scope Sets */}
            <Card className="border-0 shadow-lg bg-white dark:bg-slate-900/50 backdrop-blur-sm">
              <CardHeader className="border-b border-slate-200 dark:border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-teal-100 dark:bg-teal-950/50">
                    <Network className="h-5 w-5 text-teal-600 dark:text-teal-400" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">
                      Conjuntos de Escopo
                    </CardTitle>
                    <CardDescription className="mt-1">
                      Controle de acesso compartilhado entre empresas e unidades
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                <ScopeSetList groupId={activeGroup?.id} />
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {/* Modais de Edição/Criação - GRUPO */}
      <EditGroupModal 
        group={activeGroup || null}
        isOpen={isEditGroupOpen}
        onClose={() => setIsEditGroupOpen(false)}
        onSuccess={handleSuccess}
      />

      <AddGroupModal 
        isOpen={isAddGroupOpen}
        onClose={() => setIsAddGroupOpen(false)}
        onSuccess={handleSuccess}
      />

      {/* Modais de Edição/Criação - EMPRESA */}
      <AddCompanyModal 
        orgGroupId={activeGroup?.id || ''}
        isOpen={isAddCompanyOpen}
        onClose={() => setIsAddCompanyOpen(false)}
        onSuccess={handleSuccess}
      />

      <EditCompanyModal 
        company={selectedCompany}
        isOpen={isEditCompanyOpen}
        onClose={() => {
          setIsEditCompanyOpen(false);
          setSelectedCompany(null);
        }}
        onSuccess={handleSuccess}
      />

      {/* Modais de Edição/Criação - UNIDADE */}
      <AddUnitModal 
        companyId={selectedCompanyForUnit?.id || ''}
        companyName={selectedCompanyForUnit?.name || ''}
        isOpen={isAddUnitOpen}
        onClose={() => {
          setIsAddUnitOpen(false);
          setSelectedCompanyForUnit(null);
        }}
        onSuccess={handleSuccess}
      />

      <EditUnitModal 
        unit={selectedUnit}
        isOpen={isEditUnitOpen}
        onClose={() => {
          setIsEditUnitOpen(false);
          setSelectedUnit(null);
        }}
        onSuccess={handleSuccess}
      />

      {/* Dialog de Confirmação de Delete */}
      <DeleteConfirmDialog 
        isOpen={deleteDialog.isOpen}
        onClose={() => setDeleteDialog({ isOpen: false, type: null, id: null, name: '' })}
        onConfirm={handleDeleteConfirm}
        title={deleteDialog.type === 'company' ? 'Deletar Empresa?' : 'Deletar Unidade?'}
        description={
          deleteDialog.type === 'company' 
            ? 'Tem certeza que deseja deletar esta empresa? Todas as unidades associadas também serão removidas.' 
            : 'Tem certeza que deseja deletar esta unidade de negócio?'
        }
        itemName={deleteDialog.name}
      />

      {/* Modal de Tema da Empresa */}
      {selectedCompanyForTheme && (
        <CompanyThemeModal
          isOpen={isCompanyThemeOpen}
          onClose={() => {
            setIsCompanyThemeOpen(false);
            setSelectedCompanyForTheme(null);
          }}
          companyId={selectedCompanyForTheme.id}
          companyName={selectedCompanyForTheme.name}
        />
      )}

      {/* Modal de Gerenciar Tipos de Empresa */}
      <ManageCompanyTypesModal 
        isOpen={isManageTypesOpen}
        onClose={() => setIsManageTypesOpen(false)}
      />
    </div>
  );
};

export default CompanyManagementPage;

