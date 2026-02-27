import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { useNavigate } from "react-router-dom";
import { Button } from "@/core/ui/library/button";
import { ArrowLeft, Database, Settings, Shield, User, Users, Zap } from "lucide-react";
import { PageLayout } from "@/modules/plataforma/configuracoes/_base/components/PageLayout";
import { UserSettingsTab } from "@/modules/plataforma/configuracoes/_base/components/UserSettingsTab";
import { CompanySettingsTab } from "@/modules/plataforma/configuracoes/_base/components/CompanySettingsTab";
import { IntegrationsTab } from "@/modules/plataforma/configuracoes/_base/components/IntegrationsTab";
import { ThemeSettingsTab } from "@/modules/plataforma/configuracoes/_base/components/ThemeSettingsTab";
import SecurityAuditDashboard from "@/core/modules/users/components/SecurityAuditDashboard";
import CompanyUserManager from "@/core/modules/users/components/CompanyUserManager";

const ConfiguracoesRefactored = () => {
  const navigate = useNavigate();

  const backButton = (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => navigate("/dashboard")}
      className="gap-2"
    >
      <ArrowLeft className="h-4 w-4" />
      Dashboard
    </Button>
  );

  return (
    <PageLayout 
      title="Configurações" 
      showBackButton={false}
      actions={backButton}
    >
      <Tabs defaultValue="usuario" className="space-y-6">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="usuario" className="flex items-center gap-2">
            <User className="h-4 w-4" />
            Usuário
          </TabsTrigger>
          <TabsTrigger value="empresa" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Empresa
          </TabsTrigger>
          <TabsTrigger value="tema" className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            Tema
          </TabsTrigger>
          <TabsTrigger value="integracoes" className="flex items-center gap-2">
            <Zap className="h-4 w-4" />
            Integrações
          </TabsTrigger>
          <TabsTrigger value="auditoria" className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            Auditoria
          </TabsTrigger>
          <TabsTrigger value="usuarios" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Usuários
          </TabsTrigger>
        </TabsList>

        <TabsContent value="usuario">
          <UserSettingsTab />
        </TabsContent>

        <TabsContent value="empresa">
          <CompanySettingsTab />
        </TabsContent>

        <TabsContent value="tema">
          <ThemeSettingsTab />
        </TabsContent>

        <TabsContent value="integracoes">
          <IntegrationsTab />
        </TabsContent>

        <TabsContent value="auditoria">
          <SecurityAuditDashboard />
        </TabsContent>

        <TabsContent value="usuarios">
          <CompanyUserManager />
        </TabsContent>
      </Tabs>
    </PageLayout>
  );
};

export default ConfiguracoesRefactored;