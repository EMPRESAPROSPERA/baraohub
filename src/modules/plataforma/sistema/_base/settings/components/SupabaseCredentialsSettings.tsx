/**
 * SupabaseCredentialsSettings - Configurações Completas de Credenciais Supabase
 * 
 * Componente completo para gerenciar todas as credenciais do Supabase:
 * - Carrega credenciais do novo sistema (core_supabase_credentials)
 * - Permite alternar entre Lovable (hardcoded) e Custom (do banco)
 * - Mostra todos os campos disponíveis
 * - Suporta criptografia opcional
 * - Exibe logs de auditoria
 */

import React, { useState } from 'react';
import { useSupabaseCredentials } from '@/core/systems/database/hooks/useSupabaseCredentials';
import { useSupabaseCredentialsAuditLogs } from '@/core/systems/database/hooks/useSupabaseCredentialsAudit';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Switch } from "@/core/ui/library/switch";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { Badge } from "@/core/ui/library/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Separator } from "@/core/ui/library/separator";
import { 
  AlertCircle, 
  CheckCircle2, 
  Copy, 
  Database, 
  ExternalLink, 
  Eye, 
  EyeOff, 
  Globe,
  HelpCircle,
  History,
  Info,
  Key,
  Loader2,
  Lock,
  RefreshCw,
  Save,
  Settings,
  Shield,
  Sparkles,
  TestTube,
  XCircle
} from 'lucide-react';
import { getLovableConfig } from '@/modules/plataforma/sistema/_base/configs/lovable-loader';
import { toast } from 'sonner';
import { SupabaseCredentialsAuditLogs } from '@/core/systems/database/components/SupabaseCredentialsAuditLogs';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/core/ui/library/tooltip';
import { FieldEditor } from './FieldEditor';

type ConfigSource = 'lovable' | 'custom';

// Helper para gerar URLs do Supabase Dashboard
const getSupabaseDashboardUrl = (path: string, projectRef?: string) => {
  if (path.startsWith('http')) return path;
  // Se o path já contém /project/, usar diretamente
  if (path.includes('/project/')) {
    return `https://supabase.com/dashboard${path}`;
  }
  // Se temos projectRef e o path precisa dele, construir URL completa
  if (projectRef && (path.startsWith('/settings/') || path.startsWith('/database/'))) {
    return `https://supabase.com/dashboard/project/${projectRef}${path}`;
  }
  // Caso contrário, usar path direto
  return `https://supabase.com/dashboard${path}`;
};

