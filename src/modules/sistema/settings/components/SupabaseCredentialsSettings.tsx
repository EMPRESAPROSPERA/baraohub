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
  Loader2, 
  Database, 
  Key, 
  Lock, 
  Shield, 
  CheckCircle2, 
  XCircle, 
  AlertCircle,
  Save,
  RefreshCw,
  Eye,
  EyeOff,
  TestTube,
  Globe,
  Settings,
  History,
  Info,
  Copy,
  ExternalLink,
  Sparkles,
  HelpCircle
} from 'lucide-react';
import { getLovableConfig } from '@/modules/sistema/configs/lovable-loader';
import { toast } from 'sonner';
import { SupabaseCredentialsAuditLogs } from '@/core/systems/database/components/SupabaseCredentialsAuditLogs';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/core/ui/library/tooltip';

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
  const [formData, setFormData] = useState<any>({});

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

  const handleSave = async () => {
    try {
      if (credentials) {
        // Atualizar existente
        await updateCredentials(credentials.id, formData);
        toast.success('Credenciais atualizadas com sucesso!');
      } else {
        // Criar novo
        await saveCredentials(formData);
        toast.success('Credenciais salvas com sucesso!');
        await refetch();
      }
    } catch (error: any) {
      toast.error(`Erro ao salvar: ${error.message}`);
    }
  };

  const handleTestConnection = async () => {
    try {
      await testConnection();
      if (testResult?.success) {
        toast.success('Conexão testada com sucesso!');
      } else {
        toast.error(`Teste falhou: ${testResult?.message || 'Erro desconhecido'}`);
      }
    } catch (error: any) {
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
    } catch (error: any) {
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
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header Principal com Seletor de Fonte */}
      <Card className="border-border/50 shadow-lg bg-gradient-to-br from-background to-muted/20">
        <CardHeader className="pb-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-4 flex-1">
              <div className="p-3 rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20">
                <Database className="h-6 w-6 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <CardTitle className="text-2xl font-bold mb-1 flex items-center gap-2">
                  Configurações Supabase
                  <Badge 
                    variant={isUsingCustom ? 'default' : 'secondary'} 
                    className="ml-2 font-semibold"
                  >
                    {isUsingCustom ? 'Personalizada' : 'Lovable'}
                  </Badge>
                </CardTitle>
                <CardDescription className="text-base mt-1">
                  Gerencie todas as credenciais e configurações de conexão com o banco de dados Supabase
                </CardDescription>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Seletor de Fonte com Design Melhorado */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Settings className="h-4 w-4 text-muted-foreground" />
              <Label className="text-sm font-semibold">Fonte de Configuração</Label>
            </div>
            <div className="flex gap-3">
              <Button
                variant={configSource === 'lovable' ? 'default' : 'outline'}
                size="lg"
                onClick={() => setConfigSource('lovable')}
                className={`flex-1 h-12 transition-all ${
                  configSource === 'lovable' 
                    ? 'shadow-md scale-[1.02]' 
                    : 'hover:scale-[1.01]'
                }`}
              >
                <Globe className="h-4 w-4 mr-2" />
                Lovable
              </Button>
              <Button
                variant={configSource === 'custom' ? 'default' : 'outline'}
                size="lg"
                onClick={() => setConfigSource('custom')}
                disabled={!credentials && configSource === 'custom'}
                className={`flex-1 h-12 transition-all ${
                  configSource === 'custom' 
                    ? 'shadow-md scale-[1.02]' 
                    : 'hover:scale-[1.01]'
                }`}
              >
                <Database className="h-4 w-4 mr-2" />
                Personalizada
              </Button>
            </div>
            <div className="flex items-start gap-2 p-3 rounded-lg bg-muted/50 border border-border/50">
              <Info className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
              <p className="text-xs text-muted-foreground leading-relaxed">
                {configSource === 'lovable' 
                  ? 'Usando configurações geradas automaticamente pelo Lovable. Estas configurações são somente leitura e não podem ser editadas.'
                  : 'Usando configurações personalizadas armazenadas no banco de dados. Você pode editar e salvar estas configurações.'}
              </p>
            </div>
          </div>

          {/* Status da Configuração Ativa */}
          {activeConfig && (
            <Alert className="border-primary/20 bg-primary/5">
              <CheckCircle2 className="h-4 w-4 text-primary" />
              <AlertDescription className="flex items-center justify-between">
                <span className="font-medium text-foreground">
                  Configuração <strong>{configSource === 'lovable' ? 'Lovable' : 'Personalizada'}</strong> ativa
                </span>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="font-mono text-xs">
                    {activeConfig.project_ref || 'N/A'}
                  </Badge>
                  {activeConfig.url && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 px-2"
                      onClick={() => copyToClipboard(activeConfig.url, 'URL')}
                    >
                      <Copy className="h-3 w-3" />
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
        <Tabs defaultValue="credentials" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 h-12 bg-muted/50 p-1">
            <TabsTrigger value="credentials" className="flex items-center gap-2">
              <Key className="h-4 w-4" />
              Credenciais
            </TabsTrigger>
            <TabsTrigger value="urls" className="flex items-center gap-2">
              <Globe className="h-4 w-4" />
              URLs
            </TabsTrigger>
            <TabsTrigger value="advanced" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Avançado
            </TabsTrigger>
            <TabsTrigger value="audit" className="flex items-center gap-2">
              <History className="h-4 w-4" />
              Auditoria
            </TabsTrigger>
          </TabsList>

          {/* Aba: Credenciais */}
          <TabsContent value="credentials" className="space-y-6 mt-6">
            {/* Seção: Informações Básicas */}
            <Card className="border-border/50 shadow-md hover:shadow-lg transition-shadow">
              <CardHeader className="pb-4 border-b border-border/50">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 flex-1">
                    <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 shadow-sm">
                      <Database className="h-5 w-5 text-blue-500" />
                    </div>
                    <div className="flex-1">
                      <CardTitle className="text-lg font-bold">Informações Básicas</CardTitle>
                      <CardDescription className="mt-1">URL e identificação do projeto</CardDescription>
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
                            onClick={() => window.open(getSupabaseDashboardUrl('/settings/general', formData.project_ref || activeConfig?.project_ref), '_blank')}
                          >
                            <Settings className="h-3.5 w-3.5" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent side="left">
                          <p className="text-xs">Project Settings</p>
                        </TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-primary hover:bg-primary/10"
                            onClick={() => window.open(getSupabaseDashboardUrl('/database/settings', formData.project_ref || activeConfig?.project_ref), '_blank')}
                          >
                            <Database className="h-3.5 w-3.5" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent side="left">
                          <p className="text-xs">Database Settings</p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </TooltipProvider>
                </div>
              </CardHeader>
              <CardContent className="pt-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="url" className="text-sm font-semibold flex items-center gap-2">
                      URL do Projeto
                      <span className="text-red-500">*</span>
                    </Label>
                    <div className="relative">
                      <Input
                        id="url"
                        value={formData.url || ''}
                        onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                        placeholder="https://seu-projeto.supabase.co"
                        className="pr-10 font-mono text-sm"
                      />
                      {formData.url && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-1 top-1/2 -translate-y-1/2 h-7 px-2"
                          onClick={() => copyToClipboard(formData.url, 'URL')}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Encontre em: Supabase Dashboard → Settings → API
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="project_ref" className="text-sm font-semibold flex items-center gap-2">
                      Project Reference
                      <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="project_ref"
                      value={formData.project_ref || ''}
                      onChange={(e) => setFormData({ ...formData, project_ref: e.target.value })}
                      placeholder="seu-projeto-ref"
                      className="font-mono text-sm"
                    />
                    <p className="text-xs text-muted-foreground">
                      Extraído automaticamente da URL
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Seção: Chaves de Autenticação */}
            <Card className="border-border/50 shadow-md hover:shadow-lg transition-shadow">
              <CardHeader className="pb-4 border-b border-border/50">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 flex-1">
                    <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 shadow-sm">
                      <Key className="h-5 w-5 text-amber-500" />
                    </div>
                    <div className="flex-1">
                      <CardTitle className="text-lg font-bold">Chaves de Autenticação</CardTitle>
                      <CardDescription className="mt-1">Legacy API Keys e novas API Keys do Supabase</CardDescription>
                    </div>
                  </div>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-primary hover:bg-primary/10"
                          onClick={() => window.open(getSupabaseDashboardUrl('/settings/api-keys', formData.project_ref || activeConfig?.project_ref), '_blank')}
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
                      <Label htmlFor="anon_key" className="text-sm font-semibold flex items-center gap-2">
                        Chave Anônima (anon/public)
                        <span className="text-red-500">*</span>
                        <Badge variant="secondary" className="text-[10px]">LEGACY</Badge>
                      </Label>
                      <div className="relative">
                        <Input
                          id="anon_key"
                          type={showPasswords.anon_key ? 'text' : 'password'}
                          value={formData.anon_key || ''}
                          onChange={(e) => setFormData({ ...formData, anon_key: e.target.value })}
                          placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                          className="pr-20 font-mono text-xs"
                        />
                        <div className="absolute right-1 top-1/2 -translate-y-1/2 flex gap-1">
                          {formData.anon_key && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2"
                              onClick={() => copyToClipboard(formData.anon_key, 'Chave Anônima')}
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
                      <Label htmlFor="service_role_key" className="text-sm font-semibold flex items-center gap-2">
                        Chave Service Role
                        <Badge variant="destructive" className="ml-2 text-[10px]">SENSÍVEL</Badge>
                        <Badge variant="secondary" className="text-[10px]">LEGACY</Badge>
                      </Label>
                      <div className="relative">
                        <Input
                          id="service_role_key"
                          type={showPasswords.service_role_key ? 'text' : 'password'}
                          value={formData.service_role_key || ''}
                          onChange={(e) => setFormData({ ...formData, service_role_key: e.target.value })}
                          placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                          className="pr-20 font-mono text-xs"
                        />
                        <div className="absolute right-1 top-1/2 -translate-y-1/2 flex gap-1">
                          {formData.service_role_key && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2"
                              onClick={() => copyToClipboard(formData.service_role_key, 'Service Role Key')}
                            >
                              <Copy className="h-3 w-3" />
                            </Button>
                          )}
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2"
                            onClick={() => togglePasswordVisibility('service_role_key')}
                          >
                            {showPasswords.service_role_key ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                          </Button>
                        </div>
                      </div>
                      <Alert className="border-amber-500/20 bg-amber-500/5">
                        <AlertCircle className="h-3 w-3 text-amber-500" />
                        <AlertDescription className="text-xs text-amber-700 dark:text-amber-400">
                          Legacy API Key com acesso total ao banco. Use apenas em Edge Functions e mantenha segura.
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
                      <Label htmlFor="publishable_key" className="text-sm font-semibold flex items-center gap-2">
                        Publishable Key
                        <Badge variant="default" className="ml-2 text-[10px] bg-green-500">RECOMENDADO</Badge>
                      </Label>
                      <div className="relative">
                        <Input
                          id="publishable_key"
                          type={showPasswords.publishable_key ? 'text' : 'password'}
                          value={formData.publishable_key || ''}
                          onChange={(e) => setFormData({ ...formData, publishable_key: e.target.value })}
                          placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                          className="pr-20 font-mono text-xs"
                        />
                        <div className="absolute right-1 top-1/2 -translate-y-1/2 flex gap-1">
                          {formData.publishable_key && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2"
                              onClick={() => copyToClipboard(formData.publishable_key, 'Publishable Key')}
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
                      <Label htmlFor="secret_key" className="text-sm font-semibold flex items-center gap-2">
                        Secret Key
                        <Badge variant="destructive" className="ml-2 text-[10px]">SENSÍVEL</Badge>
                        <Badge variant="default" className="text-[10px] bg-green-500">RECOMENDADO</Badge>
                      </Label>
                      <div className="relative">
                        <Input
                          id="secret_key"
                          type={showPasswords.secret_key ? 'text' : 'password'}
                          value={formData.secret_key || ''}
                          onChange={(e) => setFormData({ ...formData, secret_key: e.target.value })}
                          placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                          className="pr-20 font-mono text-xs"
                        />
                        <div className="absolute right-1 top-1/2 -translate-y-1/2 flex gap-1">
                          {formData.secret_key && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2"
                              onClick={() => copyToClipboard(formData.secret_key, 'Secret Key')}
                            >
                              <Copy className="h-3 w-3" />
                            </Button>
                          )}
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2"
                            onClick={() => togglePasswordVisibility('secret_key')}
                          >
                            {showPasswords.secret_key ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                          </Button>
                        </div>
                      </div>
                      <Alert className="border-green-500/20 bg-green-500/5">
                        <AlertCircle className="h-3 w-3 text-green-500" />
                        <AlertDescription className="text-xs text-green-700 dark:text-green-400">
                          Nova API Key secreta do Supabase - substitui service_role_key nas novas versões. Use apenas em Edge Functions e mantenha segura.
                        </AlertDescription>
                      </Alert>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Seção: Credenciais de Login */}
            <Card className="border-border/50 shadow-md hover:shadow-lg transition-shadow">
              <CardHeader className="pb-4 border-b border-border/50">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 flex-1">
                    <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 shadow-sm">
                      <Lock className="h-5 w-5 text-indigo-500" />
                    </div>
                    <div className="flex-1">
                      <CardTitle className="text-lg font-bold">Credenciais de Login</CardTitle>
                      <CardDescription className="mt-1">Login e senha do Supabase ou PostgreSQL</CardDescription>
                    </div>
                  </div>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-primary hover:bg-primary/10"
                          onClick={() => window.open('https://supabase.com/dashboard/sign-in', '_blank')}
                        >
                          <Shield className="h-3.5 w-3.5" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="left">
                        <p className="text-xs">Sign In</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
              </CardHeader>
              <CardContent className="pt-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="login" className="text-sm font-semibold">
                      Login / Username
                    </Label>
                    <div className="relative">
                      <Input
                        id="login"
                        type="text"
                        value={formData.login || ''}
                        onChange={(e) => setFormData({ ...formData, login: e.target.value })}
                        placeholder="usuário@exemplo.com ou postgres"
                        className="pr-10 font-mono text-sm"
                      />
                      {formData.login && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-1 top-1/2 -translate-y-1/2 h-7 px-2"
                          onClick={() => copyToClipboard(formData.login, 'Login')}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Login do Supabase Dashboard ou usuário do PostgreSQL
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password" className="text-sm font-semibold">
                      Senha de Login
                    </Label>
                    <div className="relative">
                      <Input
                        id="password"
                        type={showPasswords.password ? 'text' : 'password'}
                        value={formData.password || ''}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        placeholder="Senha de login"
                        className="pr-20 font-mono text-xs"
                      />
                      <div className="absolute right-1 top-1/2 -translate-y-1/2 flex gap-1">
                        {formData.password && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2"
                            onClick={() => copyToClipboard(formData.password, 'Senha')}
                          >
                            <Copy className="h-3 w-3" />
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2"
                          onClick={() => togglePasswordVisibility('password')}
                        >
                          {showPasswords.password ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                        </Button>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Senha correspondente ao login acima
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Seção: Senhas e Tokens */}
            <Card className="border-border/50 shadow-md hover:shadow-lg transition-shadow">
              <CardHeader className="pb-4 border-b border-border/50">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 flex-1">
                    <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 shadow-sm">
                      <Lock className="h-5 w-5 text-red-500" />
                    </div>
                    <div className="flex-1">
                      <CardTitle className="text-lg font-bold">Senhas e Tokens Sensíveis</CardTitle>
                      <CardDescription className="mt-1">Credenciais adicionais para acesso completo</CardDescription>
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
                            onClick={() => window.open(getSupabaseDashboardUrl('/database/settings', formData.project_ref || activeConfig?.project_ref), '_blank')}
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
                            onClick={() => window.open(getSupabaseDashboardUrl('/settings/jwt', formData.project_ref || activeConfig?.project_ref), '_blank')}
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
                    <Label htmlFor="database_password" className="text-sm font-semibold">
                      Senha do Banco de Dados
                    </Label>
                    <div className="relative">
                      <Input
                        id="database_password"
                        type={showPasswords.database_password ? 'text' : 'password'}
                        value={formData.database_password || ''}
                        onChange={(e) => setFormData({ ...formData, database_password: e.target.value })}
                        placeholder="Senha do PostgreSQL"
                        className="pr-20 font-mono text-xs"
                      />
                      <div className="absolute right-1 top-1/2 -translate-y-1/2 flex gap-1">
                        {formData.database_password && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2"
                            onClick={() => copyToClipboard(formData.database_password, 'Senha')}
                          >
                            <Copy className="h-3 w-3" />
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2"
                          onClick={() => togglePasswordVisibility('database_password')}
                        >
                          {showPasswords.database_password ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                        </Button>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="access_token" className="text-sm font-semibold">
                      Access Token
                    </Label>
                    <div className="relative">
                      <Input
                        id="access_token"
                        type={showPasswords.access_token ? 'text' : 'password'}
                        value={formData.access_token || ''}
                        onChange={(e) => setFormData({ ...formData, access_token: e.target.value })}
                        placeholder="Access Token do Supabase"
                        className="pr-20 font-mono text-xs"
                      />
                      <div className="absolute right-1 top-1/2 -translate-y-1/2 flex gap-1">
                        {formData.access_token && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2"
                            onClick={() => copyToClipboard(formData.access_token, 'Access Token')}
                          >
                            <Copy className="h-3 w-3" />
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2"
                          onClick={() => togglePasswordVisibility('access_token')}
                        >
                          {showPasswords.access_token ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Ações Principais */}
            <Card className="border-primary/20 shadow-lg bg-gradient-to-br from-primary/5 via-background to-muted/20">
              <CardHeader className="pb-4 border-b border-border/50">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-primary/10 border border-primary/20 shadow-sm">
                    <Save className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <CardTitle className="text-lg font-bold">Ações</CardTitle>
                    <CardDescription className="mt-1">Salvar, testar conexão e validar credenciais</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="flex flex-wrap gap-3">
                  <Button 
                    onClick={handleSave} 
                    disabled={isSaving}
                    size="lg"
                    className="flex-1 min-w-[200px] shadow-md hover:shadow-lg transition-all"
                  >
                    {isSaving ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Salvando...
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4 mr-2" />
                        Salvar Credenciais
                      </>
                    )}
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={handleTestConnection} 
                    disabled={isTesting}
                    size="lg"
                    className="flex-1 min-w-[200px]"
                  >
                    {isTesting ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Testando...
                      </>
                    ) : (
                      <>
                        <TestTube className="h-4 w-4 mr-2" />
                        Testar Conexão
                      </>
                    )}
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={handleTestEncryption}
                    size="lg"
                    className="flex-1 min-w-[200px]"
                  >
                    <Lock className="h-4 w-4 mr-2" />
                    Testar Criptografia
                  </Button>
                </div>

                {/* Resultado do Teste */}
                {testResult && (
                  <Alert 
                    variant={testResult.success ? 'default' : 'destructive'} 
                    className="mt-4 border-2"
                  >
                    {testResult.success ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <XCircle className="h-4 w-4" />
                    )}
                    <AlertDescription>
                      <div className="font-semibold mb-2">{testResult.message}</div>
                      {testResult.details && (
                        <div className="mt-2">
                          <pre className="text-xs bg-muted/50 p-3 rounded-lg overflow-x-auto border border-border/50">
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
          <TabsContent value="urls" className="space-y-6 mt-6">
            <Card className="border-border/50 shadow-md hover:shadow-lg transition-shadow">
              <CardHeader className="pb-4 border-b border-border/50">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-green-500/10 border border-green-500/20 shadow-sm">
                    <Globe className="h-5 w-5 text-green-500" />
                  </div>
                  <div className="flex-1">
                    <CardTitle className="text-lg font-bold">URLs Derivadas</CardTitle>
                    <CardDescription className="mt-1">
                      URLs geradas automaticamente a partir da URL base do projeto
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                {credentials ? (
                  <div className="grid grid-cols-1 gap-3">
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
                ) : (
                  <Alert>
                    <Info className="h-4 w-4" />
                    <AlertDescription>
                      Nenhuma credencial configurada. Configure as credenciais básicas para ver as URLs derivadas.
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Aba: Avançado */}
          <TabsContent value="advanced" className="space-y-6 mt-6">
            <Card className="border-border/50 shadow-md hover:shadow-lg transition-shadow">
              <CardHeader className="pb-4 border-b border-border/50">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20 shadow-sm">
                    <Settings className="h-5 w-5 text-purple-500" />
                  </div>
                  <div className="flex-1">
                    <CardTitle className="text-lg font-bold">Configurações Avançadas</CardTitle>
                    <CardDescription className="mt-1">
                      Opções de segurança, metadados e configurações adicionais
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-6 space-y-6">
                {/* Segurança */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                    <Shield className="h-4 w-4" />
                    Segurança
                  </h3>
                  <div className="space-y-4 pl-6">
                    <div className="flex items-center justify-between p-4 rounded-lg bg-muted/30 border border-border/50">
                      <div className="space-y-0.5 flex-1">
                        <Label className="text-sm font-semibold">Criptografia Ativada</Label>
                        <p className="text-xs text-muted-foreground">
                          Campos sensíveis serão criptografados usando AES-256 antes de salvar no banco
                        </p>
                      </div>
                      <Switch
                        checked={formData.is_encrypted || false}
                        onCheckedChange={(checked) => setFormData({ ...formData, is_encrypted: checked })}
                      />
                    </div>
                    <div className="flex items-center justify-between p-4 rounded-lg bg-muted/30 border border-border/50">
                      <div className="space-y-0.5 flex-1">
                        <Label className="text-sm font-semibold">Conexão Ativa</Label>
                        <p className="text-xs text-muted-foreground">
                          Ativar ou desativar o uso desta configuração no sistema
                        </p>
                      </div>
                      <Switch
                        checked={formData.enabled !== false}
                        onCheckedChange={(checked) => setFormData({ ...formData, enabled: checked })}
                      />
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Links Úteis do Supabase Dashboard */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-foreground flex items-center gap-2 pb-2 border-b border-border/50">
                    <ExternalLink className="h-4 w-4 text-primary" />
                    Links Úteis do Supabase Dashboard
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-auto py-2.5 px-3 flex flex-col items-center gap-1.5 hover:bg-primary/10 hover:border-primary/30 transition-all"
                      onClick={() => window.open('https://supabase.com/dashboard/account/tokens', '_blank')}
                    >
                      <Key className="h-4 w-4 text-primary" />
                      <span className="text-xs font-medium text-center leading-tight">Access Tokens</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-auto py-2.5 px-3 flex flex-col items-center gap-1.5 hover:bg-primary/10 hover:border-primary/30 transition-all"
                      onClick={() => window.open('https://supabase.com/dashboard/project/soaajmlthzewgdqlcwuj/database/settings', '_blank')}
                    >
                      <Database className="h-4 w-4 text-primary" />
                      <span className="text-xs font-medium text-center leading-tight">Database Settings</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-auto py-2.5 px-3 flex flex-col items-center gap-1.5 hover:bg-primary/10 hover:border-primary/30 transition-all"
                      onClick={() => window.open('https://supabase.com/dashboard/project/soaajmlthzewgdqlcwuj/settings/general', '_blank')}
                    >
                      <Settings className="h-4 w-4 text-primary" />
                      <span className="text-xs font-medium text-center leading-tight">Project Settings</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-auto py-2.5 px-3 flex flex-col items-center gap-1.5 hover:bg-primary/10 hover:border-primary/30 transition-all"
                      onClick={() => window.open('https://supabase.com/dashboard/project/soaajmlthzewgdqlcwuj/settings/api-keys', '_blank')}
                    >
                      <Key className="h-4 w-4 text-primary" />
                      <span className="text-xs font-medium text-center leading-tight">API Keys</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-auto py-2.5 px-3 flex flex-col items-center gap-1.5 hover:bg-primary/10 hover:border-primary/30 transition-all"
                      onClick={() => window.open('https://supabase.com/dashboard/project/soaajmlthzewgdqlcwuj/settings/jwt', '_blank')}
                    >
                      <Lock className="h-4 w-4 text-primary" />
                      <span className="text-xs font-medium text-center leading-tight">JWT Keys</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-auto py-2.5 px-3 flex flex-col items-center gap-1.5 hover:bg-primary/10 hover:border-primary/30 transition-all"
                      onClick={() => window.open('https://supabase.com/dashboard/sign-in', '_blank')}
                    >
                      <Shield className="h-4 w-4 text-primary" />
                      <span className="text-xs font-medium text-center leading-tight">Sign In</span>
                    </Button>
                  </div>
                  <Alert className="border-blue-500/20 bg-blue-500/5 mt-4">
                    <Info className="h-4 w-4 text-blue-500" />
                    <AlertDescription className="text-xs text-blue-700 dark:text-blue-400">
                      <strong>Dica:</strong> Use estes links para acessar rapidamente as configurações do Supabase Dashboard onde você pode encontrar todas as credenciais necessárias.
                    </AlertDescription>
                  </Alert>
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
                      <Label htmlFor="region" className="text-sm font-semibold">Região</Label>
                      <Input
                        id="region"
                        value={formData.region || ''}
                        onChange={(e) => setFormData({ ...formData, region: e.target.value })}
                        placeholder="us-east-1"
                        className="font-mono text-sm"
                      />
                      <p className="text-xs text-muted-foreground">
                        Região do servidor Supabase
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="environment" className="text-sm font-semibold">Ambiente</Label>
                      <Input
                        id="environment"
                        value={formData.environment || 'production'}
                        onChange={(e) => setFormData({ ...formData, environment: e.target.value })}
                        placeholder="production"
                        className="font-mono text-sm"
                      />
                      <p className="text-xs text-muted-foreground">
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
        <Tabs defaultValue="credentials" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 h-12 bg-muted/50 p-1">
            <TabsTrigger value="credentials" className="flex items-center gap-2">
              <Key className="h-4 w-4" />
              Credenciais
            </TabsTrigger>
            <TabsTrigger value="urls" className="flex items-center gap-2">
              <Globe className="h-4 w-4" />
              URLs
            </TabsTrigger>
            <TabsTrigger value="advanced" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Avançado
            </TabsTrigger>
            <TabsTrigger value="info" className="flex items-center gap-2">
              <Info className="h-4 w-4" />
              Informações
            </TabsTrigger>
          </TabsList>

          {/* Aba: Credenciais Lovable */}
          <TabsContent value="credentials" className="space-y-6 mt-6">
            {/* Seção: Informações Básicas */}
            <Card className="border-border/50 shadow-md hover:shadow-lg transition-shadow border-blue-500/20">
              <CardHeader className="pb-4 border-b border-border/50">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 flex-1">
                    <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 shadow-sm">
                      <Database className="h-5 w-5 text-blue-500" />
                    </div>
                    <div className="flex-1">
                      <CardTitle className="text-lg font-bold flex items-center gap-2">
                        Informações Básicas
                        <Badge variant="secondary" className="text-xs">Somente Leitura</Badge>
                      </CardTitle>
                      <CardDescription className="mt-1">URL e identificação do projeto (gerado pelo Lovable)</CardDescription>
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
                            onClick={() => window.open(getSupabaseDashboardUrl('/settings/general', lovableConfig.project_ref), '_blank')}
                          >
                            <Settings className="h-3.5 w-3.5" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent side="left">
                          <p className="text-xs">Project Settings</p>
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
                    </div>
                  </TooltipProvider>
                </div>
              </CardHeader>
              <CardContent className="pt-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold flex items-center gap-2">
                      URL do Projeto
                      <span className="text-red-500">*</span>
                    </Label>
                    <div className="relative">
                      <Input
                        value={lovableConfig.url || ''}
                        readOnly
                        className="pr-10 font-mono text-sm bg-muted/50 cursor-not-allowed"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-1 top-1/2 -translate-y-1/2 h-7 px-2"
                        onClick={() => copyToClipboard(lovableConfig.url, 'URL')}
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Gerado automaticamente pelo Lovable
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold flex items-center gap-2">
                      Project Reference
                      <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      value={lovableConfig.project_ref || ''}
                      readOnly
                      className="font-mono text-sm bg-muted/50 cursor-not-allowed"
                    />
                    <p className="text-xs text-muted-foreground">
                      Extraído automaticamente da URL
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
