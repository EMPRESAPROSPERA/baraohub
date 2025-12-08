import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Button } from "@/core/ui/library/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { ArrowLeft, Users, FileText, CheckSquare, BarChart3 } from "lucide-react";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { ReunioesTab } from "@/modules/gestao/gestao/gestao/nicho/madereira/gestao-interna/components/ReunioesTab";
import { AtasTab } from "@/modules/gestao/gestao/gestao/nicho/madereira/gestao-interna/components/AtasTab";
import { PlanoAcaoTab } from "@/modules/gestao/gestao/gestao/nicho/madereira/gestao-interna/components/PlanoAcaoTab";
import { RelatoriosGestaoTab } from "@/modules/gestao/gestao/gestao/nicho/madereira/gestao-interna/components/RelatoriosGestaoTab";

const GestaoInterna = () => {
  const navigate = useNavigate();
  const { data: companyScope, isAdmin, companies, setCompanyId, isCompanyScopeReady, isLoading } = useCompanyScope();

  console.log('[GestaoInterna] 🚀 Renderizando página:', {
    isLoading,
    isCompanyScopeReady,
    companyId: companyScope.companyId,
    companyCode: companyScope.companyCode
  });

  // Loading state enquanto empresa está sendo carregada
  if (isLoading || !isCompanyScopeReady) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => navigate('/home')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Gestão Interna</h1>
            <p className="text-muted-foreground">Reuniões, atas e plano de ação</p>
          </div>
        </div>
        <div className="flex items-center justify-center p-12">
          <div className="text-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="text-muted-foreground">Carregando empresa...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => navigate('/home')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Gestão Interna</h1>
            <p className="text-muted-foreground">Reuniões, atas e plano de ação</p>
          </div>
        </div>

        {/* Company Selector - apenas para admin_grupo */}
        {isAdmin && companies.length > 0 && (
          <Select value={companyScope.companyId || ''} onValueChange={setCompanyId}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Selecione a empresa" />
            </SelectTrigger>
            <SelectContent>
              {companies.map((company) => (
                <SelectItem key={company.id} value={company.id}>
                  {company.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      <Tabs defaultValue="reunioes" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2 lg:grid-cols-4 gap-1">
          <TabsTrigger value="reunioes">
            <Users className="h-4 w-4 mr-2" />
            Reuniões
          </TabsTrigger>
          <TabsTrigger value="atas">
            <FileText className="h-4 w-4 mr-2" />
            Atas
          </TabsTrigger>
          <TabsTrigger value="plano-acao">
            <CheckSquare className="h-4 w-4 mr-2" />
            Plano de Ação
          </TabsTrigger>
          <TabsTrigger value="relatorios">
            <BarChart3 className="h-4 w-4 mr-2" />
            Relatórios IA
          </TabsTrigger>
        </TabsList>

        <TabsContent value="reunioes">
          <ReunioesTab />
        </TabsContent>

        <TabsContent value="atas">
          <AtasTab />
        </TabsContent>

        <TabsContent value="plano-acao">
          <PlanoAcaoTab />
        </TabsContent>

        <TabsContent value="relatorios">
          <RelatoriosGestaoTab />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default GestaoInterna;