export function SupabaseCredentialsSettings() {
  const { 
    credentials, 
    isLoading, 
    error,
    saveCredentials, 
    updateCredentials,
    testConnection,
    testEncryption,
    isSaving,
    isTesting,
    testResult,
    isSuperAdmin,
    refetch
  } = useSupabaseCredentials();

  const [configSource, setConfigSource] = useState<ConfigSource>('custom');
  const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({});
  const [formData, setFormData] = useState<unknown>({});

  // Carregar configuração Lovable (memoizado para evitar recriação)
  const lovableConfig = React.useMemo(() => getLovableConfig(), []);

  // Determinar qual configuração usar
  const activeConfig = configSource === 'lovable' ? lovableConfig : credentials;
  const isUsingCustom = configSource === 'custom' && !!credentials;

  // Carregar dados no formulário quando credenciais mudarem
  React.useEffect(() => {
    if (configSource === 'custom' && credentials) {
      setFormData({
        url: credentials.url || '',
        project_ref: credentials.project_ref || '',
        project_id: credentials.project_id || '',
        project_name: (credentials as unknown).project_name || '',
        anon_key: credentials.anon_key || '',
        service_role_key: credentials.service_role_key || '',
        publishable_key: credentials.publishable_key || '',
        secret_key: credentials.secret_key || '',
        login: credentials.login || '',
        password: credentials.password || '',
        database_password: credentials.database_password || '',
        connection_string: credentials.connection_string || '',
        access_token: credentials.access_token || '',
        personal_access_token: credentials.personal_access_token || '',
        jwt_secret: credentials.jwt_secret || '',
        region: credentials.region || '',
        environment: credentials.environment || 'production',
        is_encrypted: credentials.is_encrypted || false,
        enabled: credentials.enabled !== false,
      });
    } else if (configSource === 'lovable') {
      setFormData({
        url: lovableConfig.url || '',
        project_ref: lovableConfig.project_ref || '',
        anon_key: lovableConfig.anon_key || '',
        enabled: true,
        is_encrypted: false,
      });
    }
  }, [credentials?.id, configSource]); // Usar credentials?.id ao invés do objeto inteiro

  // Verificar permissões
  if (!isSuperAdmin) {
    return (
      <Alert variant="destructive" className="border-red-500/50 bg-red-500/10">
        <AlertCircle className="h-4 w-4 text-red-500" />
        <AlertDescription className="text-red-700 dark:text-red-400">
          <strong>Acesso negado:</strong> apenas superadmin pode gerenciar credenciais do Supabase.
        </AlertDescription>
      </Alert>
    );
  }

  const handleTestConnection = async () => {
    try {
      await testConnection();
      if (testResult?.success) {
        toast.success('Conexão testada com sucesso!');
      } else {
        toast.error(`Teste falhou: ${testResult?.message || 'Erro desconhecido'}`);
      }
    } catch (error: unknown) {
      toast.error(`Erro ao testar: ${error.message}`);
    }
  };

  const handleTestEncryption = async () => {
    try {
      const result = await testEncryption();
      if (result && result.allPassed) {
        toast.success('Todos os testes de criptografia passaram!');
      } else if (result) {
        const failedTests = result.results?.filter(r => !r.success) || [];
        toast.warning(
          `Alguns testes falharam (${failedTests.length}/${result.results?.length || 0}). Verifique o console para detalhes.`,
          { duration: 5000 }
        );
      } else {
        toast.error('Erro: Resultado dos testes não retornado corretamente');
      }
    } catch (error: unknown) {
      console.error('[handleTestEncryption] Erro:', error);
      toast.error(`Erro ao testar criptografia: ${error?.message || 'Erro desconhecido'}`);
    }
  };

  const togglePasswordVisibility = (field: string) => {
    setShowPasswords(prev => ({ ...prev, [field]: !prev[field] }));
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copiado para a área de transferência!`);
  };

  if (isLoading) {
    return (
      <Card className="border-border/50 shadow-lg">
        <CardContent className="pt-6">
          <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
            <p className="text-sm font-medium text-muted-foreground">Carregando credenciais...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto px-4 py-6">
      {/* Header Principal com Seletor de Fonte */}
      <Card className="border-2 border-border/60 shadow-xl bg-gradient-to-br from-background via-background to-muted/30 backdrop-blur-sm">
        <CardHeader className="pb-6 px-6 pt-6">
          <div className="flex items-start justify-between gap-6">
            <div className="flex items-start gap-5 flex-1">
              <div className="p-4 rounded-2xl bg-gradient-to-br from-primary/20 via-primary/10 to-primary/5 border-2 border-primary/30 shadow-lg">
                <Database className="h-7 w-7 text-primary" />
              </div>
              <div className="flex-1 min-w-0 pt-1">
                <CardTitle className="text-3xl font-extrabold mb-2 flex items-center gap-3">
                  Configurações Supabase
                  <Badge 
                    variant={isUsingCustom ? 'default' : 'secondary'} 
                    className="ml-2 font-bold text-xs px-3 py-1"
                  >
                    {isUsingCustom ? 'Personalizada' : 'Lovable'}
                  </Badge>
                </CardTitle>
                <CardDescription className="text-base mt-2 leading-relaxed">
                  Gerencie todas as credenciais e configurações de conexão com o banco de dados Supabase de forma segura e organizada
                </CardDescription>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-6 pb-6 space-y-5">
          {/* Seletor de Fonte com Design Melhorado */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <Settings className="h-5 w-5 text-primary" />
              <Label className="text-base font-bold">Fonte de Configuração</Label>
            </div>
            <div className="flex gap-4">
              <Button
                variant={configSource === 'lovable' ? 'default' : 'outline'}
                size="lg"
                onClick={() => setConfigSource('lovable')}
                className={`flex-1 h-14 text-base font-semibold transition-all duration-200 ${
                  configSource === 'lovable' 
                    ? 'shadow-lg scale-[1.02] bg-primary hover:bg-primary/90' 
                    : 'hover:scale-[1.01] hover:border-primary/50'
                }`}
              >
                <Globe className="h-5 w-5 mr-2.5" />
                Lovable
              </Button>
              <Button
                variant={configSource === 'custom' ? 'default' : 'outline'}
                size="lg"
                onClick={() => setConfigSource('custom')}
                disabled={!credentials && configSource === 'custom'}
                className={`flex-1 h-14 text-base font-semibold transition-all duration-200 ${
                  configSource === 'custom' 
                    ? 'shadow-lg scale-[1.02] bg-primary hover:bg-primary/90' 
                    : 'hover:scale-[1.01] hover:border-primary/50'
                }`}
              >
                <Database className="h-5 w-5 mr-2.5" />
                Personalizada
              </Button>
            </div>
            <div className="flex items-start gap-3 p-4 rounded-xl bg-muted/60 border-2 border-border/60 backdrop-blur-sm">
              <Info className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
              <p className="text-sm text-foreground leading-relaxed font-medium">
                {configSource === 'lovable' 
                  ? 'Usando configurações geradas automaticamente pelo Lovable. Estas configurações são somente leitura e não podem ser editadas.'
                  : 'Usando configurações personalizadas armazenadas no banco de dados. Você pode editar e salvar estas configurações individualmente.'}
              </p>
            </div>
          </div>

          {/* Status da Configuração Ativa */}
          {activeConfig && (
            <Alert className="border-2 border-primary/30 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent shadow-md">
              <CheckCircle2 className="h-5 w-5 text-primary" />
              <AlertDescription className="flex items-center justify-between w-full">
                <span className="font-semibold text-foreground text-base">
                  Configuração <strong className="text-primary">{configSource === 'lovable' ? 'Lovable' : 'Personalizada'}</strong> ativa
                </span>
                <div className="flex items-center gap-3">
                  <Badge variant="outline" className="font-mono text-sm px-3 py-1 border-primary/30">
                    {activeConfig.project_ref || 'N/A'}
                  </Badge>
                  {activeConfig.url && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 px-3 hover:bg-primary/10"
                      onClick={() => copyToClipboard(activeConfig.url, 'URL')}
                    >
                      <Copy className="h-4 w-4 mr-1.5" />
                      Copiar URL
                    </Button>
                  )}
                </div>
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Formulário de Credenciais */}
      {configSource === 'custom' && (
        <Tabs defaultValue="credentials" className="space-y-8">
          <TabsList className="grid w-full grid-cols-4 h-14 bg-muted/60 p-1.5 rounded-xl border-2 border-border/60 shadow-md">
            <TabsTrigger value="credentials" className="flex items-center gap-2.5 text-base font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md transition-all">
              <Key className="h-5 w-5" />
              Credenciais
            </TabsTrigger>
            <TabsTrigger value="urls" className="flex items-center gap-2.5 text-base font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md transition-all">
              <Globe className="h-5 w-5" />
              URLs
            </TabsTrigger>
            <TabsTrigger value="advanced" className="flex items-center gap-2.5 text-base font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md transition-all">
              <Settings className="h-5 w-5" />
              Avançado
            </TabsTrigger>
            <TabsTrigger value="audit" className="flex items-center gap-2.5 text-base font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md transition-all">
              <History className="h-5 w-5" />
              Auditoria
            </TabsTrigger>
          </TabsList>

          {/* Aba: Credenciais */}
          <TabsContent value="credentials" className="space-y-8 mt-8">
            {/* Seção: Informações Básicas */}
            <Card className="border-2 border-blue-500/30 shadow-xl bg-gradient-to-br from-blue-50/50 via-background to-background dark:from-blue-950/20 dark:via-background dark:to-background hover:shadow-2xl transition-all duration-300">
              <CardHeader className="pb-5 border-b-2 border-blue-500/20 px-6 pt-6">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 flex-1">
                    <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500/20 to-blue-500/10 border-2 border-blue-500/30 shadow-lg">
                      <Database className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div className="flex-1">
                      <CardTitle className="text-xl font-bold text-foreground mb-1.5">Informações Básicas</CardTitle>
                      <CardDescription className="text-sm mt-1.5 font-medium">URL e identificação do projeto Supabase</CardDescription>
                    </div>
                  </div>
                  <TooltipProvider>
                    <div className="flex items-center gap-2">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9 text-muted-foreground hover:text-blue-600 hover:bg-blue-500/10 transition-all rounded-lg"
                            onClick={() => window.open(getSupabaseDashboardUrl('/settings/general', formData.project_ref || activeConfig?.project_ref), '_blank')}
                          >
                            <Settings className="h-4.5 w-4.5" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent side="left" className="bg-popover border-2">
                          <p className="text-xs font-semibold">Project Settings</p>
                        </TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9 text-muted-foreground hover:text-blue-600 hover:bg-blue-500/10 transition-all rounded-lg"
                            onClick={() => window.open(getSupabaseDashboardUrl('/database/settings', formData.project_ref || activeConfig?.project_ref), '_blank')}
                          >
                            <Database className="h-4.5 w-4.5" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent side="left" className="bg-popover border-2">
                          <p className="text-xs font-semibold">Database Settings</p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </TooltipProvider>
                </div>
              </CardHeader>
              <CardContent className="pt-7 px-6 pb-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {credentials && (
                    <>
                      <FieldEditor
                        label="URL do Projeto"
                        fieldName="url"
                        value={credentials.url}
                        credentialId={credentials.id}
                        placeholder="https://seu-projeto.supabase.co"
                        description="Encontre em: Supabase Dashboard → Settings → API"
                        required
                        onUpdate={refetch}
                      />
                      <FieldEditor
                        label="Project Name"
                        fieldName="project_name"
                        value={(credentials as unknown).project_name}
                        credentialId={credentials.id}
                        placeholder="Nome do projeto"
                        description="Nome do projeto no Supabase Dashboard"
                        onUpdate={refetch}
                      />
                    </>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {credentials && (
                    <>
                      <FieldEditor
                        label="Project Reference"
                        fieldName="project_ref"
                        value={credentials.project_ref}
                        credentialId={credentials.id}
                        placeholder="seu-projeto-ref"
                        description="Extraído automaticamente da URL"
                        required
                        onUpdate={refetch}
                      />
                      <FieldEditor
                        label="Project ID"
                        fieldName="project_id"
                        value={credentials.project_id}
                        credentialId={credentials.id}
                        placeholder="ID do projeto"
                        description="Geralmente igual ao Project Reference"
                        onUpdate={refetch}
                      />
                    </>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Seção: Chaves de Autenticação */}
            <Card className="border-2 border-amber-500/30 shadow-xl bg-gradient-to-br from-amber-50/50 via-background to-background dark:from-amber-950/20 dark:via-background dark:to-background hover:shadow-2xl transition-all duration-300">
              <CardHeader className="pb-5 border-b-2 border-amber-500/20 px-6 pt-6">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 flex-1">
                    <div className="p-3 rounded-xl bg-gradient-to-br from-amber-500/20 to-amber-500/10 border-2 border-amber-500/30 shadow-lg">
                      <Key className="h-6 w-6 text-amber-600 dark:text-amber-400" />
                    </div>
                    <div className="flex-1">
                      <CardTitle className="text-xl font-bold text-foreground mb-1.5">Chaves de Autenticação</CardTitle>
                      <CardDescription className="text-sm mt-1.5 font-medium">Legacy API Keys e novas API Keys do Supabase</CardDescription>
                    </div>
                  </div>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-9 w-9 text-muted-foreground hover:text-amber-600 hover:bg-amber-500/10 transition-all rounded-lg"
                          onClick={() => window.open(getSupabaseDashboardUrl('/settings/api-keys', formData.project_ref || activeConfig?.project_ref), '_blank')}
                        >
                          <Key className="h-4.5 w-4.5" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="left" className="bg-popover border-2">
                        <p className="text-xs font-semibold">API Keys</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
              </CardHeader>
              <CardContent className="pt-7 px-6 pb-6 space-y-7">
                {/* Legacy API Keys */}
                <div className="space-y-5">
                  <div className="flex items-center gap-3 pb-3 border-b-2 border-border/60">
                    <Badge variant="outline" className="text-xs font-bold px-3 py-1 border-amber-500/50">LEGACY</Badge>
                    <h3 className="text-base font-bold text-muted-foreground">Legacy API Keys (Compatibilidade)</h3>
                  </div>
                  {credentials && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pl-2">
                      <FieldEditor
                        label="Chave Anônima (anon/public)"
                        fieldName="anon_key"
                        value={credentials.anon_key}
                        credentialId={credentials.id}
                        placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                        description="Legacy API Key pública - mantida para compatibilidade"
                        isPassword
                        required
                        onUpdate={refetch}
                      />
                      <FieldEditor
                        label="Chave Service Role"
                        fieldName="service_role_key"
                        value={credentials.service_role_key}
                        credentialId={credentials.id}
                        placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                        description="Legacy API Key com acesso total ao banco. Use apenas em Edge Functions e mantenha segura."
                        isPassword
                        isEncrypted={credentials.is_encrypted}
                        onUpdate={refetch}
                      />
                    </div>
                  )}
                  {credentials && (
                    <Alert className="border-2 border-amber-500/30 bg-gradient-to-r from-amber-500/10 to-transparent shadow-sm mt-4">
                      <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                      <AlertDescription className="text-sm text-amber-800 dark:text-amber-300 font-medium">
                        Legacy API Key com acesso total ao banco. Use apenas em Edge Functions e mantenha segura.
                      </AlertDescription>
                    </Alert>
                  )}
                </div>

                <Separator className="my-6" />

                {/* Novas API Keys */}
                <div className="space-y-5">
                  <div className="flex items-center gap-3 pb-3 border-b-2 border-border/60">
                    <Badge variant="default" className="text-xs font-bold px-3 py-1 bg-green-600 shadow-md">NOVO</Badge>
                    <h3 className="text-base font-bold text-foreground">Novas API Keys (Recomendado)</h3>
                  </div>
                  {credentials && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pl-2">
                      <FieldEditor
                        label="Publishable Key"
                        fieldName="publishable_key"
                        value={credentials.publishable_key}
                        credentialId={credentials.id}
                        placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                        description="Nova API Key pública do Supabase - substitui anon_key nas novas versões"
                        isPassword
                        onUpdate={refetch}
                      />
                      <FieldEditor
                        label="Secret Key"
                        fieldName="secret_key"
                        value={credentials.secret_key}
                        credentialId={credentials.id}
                        placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                        description="Nova API Key secreta do Supabase - substitui service_role_key nas novas versões"
                        isPassword
                        isEncrypted={credentials.is_encrypted}
                        onUpdate={refetch}
                      />
                    </div>
                  )}
                  {credentials && (
                    <Alert className="border-2 border-green-500/30 bg-gradient-to-r from-green-500/10 to-transparent shadow-sm mt-4">
                      <AlertCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
                      <AlertDescription className="text-sm text-green-800 dark:text-green-300 font-medium">
                        Nova API Key secreta do Supabase - substitui service_role_key nas novas versões. Use apenas em Edge Functions e mantenha segura.
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Seção: Credenciais de Login */}
            <Card className="border-2 border-indigo-500/30 shadow-xl bg-gradient-to-br from-indigo-50/50 via-background to-background dark:from-indigo-950/20 dark:via-background dark:to-background hover:shadow-2xl transition-all duration-300">
              <CardHeader className="pb-5 border-b-2 border-indigo-500/20 px-6 pt-6">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 flex-1">
                    <div className="p-3 rounded-xl bg-gradient-to-br from-indigo-500/20 to-indigo-500/10 border-2 border-indigo-500/30 shadow-lg">
                      <Lock className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
                    </div>
                    <div className="flex-1">
                      <CardTitle className="text-xl font-bold text-foreground mb-1.5">Credenciais de Login</CardTitle>
                      <CardDescription className="text-sm mt-1.5 font-medium">Login e senha do Supabase ou PostgreSQL</CardDescription>
                    </div>
                  </div>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-9 w-9 text-muted-foreground hover:text-indigo-600 hover:bg-indigo-500/10 transition-all rounded-lg"
                          onClick={() => window.open('https://supabase.com/dashboard/sign-in', '_blank')}
                        >
                          <Shield className="h-4.5 w-4.5" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="left" className="bg-popover border-2">
                        <p className="text-xs font-semibold">Sign In</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
              </CardHeader>
              <CardContent className="pt-7 px-6 pb-6">
                {credentials && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FieldEditor
                      label="Login / Username"
                      fieldName="login"
                      value={credentials.login}
                      credentialId={credentials.id}
                      placeholder="usuário@exemplo.com ou postgres"
                      description="Login do Supabase Dashboard ou usuário do PostgreSQL"
                      isEncrypted={credentials.is_encrypted}
                      onUpdate={refetch}
                    />
                    <FieldEditor
                      label="Senha de Login"
                      fieldName="password"
                      value={credentials.password}
                      credentialId={credentials.id}
                      placeholder="Senha de login"
                      description="Senha correspondente ao login acima"
                      isPassword
                      isEncrypted={credentials.is_encrypted}
                      onUpdate={refetch}
                    />
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Seção: Senhas e Tokens */}
            <Card className="border-2 border-red-500/30 shadow-xl bg-gradient-to-br from-red-50/50 via-background to-background dark:from-red-950/20 dark:via-background dark:to-background hover:shadow-2xl transition-all duration-300">
              <CardHeader className="pb-5 border-b-2 border-red-500/20 px-6 pt-6">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 flex-1">
                    <div className="p-3 rounded-xl bg-gradient-to-br from-red-500/20 to-red-500/10 border-2 border-red-500/30 shadow-lg">
                      <Lock className="h-6 w-6 text-red-600 dark:text-red-400" />
                    </div>
                    <div className="flex-1">
                      <CardTitle className="text-xl font-bold text-foreground mb-1.5">Senhas e Tokens Sensíveis</CardTitle>
                      <CardDescription className="text-sm mt-1.5 font-medium">Credenciais adicionais para acesso completo ao sistema</CardDescription>
                    </div>
                  </div>
                  <TooltipProvider>
                    <div className="flex items-center gap-2">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9 text-muted-foreground hover:text-red-600 hover:bg-red-500/10 transition-all rounded-lg"
                            onClick={() => window.open('https://supabase.com/dashboard/account/tokens', '_blank')}
                          >
                            <Key className="h-4.5 w-4.5" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent side="left" className="bg-popover border-2">
                          <p className="text-xs font-semibold">Access Tokens</p>
                        </TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9 text-muted-foreground hover:text-red-600 hover:bg-red-500/10 transition-all rounded-lg"
                            onClick={() => window.open(getSupabaseDashboardUrl('/database/settings', formData.project_ref || activeConfig?.project_ref), '_blank')}
                          >
                            <Database className="h-4.5 w-4.5" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent side="left" className="bg-popover border-2">
                          <p className="text-xs font-semibold">Database Settings</p>
                        </TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9 text-muted-foreground hover:text-red-600 hover:bg-red-500/10 transition-all rounded-lg"
                            onClick={() => window.open(getSupabaseDashboardUrl('/settings/jwt', formData.project_ref || activeConfig?.project_ref), '_blank')}
                          >
                            <Lock className="h-4.5 w-4.5" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent side="left" className="bg-popover border-2">
                          <p className="text-xs font-semibold">JWT Keys</p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </TooltipProvider>
                </div>
              </CardHeader>
              <CardContent className="pt-7 px-6 pb-6">
                {credentials && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FieldEditor
                      label="Senha do Banco de Dados"
                      fieldName="database_password"
                      value={credentials.database_password}
                      credentialId={credentials.id}
                      placeholder="Senha do PostgreSQL"
                      description="Senha do banco de dados PostgreSQL"
                      isPassword
                      isEncrypted={credentials.is_encrypted}
                      onUpdate={refetch}
                    />
                    <FieldEditor
                      label="Connection String"
                      fieldName="connection_string"
                      value={credentials.connection_string}
                      credentialId={credentials.id}
                      placeholder="postgresql://..."
                      description="String de conexão completa do PostgreSQL"
                      isPassword
                      isEncrypted={credentials.is_encrypted}
                      onUpdate={refetch}
                    />
                    <FieldEditor
                      label="Access Token"
                      fieldName="access_token"
                      value={credentials.access_token}
                      credentialId={credentials.id}
                      placeholder="Access Token do Supabase"
                      description="Token de acesso do Supabase"
                      isPassword
                      isEncrypted={credentials.is_encrypted}
                      onUpdate={refetch}
                    />
                    <FieldEditor
                      label="Personal Access Token"
                      fieldName="personal_access_token"
                      value={credentials.personal_access_token}
                      credentialId={credentials.id}
                      placeholder="Personal Access Token"
                      description="Token de acesso pessoal do Supabase"
                      isPassword
                      isEncrypted={credentials.is_encrypted}
                      onUpdate={refetch}
                    />
                    <FieldEditor
                      label="JWT Secret"
                      fieldName="jwt_secret"
                      value={credentials.jwt_secret}
                      credentialId={credentials.id}
                      placeholder="JWT Secret Key"
                      description="Chave secreta JWT do Supabase"
                      isPassword
                      isEncrypted={credentials.is_encrypted}
                      onUpdate={refetch}
                    />
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Ações Principais */}
            <Card className="border-2 border-primary/30 shadow-xl bg-gradient-to-br from-primary/10 via-primary/5 to-background hover:shadow-2xl transition-all duration-300">
              <CardHeader className="pb-5 border-b-2 border-primary/20 px-6 pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 border-2 border-primary/30 shadow-lg">
                    <Settings className="h-6 w-6 text-primary" />
                  </div>
                  <div className="flex-1">
                    <CardTitle className="text-xl font-bold text-foreground mb-1.5">Ações e Testes</CardTitle>
                    <CardDescription className="text-sm mt-1.5 font-medium">Testar conexão e validar credenciais do sistema</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-7 px-6 pb-6">
                <Alert className="mb-6 border-2 border-blue-500/30 bg-gradient-to-r from-blue-500/10 to-transparent shadow-sm">
                  <Info className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  <AlertDescription className="text-sm text-blue-800 dark:text-blue-300 font-semibold">
                    Cada campo é salvo individualmente quando você clica em "Salvar" no próprio campo. Todas as alterações são registradas no histórico de auditoria com valor anterior e novo valor.
                  </AlertDescription>
                </Alert>
                <div className="flex flex-wrap gap-4">
                  <Button 
                    variant="outline" 
                    onClick={handleTestConnection} 
                    disabled={isTesting}
                    size="lg"
                    className="flex-1 min-w-[220px] h-12 text-base font-semibold border-2 hover:border-primary/50 hover:bg-primary/10 transition-all"
                  >
                    {isTesting ? (
                      <>
                        <Loader2 className="h-5 w-5 mr-2.5 animate-spin" />
                        Testando...
                      </>
                    ) : (
                      <>
                        <TestTube className="h-5 w-5 mr-2.5" />
                        Testar Conexão
                      </>
                    )}
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={handleTestEncryption}
                    size="lg"
                    className="flex-1 min-w-[220px] h-12 text-base font-semibold border-2 hover:border-primary/50 hover:bg-primary/10 transition-all"
                  >
                    <Lock className="h-5 w-5 mr-2.5" />
                    Testar Criptografia
                  </Button>
                </div>

                {/* Resultado do Teste */}
                {testResult && (
                  <Alert 
                    variant={testResult.success ? 'default' : 'destructive'} 
                    className="mt-6 border-2 shadow-lg"
                  >
                    {testResult.success ? (
                      <CheckCircle2 className="h-5 w-5" />
                    ) : (
                      <XCircle className="h-5 w-5" />
                    )}
                    <AlertDescription>
                      <div className="font-bold text-base mb-3">{testResult.message}</div>
                      {testResult.details && (
                        <div className="mt-3">
                          <pre className="text-xs bg-muted/70 p-4 rounded-xl overflow-x-auto border-2 border-border/60 font-mono">
                            {JSON.stringify(testResult.details, null, 2)}
                          </pre>
                        </div>
                      )}
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Aba: URLs Derivadas */}
          <TabsContent value="urls" className="space-y-8 mt-8">
            <Card className="border-2 border-green-500/30 shadow-xl bg-gradient-to-br from-green-50/50 via-background to-background dark:from-green-950/20 dark:via-background dark:to-background hover:shadow-2xl transition-all duration-300">
              <CardHeader className="pb-5 border-b-2 border-green-500/20 px-6 pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-gradient-to-br from-green-500/20 to-green-500/10 border-2 border-green-500/30 shadow-lg">
                    <Globe className="h-6 w-6 text-green-600 dark:text-green-400" />
                  </div>
                  <div className="flex-1">
                    <CardTitle className="text-xl font-bold text-foreground mb-1.5">URLs Derivadas</CardTitle>
                    <CardDescription className="text-sm mt-1.5 font-medium">
                      URLs geradas automaticamente a partir da URL base do projeto
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-7 px-6 pb-6">
                {credentials ? (
                  <div className="grid grid-cols-1 gap-4">
                    {[
                      { label: 'REST API', value: credentials.rest_url, icon: '🔌' },
                      { label: 'Meta API', value: credentials.meta_url, icon: '📊' },
                      { label: 'Auth API', value: credentials.auth_url, icon: '🔐' },
                      { label: 'Storage API', value: credentials.storage_url, icon: '📦' },
                      { label: 'Functions API', value: credentials.functions_url, icon: '⚡' },
                      { label: 'Realtime', value: credentials.realtime_url, icon: '🔄' },
                    ].map(({ label, value, icon }) => (
                      <div 
                        key={label}
                        className="flex items-center justify-between p-5 rounded-xl bg-muted/40 border-2 border-border/60 hover:bg-muted/60 hover:border-green-500/30 transition-all duration-200 group shadow-sm hover:shadow-md"
                      >
                        <div className="flex items-center gap-4 flex-1 min-w-0">
                          <span className="text-2xl flex-shrink-0">{icon}</span>
                          <div className="flex-1 min-w-0">
                            <div className="text-base font-bold mb-1.5 text-foreground">{label}</div>
                            <code className="text-sm text-muted-foreground break-all font-mono bg-muted/50 px-3 py-1.5 rounded-lg border border-border/50">
                              {value || 'N/A'}
                            </code>
                          </div>
                        </div>
                        {value && (
                          <div className="flex gap-2 flex-shrink-0">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-9 px-3 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-green-500/10"
                              onClick={() => copyToClipboard(value, label)}
                            >
                              <Copy className="h-4 w-4 mr-1.5" />
                              Copiar
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-9 px-3 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-green-500/10"
                              onClick={() => window.open(value, '_blank')}
                            >
                              <ExternalLink className="h-4 w-4 mr-1.5" />
                              Abrir
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <Alert className="border-2 border-blue-500/30 bg-blue-500/10">
                    <Info className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    <AlertDescription className="text-sm font-semibold text-blue-800 dark:text-blue-300">
                      Nenhuma credencial configurada. Configure as credenciais básicas para ver as URLs derivadas.
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Aba: Avançado */}
          <TabsContent value="advanced" className="space-y-8 mt-8">
            <Card className="border-2 border-purple-500/30 shadow-xl bg-gradient-to-br from-purple-50/50 via-background to-background dark:from-purple-950/20 dark:via-background dark:to-background hover:shadow-2xl transition-all duration-300">
              <CardHeader className="pb-5 border-b-2 border-purple-500/20 px-6 pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-gradient-to-br from-purple-500/20 to-purple-500/10 border-2 border-purple-500/30 shadow-lg">
                    <Settings className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                  </div>
                  <div className="flex-1">
                    <CardTitle className="text-xl font-bold text-foreground mb-1.5">Configurações Avançadas</CardTitle>
                    <CardDescription className="text-sm mt-1.5 font-medium">
                      Opções de segurança, metadados e configurações adicionais do sistema
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-7 px-6 pb-6 space-y-8">
                {/* Segurança */}
                <div className="space-y-5">
                  <h3 className="text-base font-bold text-foreground flex items-center gap-2.5 pb-2 border-b-2 border-border/60">
                    <Shield className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                    Segurança
                  </h3>
                  <div className="space-y-4 pl-2">
                    <div className="flex items-center justify-between p-5 rounded-xl bg-muted/40 border-2 border-border/60 hover:border-purple-500/30 transition-all shadow-sm">
                      <div className="space-y-1 flex-1">
                        <Label className="text-base font-bold">Criptografia Ativada</Label>
                        <p className="text-sm text-muted-foreground font-medium">
                          Campos sensíveis serão criptografados usando AES-256 antes de salvar no banco
                        </p>
                      </div>
                      <Switch
                        checked={formData.is_encrypted || false}
                        onCheckedChange={(checked) => setFormData({ ...formData, is_encrypted: checked })}
                        className="scale-110"
                      />
                    </div>
                    <div className="flex items-center justify-between p-5 rounded-xl bg-muted/40 border-2 border-border/60 hover:border-purple-500/30 transition-all shadow-sm">
                      <div className="space-y-1 flex-1">
                        <Label className="text-base font-bold">Conexão Ativa</Label>
                        <p className="text-sm text-muted-foreground font-medium">
                          Ativar ou desativar o uso desta configuração no sistema
                        </p>
                      </div>
                      <Switch
                        checked={formData.enabled !== false}
                        onCheckedChange={(checked) => setFormData({ ...formData, enabled: checked })}
                        className="scale-110"
                      />
                    </div>
                  </div>
                </div>

                <Separator className="my-6" />

                {/* Links Úteis do Supabase Dashboard */}
                <div className="space-y-5">
                  <h3 className="text-base font-bold text-foreground flex items-center gap-2.5 pb-3 border-b-2 border-border/60">
                    <ExternalLink className="h-5 w-5 text-primary" />
                    Links Úteis do Supabase Dashboard
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    <Button
                      variant="outline"
                      size="lg"
                      className="h-auto py-4 px-4 flex flex-col items-center gap-2.5 hover:bg-primary/10 hover:border-primary/50 transition-all border-2 shadow-sm hover:shadow-md"
                      onClick={() => window.open('https://supabase.com/dashboard/account/tokens', '_blank')}
                    >
                      <Key className="h-5 w-5 text-primary" />
                      <span className="text-sm font-bold text-center leading-tight">Access Tokens</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="lg"
                      className="h-auto py-4 px-4 flex flex-col items-center gap-2.5 hover:bg-primary/10 hover:border-primary/50 transition-all border-2 shadow-sm hover:shadow-md"
                      onClick={() => window.open('https://supabase.com/dashboard/project/soaajmlthzewgdqlcwuj/database/settings', '_blank')}
                    >
                      <Database className="h-5 w-5 text-primary" />
                      <span className="text-sm font-bold text-center leading-tight">Database Settings</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="lg"
                      className="h-auto py-4 px-4 flex flex-col items-center gap-2.5 hover:bg-primary/10 hover:border-primary/50 transition-all border-2 shadow-sm hover:shadow-md"
                      onClick={() => window.open('https://supabase.com/dashboard/project/soaajmlthzewgdqlcwuj/settings/general', '_blank')}
                    >
                      <Settings className="h-5 w-5 text-primary" />
                      <span className="text-sm font-bold text-center leading-tight">Project Settings</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="lg"
                      className="h-auto py-4 px-4 flex flex-col items-center gap-2.5 hover:bg-primary/10 hover:border-primary/50 transition-all border-2 shadow-sm hover:shadow-md"
                      onClick={() => window.open('https://supabase.com/dashboard/project/soaajmlthzewgdqlcwuj/settings/api-keys', '_blank')}
                    >
                      <Key className="h-5 w-5 text-primary" />
                      <span className="text-sm font-bold text-center leading-tight">API Keys</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="lg"
                      className="h-auto py-4 px-4 flex flex-col items-center gap-2.5 hover:bg-primary/10 hover:border-primary/50 transition-all border-2 shadow-sm hover:shadow-md"
                      onClick={() => window.open('https://supabase.com/dashboard/project/soaajmlthzewgdqlcwuj/settings/jwt', '_blank')}
                    >
                      <Lock className="h-5 w-5 text-primary" />
                      <span className="text-sm font-bold text-center leading-tight">JWT Keys</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="lg"
                      className="h-auto py-4 px-4 flex flex-col items-center gap-2.5 hover:bg-primary/10 hover:border-primary/50 transition-all border-2 shadow-sm hover:shadow-md"
                      onClick={() => window.open('https://supabase.com/dashboard/sign-in', '_blank')}
                    >
                      <Shield className="h-5 w-5 text-primary" />
                      <span className="text-sm font-bold text-center leading-tight">Sign In</span>
                    </Button>
                  </div>
                  <Alert className="border-2 border-blue-500/30 bg-gradient-to-r from-blue-500/10 to-transparent shadow-sm">
                    <Info className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    <AlertDescription className="text-sm font-semibold text-blue-800 dark:text-blue-300">
                      <strong>Dica:</strong> Use estes links para acessar rapidamente as configurações do Supabase Dashboard onde você pode encontrar todas as credenciais necessárias.
                    </AlertDescription>
                  </Alert>
                </div>

                <Separator className="my-6" />

                {/* Metadados */}
                <div className="space-y-5">
                  <h3 className="text-base font-bold text-foreground flex items-center gap-2.5 pb-2 border-b-2 border-border/60">
                    <Info className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                    Metadados
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pl-2">
                    <div className="space-y-2.5">
                      <Label htmlFor="region" className="text-base font-bold">Região</Label>
                      <Input
                        id="region"
                        value={formData.region || ''}
                        onChange={(e) => setFormData({ ...formData, region: e.target.value })}
                        placeholder="us-east-1"
                        className="font-mono text-sm h-11 border-2"
                      />
                      <p className="text-xs text-muted-foreground font-medium">
                        Região do servidor Supabase
                      </p>
                    </div>
                    <div className="space-y-2.5">
                      <Label htmlFor="environment" className="text-base font-bold">Ambiente</Label>
                      <Input
                        id="environment"
                        value={formData.environment || 'production'}
                        onChange={(e) => setFormData({ ...formData, environment: e.target.value })}
                        placeholder="production"
                        className="font-mono text-sm h-11 border-2"
                      />
                      <p className="text-xs text-muted-foreground font-medium">
                        Ambiente de execução (production, staging, development)
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Aba: Auditoria */}
          <TabsContent value="audit" className="mt-6">
            <SupabaseCredentialsAuditLogs credentialId={credentials?.id} limit={50} />
          </TabsContent>
        </Tabs>
      )}

      {/* Visualização Read-Only para Lovable */}
      {configSource === 'lovable' && (
        <Tabs defaultValue="credentials" className="space-y-8">
          <TabsList className="grid w-full grid-cols-4 h-14 bg-muted/60 p-1.5 rounded-xl border-2 border-border/60 shadow-md">
            <TabsTrigger value="credentials" className="flex items-center gap-2.5 text-base font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md transition-all">
              <Key className="h-5 w-5" />
              Credenciais
            </TabsTrigger>
            <TabsTrigger value="urls" className="flex items-center gap-2.5 text-base font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md transition-all">
              <Globe className="h-5 w-5" />
              URLs
            </TabsTrigger>
            <TabsTrigger value="advanced" className="flex items-center gap-2.5 text-base font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md transition-all">
              <Settings className="h-5 w-5" />
              Avançado
            </TabsTrigger>
            <TabsTrigger value="info" className="flex items-center gap-2.5 text-base font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md transition-all">
              <Info className="h-5 w-5" />
              Informações
            </TabsTrigger>
          </TabsList>

          {/* Aba: Credenciais Lovable */}
          <TabsContent value="credentials" className="space-y-8 mt-8">
            {/* Seção: Informações Básicas */}
            <Card className="border-2 border-blue-500/30 shadow-xl bg-gradient-to-br from-blue-50/50 via-background to-background dark:from-blue-950/20 dark:via-background dark:to-background hover:shadow-2xl transition-all duration-300">
              <CardHeader className="pb-5 border-b-2 border-blue-500/20 px-6 pt-6">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 flex-1">
                    <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500/20 to-blue-500/10 border-2 border-blue-500/30 shadow-lg">
                      <Database className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div className="flex-1">
                      <CardTitle className="text-xl font-bold text-foreground mb-1.5 flex items-center gap-2">
                        Informações Básicas
                        <Badge variant="secondary" className="text-xs font-bold px-2 py-0.5">Somente Leitura</Badge>
                      </CardTitle>
                      <CardDescription className="text-sm mt-1.5 font-medium">URL e identificação do projeto (gerado pelo Lovable)</CardDescription>
                    </div>
                  </div>
                  <TooltipProvider>
                    <div className="flex items-center gap-2">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9 text-muted-foreground hover:text-blue-600 hover:bg-blue-500/10 transition-all rounded-lg"
                            onClick={() => window.open(getSupabaseDashboardUrl('/settings/general', lovableConfig.project_ref), '_blank')}
                          >
                            <Settings className="h-4.5 w-4.5" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent side="left" className="bg-popover border-2">
                          <p className="text-xs font-semibold">Project Settings</p>
                        </TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9 text-muted-foreground hover:text-blue-600 hover:bg-blue-500/10 transition-all rounded-lg"
                            onClick={() => window.open(getSupabaseDashboardUrl('/database/settings', lovableConfig.project_ref), '_blank')}
                          >
                            <Database className="h-4.5 w-4.5" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent side="left" className="bg-popover border-2">
                          <p className="text-xs font-semibold">Database Settings</p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </TooltipProvider>
                </div>
              </CardHeader>
              <CardContent className="pt-7 px-6 pb-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2.5">
                    <Label className="text-base font-bold flex items-center gap-2">
                      URL do Projeto
                      <span className="text-red-500">*</span>
                    </Label>
                    <div className="relative">
                      <Input
                        value={lovableConfig.url || ''}
                        readOnly
                        className="pr-12 font-mono text-sm h-11 bg-muted/50 cursor-not-allowed border-2"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-1 top-1/2 -translate-y-1/2 h-8 px-3 hover:bg-blue-500/10"
                        onClick={() => copyToClipboard(lovableConfig.url, 'URL')}
                      >
                        <Copy className="h-4 w-4 mr-1" />
                        Copiar
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground font-medium">
                      Gerado automaticamente pelo Lovable
                    </p>
                  </div>
                  <div className="space-y-2.5">
                    <Label className="text-base font-bold flex items-center gap-2">
                      Project Name
                    </Label>
                    <Input
                      value={(lovableConfig as unknown).project_name || 'N/A'}
                      readOnly
                      className="font-mono text-sm h-11 bg-muted/50 cursor-not-allowed border-2"
                    />
                    <p className="text-xs text-muted-foreground font-medium">
                      Não disponível no Lovable
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2.5">
                    <Label className="text-base font-bold flex items-center gap-2">
                      Project Reference
                      <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      value={lovableConfig.project_ref || ''}
                      readOnly
                      className="font-mono text-sm h-11 bg-muted/50 cursor-not-allowed border-2"
                    />
                    <p className="text-xs text-muted-foreground font-medium">
                      Extraído automaticamente da URL
                    </p>
                  </div>
                  <div className="space-y-2.5">
                    <Label className="text-base font-bold flex items-center gap-2">
                      Project ID
                    </Label>
                    <Input
                      value={lovableConfig.project_id || lovableConfig.project_ref || ''}
                      readOnly
                      className="font-mono text-sm h-11 bg-muted/50 cursor-not-allowed border-2"
                    />
                    <p className="text-xs text-muted-foreground font-medium">
                      Geralmente igual ao Project Reference
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Seção: Chaves de Autenticação */}
            <Card className="border-border/50 shadow-md hover:shadow-lg transition-shadow border-blue-500/20">
              <CardHeader className="pb-4 border-b border-border/50">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 flex-1">
                    <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 shadow-sm">
                      <Key className="h-5 w-5 text-amber-500" />
                    </div>
                    <div className="flex-1">
                      <CardTitle className="text-lg font-bold flex items-center gap-2">
                        Chaves de Autenticação
                        <Badge variant="secondary" className="text-xs">Somente Leitura</Badge>
                      </CardTitle>
                      <CardDescription className="mt-1">Legacy API Keys e novas API Keys do Supabase (geradas pelo Lovable)</CardDescription>
                    </div>
                  </div>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-primary hover:bg-primary/10"
                          onClick={() => window.open(getSupabaseDashboardUrl('/settings/api-keys', lovableConfig.project_ref), '_blank')}
                        >
                          <Key className="h-3.5 w-3.5" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="left">
                        <p className="text-xs">API Keys</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
              </CardHeader>
              <CardContent className="pt-6 space-y-6">
                {/* Legacy API Keys */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b border-border/50">
                    <Badge variant="outline" className="text-xs">LEGACY</Badge>
                    <h3 className="text-sm font-semibold text-muted-foreground">Legacy API Keys (Compatibilidade)</h3>
                  </div>
                  <div className="space-y-4 pl-4">
                    <div className="space-y-2">
                      <Label className="text-sm font-semibold flex items-center gap-2">
                        Chave Anônima (anon/public)
                        <span className="text-red-500">*</span>
                        <Badge variant="secondary" className="text-[10px]">LEGACY</Badge>
                      </Label>
                      <div className="relative">
                        <Input
                          type={showPasswords.anon_key ? 'text' : 'password'}
                          value={lovableConfig.anon_key || ''}
                          readOnly
                          className="pr-20 font-mono text-xs bg-muted/50 cursor-not-allowed"
                        />
                        <div className="absolute right-1 top-1/2 -translate-y-1/2 flex gap-1">
                          {lovableConfig.anon_key && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2"
                              onClick={() => copyToClipboard(lovableConfig.anon_key, 'Chave Anônima')}
                            >
                              <Copy className="h-3 w-3" />
                            </Button>
                          )}
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2"
                            onClick={() => togglePasswordVisibility('anon_key')}
                          >
                            {showPasswords.anon_key ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                          </Button>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Legacy API Key pública - mantida para compatibilidade
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-sm font-semibold flex items-center gap-2">
                        Chave Service Role
                        <Badge variant="outline" className="ml-2 text-[10px]">NÃO DISPONÍVEL</Badge>
                        <Badge variant="secondary" className="text-[10px]">LEGACY</Badge>
                      </Label>
                      <div className="relative">
                        <Input
                          value="Não disponível no Lovable"
                          readOnly
                          disabled
                          className="font-mono text-xs bg-muted/30 cursor-not-allowed opacity-60"
                        />
                      </div>
                      <Alert className="border-amber-500/20 bg-amber-500/5">
                        <AlertCircle className="h-3 w-3 text-amber-500" />
                        <AlertDescription className="text-xs text-amber-700 dark:text-amber-400">
                          A chave Service Role não está disponível nas configurações do Lovable por questões de segurança.
                          Configure uma credencial personalizada para usar esta chave.
                        </AlertDescription>
                      </Alert>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Novas API Keys */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b border-border/50">
                    <Badge variant="default" className="text-xs bg-green-500">NOVO</Badge>
                    <h3 className="text-sm font-semibold text-foreground">Novas API Keys (Recomendado)</h3>
                  </div>
                  <div className="space-y-4 pl-4">
                    <div className="space-y-2">
                      <Label className="text-sm font-semibold flex items-center gap-2">
                        Publishable Key
                        <Badge variant="default" className="ml-2 text-[10px] bg-green-500">RECOMENDADO</Badge>
                      </Label>
                      <div className="relative">
                        <Input
                          type={showPasswords.publishable_key ? 'text' : 'password'}
                          value={lovableConfig.publishable_key || ''}
                          readOnly
                          className="pr-20 font-mono text-xs bg-muted/50 cursor-not-allowed"
                        />
                        <div className="absolute right-1 top-1/2 -translate-y-1/2 flex gap-1">
                          {lovableConfig.publishable_key && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2"
                              onClick={() => copyToClipboard(lovableConfig.publishable_key, 'Publishable Key')}
                            >
                              <Copy className="h-3 w-3" />
                            </Button>
                          )}
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2"
                            onClick={() => togglePasswordVisibility('publishable_key')}
                          >
                            {showPasswords.publishable_key ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                          </Button>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Nova API Key pública do Supabase - substitui anon_key nas novas versões
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-sm font-semibold flex items-center gap-2">
                        Secret Key
                        <Badge variant="outline" className="ml-2 text-[10px]">NÃO DISPONÍVEL</Badge>
                        <Badge variant="default" className="text-[10px] bg-green-500">RECOMENDADO</Badge>
                      </Label>
                      <div className="relative">
                        <Input
                          value="Não disponível no Lovable"
                          readOnly
                          disabled
                          className="font-mono text-xs bg-muted/30 cursor-not-allowed opacity-60"
                        />
                      </div>
                      <Alert className="border-green-500/20 bg-green-500/5">
                        <AlertCircle className="h-3 w-3 text-green-500" />
                        <AlertDescription className="text-xs text-green-700 dark:text-green-400">
                          A Secret Key não está disponível nas configurações do Lovable por questões de segurança.
                          Configure uma credencial personalizada para usar esta chave.
                        </AlertDescription>
                      </Alert>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Seção: Senhas e Tokens */}
            <Card className="border-border/50 shadow-md hover:shadow-lg transition-shadow border-blue-500/20">
              <CardHeader className="pb-4 border-b border-border/50">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 flex-1">
                    <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 shadow-sm">
                      <Lock className="h-5 w-5 text-red-500" />
                    </div>
                    <div className="flex-1">
                      <CardTitle className="text-lg font-bold flex items-center gap-2">
                        Senhas e Tokens Sensíveis
                        <Badge variant="secondary" className="text-xs">Somente Leitura</Badge>
                      </CardTitle>
                      <CardDescription className="mt-1">Credenciais adicionais (não disponíveis no Lovable)</CardDescription>
                    </div>
                  </div>
                  <TooltipProvider>
                    <div className="flex items-center gap-1.5">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-primary hover:bg-primary/10"
                            onClick={() => window.open('https://supabase.com/dashboard/account/tokens', '_blank')}
                          >
                            <Key className="h-3.5 w-3.5" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent side="left">
                          <p className="text-xs">Access Tokens</p>
                        </TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-primary hover:bg-primary/10"
                            onClick={() => window.open(getSupabaseDashboardUrl('/database/settings', lovableConfig.project_ref), '_blank')}
                          >
                            <Database className="h-3.5 w-3.5" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent side="left">
                          <p className="text-xs">Database Settings</p>
                        </TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-primary hover:bg-primary/10"
                            onClick={() => window.open(getSupabaseDashboardUrl('/settings/jwt', lovableConfig.project_ref), '_blank')}
                          >
                            <Lock className="h-3.5 w-3.5" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent side="left">
                          <p className="text-xs">JWT Keys</p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </TooltipProvider>
                </div>
              </CardHeader>
              <CardContent className="pt-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold">Senha do Banco de Dados</Label>
                    <Input
                      value="Não disponível no Lovable"
                      readOnly
                      disabled
                      className="font-mono text-xs bg-muted/30 cursor-not-allowed opacity-60"
                    />
                    <p className="text-xs text-muted-foreground">
                      Configure credencial personalizada para usar
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold">Access Token</Label>
                    <Input
                      value="Não disponível no Lovable"
                      readOnly
                      disabled
                      className="font-mono text-xs bg-muted/30 cursor-not-allowed opacity-60"
                    />
                    <p className="text-xs text-muted-foreground">
                      Configure credencial personalizada para usar
                    </p>
                  </div>
                </div>
                <Alert className="border-blue-500/20 bg-blue-500/5">
                  <Info className="h-4 w-4 text-blue-500" />
                  <AlertDescription className="text-blue-700 dark:text-blue-400">
                    Campos sensíveis como senhas e tokens não estão disponíveis nas configurações do Lovable.
                    Para usar estes campos, alterne para <strong>"Personalizada"</strong> e configure suas credenciais.
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Aba: URLs Derivadas Lovable */}
          <TabsContent value="urls" className="space-y-6 mt-6">
            <Card className="border-border/50 shadow-md hover:shadow-lg transition-shadow border-blue-500/20">
              <CardHeader className="pb-4 border-b border-border/50">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-green-500/10 border border-green-500/20 shadow-sm">
                    <Globe className="h-5 w-5 text-green-500" />
                  </div>
                  <div className="flex-1">
                    <CardTitle className="text-lg font-bold flex items-center gap-2">
                      URLs Derivadas
                      <Badge variant="secondary" className="text-xs">Somente Leitura</Badge>
                    </CardTitle>
                    <CardDescription className="mt-1">
                      URLs geradas automaticamente a partir da URL base do projeto Lovable
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="grid grid-cols-1 gap-3">
                  {[
                    { label: 'REST API', value: lovableConfig.rest_url, icon: '🔌' },
                    { label: 'Meta API', value: lovableConfig.meta_url, icon: '📊' },
                    { label: 'Auth API', value: lovableConfig.auth_url, icon: '🔐' },
                    { label: 'Storage API', value: lovableConfig.storage_url, icon: '📦' },
                    { label: 'Functions API', value: lovableConfig.functions_url, icon: '⚡' },
                    { label: 'Realtime', value: lovableConfig.realtime_url, icon: '🔄' },
                  ].map(({ label, value, icon }) => (
                    <div 
                      key={label}
                      className="flex items-center justify-between p-4 rounded-lg bg-muted/30 border border-border/50 hover:bg-muted/50 transition-colors group"
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <span className="text-xl flex-shrink-0">{icon}</span>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-semibold mb-1">{label}</div>
                          <code className="text-xs text-muted-foreground break-all font-mono">
                            {value || 'N/A'}
                          </code>
                        </div>
                      </div>
                      {value && (
                        <div className="flex gap-1 flex-shrink-0">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => copyToClipboard(value, label)}
                          >
                            <Copy className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => window.open(value, '_blank')}
                          >
                            <ExternalLink className="h-3 w-3" />
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Aba: Avançado Lovable */}
          <TabsContent value="advanced" className="space-y-6 mt-6">
            <Card className="border-border/50 shadow-md hover:shadow-lg transition-shadow border-blue-500/20">
              <CardHeader className="pb-4 border-b border-border/50">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20 shadow-sm">
                    <Settings className="h-5 w-5 text-purple-500" />
                  </div>
                  <div className="flex-1">
                    <CardTitle className="text-lg font-bold flex items-center gap-2">
                      Configurações Avançadas
                      <Badge variant="secondary" className="text-xs">Somente Leitura</Badge>
                    </CardTitle>
                    <CardDescription className="mt-1">
                      Metadados e configurações geradas automaticamente pelo Lovable
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-6 space-y-6">
                {/* Status */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                    <Shield className="h-4 w-4" />
                    Status
                  </h3>
                  <div className="space-y-4 pl-6">
                    <div className="flex items-center justify-between p-4 rounded-lg bg-muted/30 border border-border/50">
                      <div className="space-y-0.5 flex-1">
                        <Label className="text-sm font-semibold">Conexão Ativa</Label>
                        <p className="text-xs text-muted-foreground">
                          Status da configuração Lovable
                        </p>
                      </div>
                      <Badge variant={lovableConfig.enabled ? 'default' : 'secondary'}>
                        {lovableConfig.enabled ? 'Ativa' : 'Inativa'}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between p-4 rounded-lg bg-muted/30 border border-border/50">
                      <div className="space-y-0.5 flex-1">
                        <Label className="text-sm font-semibold">Somente Leitura</Label>
                        <p className="text-xs text-muted-foreground">
                          Configurações geradas automaticamente não podem ser editadas
                        </p>
                      </div>
                      <Badge variant="secondary">
                        {lovableConfig.read_only ? 'Sim' : 'Não'}
                      </Badge>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Metadados */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                    <Info className="h-4 w-4" />
                    Metadados
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pl-6">
                    <div className="space-y-2">
                      <Label className="text-sm font-semibold">Região</Label>
                      <Input
                        value={lovableConfig.region || 'N/A'}
                        readOnly
                        className="font-mono text-sm bg-muted/50 cursor-not-allowed"
                      />
                      <p className="text-xs text-muted-foreground">
                        Região do servidor Supabase
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm font-semibold">Ambiente</Label>
                      <Input
                        value={lovableConfig.environment || 'production'}
                        readOnly
                        className="font-mono text-sm bg-muted/50 cursor-not-allowed"
                      />
                      <p className="text-xs text-muted-foreground">
                        Ambiente de execução
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm font-semibold">Gerenciado Por</Label>
                      <Input
                        value={lovableConfig.managed_by || 'Lovable'}
                        readOnly
                        className="font-mono text-sm bg-muted/50 cursor-not-allowed"
                      />
                      <p className="text-xs text-muted-foreground">
                        Sistema que gerencia estas configurações
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm font-semibold">Gerado Automaticamente</Label>
                      <Input
                        value={lovableConfig.auto_generated ? 'Sim' : 'Não'}
                        readOnly
                        className="font-mono text-sm bg-muted/50 cursor-not-allowed"
                      />
                      <p className="text-xs text-muted-foreground">
                        Se foi gerado automaticamente
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Aba: Informações */}
          <TabsContent value="info" className="mt-6">
            <Card className="border-border/50 shadow-md hover:shadow-lg transition-shadow border-blue-500/20">
              <CardHeader className="pb-4 border-b border-border/50">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 shadow-sm">
                    <Info className="h-5 w-5 text-blue-500" />
                  </div>
                  <div className="flex-1">
                    <CardTitle className="text-lg font-bold">Sobre as Configurações Lovable</CardTitle>
                    <CardDescription className="mt-1">
                      Informações sobre a origem e uso das configurações geradas automaticamente
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-6 space-y-4">
                <Alert className="border-blue-500/20 bg-blue-500/5">
                  <Info className="h-4 w-4 text-blue-500" />
                  <AlertDescription className="text-blue-700 dark:text-blue-400">
                    <div className="space-y-2">
                      <p className="font-semibold">Configurações Geradas Automaticamente</p>
                      <p className="text-sm">
                        As configurações Lovable são geradas automaticamente pelo sistema e não podem ser editadas.
                        Elas são carregadas do arquivo <code className="text-xs bg-muted/50 px-1 py-0.5 rounded">staticClient.ts</code>.
                      </p>
                    </div>
                  </AlertDescription>
                </Alert>

                <div className="space-y-3">
                  <div className="p-4 rounded-lg bg-muted/30 border border-border/50">
                    <div className="text-sm font-semibold mb-2">Campos Disponíveis</div>
                    <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-3 w-3 text-green-500" />
                        URL do Projeto
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-3 w-3 text-green-500" />
                        Project Reference
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-3 w-3 text-green-500" />
                        Chave Anônima
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-3 w-3 text-green-500" />
                        URLs Derivadas
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-3 w-3 text-green-500" />
                        Região
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-3 w-3 text-green-500" />
                        Ambiente
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-lg bg-muted/30 border border-border/50">
                    <div className="text-sm font-semibold mb-2">Campos Não Disponíveis</div>
                    <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <XCircle className="h-3 w-3 text-red-500" />
                        Service Role Key
                      </div>
                      <div className="flex items-center gap-2">
                        <XCircle className="h-3 w-3 text-red-500" />
                        Database Password
                      </div>
                      <div className="flex items-center gap-2">
                        <XCircle className="h-3 w-3 text-red-500" />
                        Access Token
                      </div>
                      <div className="flex items-center gap-2">
                        <XCircle className="h-3 w-3 text-red-500" />
                        Connection String
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                      Para usar estes campos, configure uma credencial personalizada.
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t">
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => setConfigSource('custom')}
                  >
                    <Database className="h-4 w-4 mr-2" />
                    Alternar para Configuração Personalizada
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
