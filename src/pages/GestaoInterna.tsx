import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Users, FileText, CheckSquare, BarChart3 } from "lucide-react";
import { useCompanyScope } from "@/hooks/useCompanyScope";
import { ReunioesTab } from "@/components/gestao-interna/ReunioesTab";
import { AtasTab } from "@/components/gestao-interna/AtasTab";
import { PlanoAcaoTab } from "@/components/gestao-interna/PlanoAcaoTab";
import { RelatoriosGestaoTab } from "@/components/gestao-interna/RelatoriosGestaoTab";

const GestaoInterna = () => {
  const navigate = useNavigate();
  const { data: companyScope, isAdmin, companies, setCompanyId } = useCompanyScope();

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard')}>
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
