import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { useTheme } from "next-themes";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { 
  Settings, 
  User, 
  Zap, 
  Shield, 
  Bell, 
  Palette, 
  Database,
  Save,
  ArrowLeft,
  CheckCircle
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import MetaAdsIntegration from "@/components/integrations/MetaAdsIntegration";
import GoogleAdsIntegration from "@/components/integrations/GoogleAdsIntegration";

interface CompanySettings {
  name: string;
  code: string;
}

interface UserSettings {
  name: string;
  email: string;
  role: string;
}

interface NotificationSettings {
  email_notifications: boolean;
  push_notifications: boolean;
  low_stock_alerts: boolean;
  order_updates: boolean;
}

interface SystemSettings {
  theme: string;
  language: string;
  timezone: string;
}

const Configuracoes = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("perfil");
  const [metaAdsConnected, setMetaAdsConnected] = useState(false);
  const [googleAdsConnected, setGoogleAdsConnected] = useState(false);
  const [approvalDialogOpen, setApprovalDialogOpen] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState("");
  const { theme, setTheme } = useTheme();

  const { register: registerUser, handleSubmit: handleSubmitUser, setValue: setUserValue } = useForm<UserSettings>();
  const { register: registerCompany, handleSubmit: handleSubmitCompany, setValue: setCompanyValue } = useForm<CompanySettings>();
  const { register: registerSystem, handleSubmit: handleSubmitSystem, setValue: setSystemValue, control: systemControl } = useForm<SystemSettings>({
    defaultValues: {
      theme: theme || 'system',
      language: 'pt-br',
      timezone: 'america/sao_paulo'
    }
  });

  // Fetch user profile
  const { data: userProfile } = useQuery({
    queryKey: ['user-profile'],
    queryFn: async () => {
      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('profiles')
        .select(`
          *,
          companies:company_id (name, code)
        `)
        .eq('user_id', user.user?.id)
        .single();

      if (profile) {
        setUserValue('name', profile.name);
        setUserValue('email', profile.email);
        setUserValue('role', profile.role);
        
        if (profile.companies) {
          setCompanyValue('name', profile.companies.name);
          setCompanyValue('code', profile.companies.code);
        }
      }

      return profile;
    }
  });

  // Update user profile mutation
  const updateUserMutation = useMutation({
    mutationFn: async (data: UserSettings) => {
      const { data: user } = await supabase.auth.getUser();
      const { error } = await supabase
        .from('profiles')
        .update({
          name: data.name,
          email: data.email
        })
        .eq('user_id', user.user?.id);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Perfil atualizado",
        description: "Suas informações foram salvas com sucesso.",
      });
      queryClient.invalidateQueries({ queryKey: ['user-profile'] });
    },
    onError: (error) => {
      toast({
        title: "Erro ao atualizar perfil",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const onSubmitUser = (data: UserSettings) => {
    updateUserMutation.mutate(data);
  };

  const handleMetaAdsConnect = (accessToken: string) => {
    setMetaAdsConnected(true);
    // In production, store the token securely and validate it
  };

  const handleMetaAdsDisconnect = () => {
    setMetaAdsConnected(false);
  };

  const handleGoogleAdsConnect = (clientId: string, clientSecret: string) => {
    setGoogleAdsConnected(true);
    // In production, store credentials securely and validate them
  };

  const handleGoogleAdsDisconnect = () => {
    setGoogleAdsConnected(false);
  };

  // System settings mutation
  const updateSystemMutation = useMutation({
    mutationFn: async (data: SystemSettings) => {
      // Apply theme immediately
      if (data.theme) {
        setTheme(data.theme);
      }
      
      // Store other settings in localStorage
      const { theme: _, ...otherSettings } = data;
      localStorage.setItem('systemSettings', JSON.stringify(otherSettings));
      
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 500));
      
      return data;
    },
    onSuccess: () => {
      toast({
        title: "Configurações salvas",
        description: "As configurações do sistema foram atualizadas com sucesso.",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao salvar configurações",
        description: "Não foi possível salvar as configurações do sistema.",
        variant: "destructive",
      });
    }
  });

  const onSubmitSystem = (data: SystemSettings) => {
    updateSystemMutation.mutate(data);
  };

  // Check if user is admin
  const isAdmin = userProfile?.role === 'admin_grupo' || userProfile?.role === 'superadmin';

  // Approval mutation
  const approveUserMutation = useMutation({
    mutationFn: async (companySelection: string) => {
      const { data: user } = await supabase.auth.getUser();
      const { error } = await supabase
        .from('profiles')
        .update({
          status: 'approved',
          approved_at: new Date().toISOString(),
          approved_by: user.user?.id
        })
        .eq('user_id', user.user?.id);

      if (error) throw error;
      
      // Log the company selection (in production, you might want to store this)
      console.log('User approved for company:', companySelection);
    },
    onSuccess: () => {
      toast({
        title: "Cadastro aprovado",
        description: `Usuário aprovado para ${selectedCompany} com sucesso.`,
      });
      setApprovalDialogOpen(false);
      setSelectedCompany("");
      queryClient.invalidateQueries({ queryKey: ['user-profile'] });
    },
    onError: (error) => {
      toast({
        title: "Erro na aprovação",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const handleApproval = () => {
    if (!selectedCompany) {
      toast({
        title: "Seleção obrigatória",
        description: "Selecione uma empresa antes de aprovar o cadastro.",
        variant: "destructive",
      });
      return;
    }
    approveUserMutation.mutate(selectedCompany);
  };

  return (
    <div className="min-h-screen bg-background p-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-3">
            <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Button>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-blue-500 to-cyan-500 flex items-center justify-center">
              <Settings className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-3xl font-bold">Configurações</h1>
          </div>
        </div>
        <p className="text-muted-foreground">
          Gerencie suas configurações de perfil, empresa e sistema
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="perfil" className="flex items-center gap-2">
            <User className="w-4 h-4" />
            Perfil
          </TabsTrigger>
          <TabsTrigger value="integracoes" className="flex items-center gap-2">
            <Zap className="w-4 h-4" />
            Integrações
          </TabsTrigger>
          <TabsTrigger value="seguranca" className="flex items-center gap-2">
            <Shield className="w-4 h-4" />
            Segurança
          </TabsTrigger>
          <TabsTrigger value="notificacoes" className="flex items-center gap-2">
            <Bell className="w-4 h-4" />
            Notificações
          </TabsTrigger>
          <TabsTrigger value="sistema" className="flex items-center gap-2">
            <Database className="w-4 h-4" />
            Sistema
          </TabsTrigger>
          {isAdmin && (
            <TabsTrigger value="aprovacao" className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4" />
              Aprovação
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="perfil" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5" />
                Informações Pessoais
              </CardTitle>
              <CardDescription>
                Atualize suas informações de perfil
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitUser(onSubmitUser)} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Nome Completo</Label>
                    <Input
                      id="name"
                      {...registerUser("name", { required: true })}
                      placeholder="Seu nome completo"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">E-mail</Label>
                    <Input
                      id="email"
                      type="email"
                      {...registerUser("email", { required: true })}
                      placeholder="seu@email.com"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="role">Função</Label>
                    <Input
                      id="role"
                      {...registerUser("role")}
                      disabled
                      placeholder="Sua função no sistema"
                    />
                  </div>
                </div>

                <Separator />

                <div className="flex justify-end">
                  <Button 
                    type="submit" 
                    disabled={updateUserMutation.isPending}
                    className="flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" />
                    {updateUserMutation.isPending ? "Salvando..." : "Salvar Alterações"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="integracoes" className="space-y-6">
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold mb-2">Integrações de Marketing</h3>
              <p className="text-muted-foreground mb-6">
                Conecte suas plataformas de anúncios para visualizar métricas em tempo real
              </p>
            </div>
            
            <MetaAdsIntegration
              isConnected={metaAdsConnected}
              onConnect={handleMetaAdsConnect}
              onDisconnect={handleMetaAdsDisconnect}
            />
            
            <GoogleAdsIntegration
              isConnected={googleAdsConnected}
              onConnect={handleGoogleAdsConnect}
              onDisconnect={handleGoogleAdsDisconnect}
            />
          </div>
        </TabsContent>

        <TabsContent value="seguranca" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5" />
                Segurança
              </CardTitle>
              <CardDescription>
                Gerencie suas configurações de segurança
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div>
                  <h4 className="text-sm font-medium">Alterar Senha</h4>
                  <p className="text-sm text-muted-foreground mb-2">
                    Para alterar sua senha, você será redirecionado para a tela de autenticação.
                  </p>
                  <Button variant="outline">
                    Alterar Senha
                  </Button>
                </div>

                <Separator />

                <div>
                  <h4 className="text-sm font-medium">Sessões Ativas</h4>
                  <p className="text-sm text-muted-foreground mb-2">
                    Gerencie suas sessões ativas no sistema.
                  </p>
                  <Button variant="outline">
                    Ver Sessões
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notificacoes" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="w-5 h-5" />
                Preferências de Notificação
              </CardTitle>
              <CardDescription>
                Configure como deseja receber notificações
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Notificações por E-mail</Label>
                    <p className="text-sm text-muted-foreground">
                      Receba notificações importantes por e-mail
                    </p>
                  </div>
                  <Switch defaultChecked />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Notificações Push</Label>
                    <p className="text-sm text-muted-foreground">
                      Receba notificações em tempo real no navegador
                    </p>
                  </div>
                  <Switch defaultChecked />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Alertas de Estoque Baixo</Label>
                    <p className="text-sm text-muted-foreground">
                      Seja notificado quando produtos estiverem com estoque baixo
                    </p>
                  </div>
                  <Switch defaultChecked />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Atualizações de Pedidos</Label>
                    <p className="text-sm text-muted-foreground">
                      Receba notificações sobre mudanças de status dos pedidos
                    </p>
                  </div>
                  <Switch defaultChecked />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sistema" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="w-5 h-5" />
                Configurações do Sistema
              </CardTitle>
              <CardDescription>
                Configurações gerais do sistema
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitSystem(onSubmitSystem)} className="space-y-4">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Tema</Label>
                    <Controller
                      name="theme"
                      control={systemControl}
                      render={({ field }) => (
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione o tema" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="light">Claro</SelectItem>
                            <SelectItem value="dark">Escuro</SelectItem>
                            <SelectItem value="system">Sistema</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Idioma</Label>
                    <Controller
                      name="language"
                      control={systemControl}
                      render={({ field }) => (
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione o idioma" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pt-br">Português (Brasil)</SelectItem>
                            <SelectItem value="en">English</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Fuso Horário</Label>
                    <Controller
                      name="timezone"
                      control={systemControl}
                      render={({ field }) => (
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione o fuso horário" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="america/sao_paulo">América/São Paulo</SelectItem>
                            <SelectItem value="america/new_york">América/Nova York</SelectItem>
                            <SelectItem value="europe/london">Europa/Londres</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                </div>

                <Separator />

                <div className="flex justify-end">
                  <Button 
                    type="submit" 
                    disabled={updateSystemMutation.isPending}
                    className="flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" />
                    {updateSystemMutation.isPending ? "Salvando..." : "Salvar Configurações"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {isAdmin && (
          <TabsContent value="aprovacao" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5" />
                  Aprovação de Cadastro
                </CardTitle>
                <CardDescription>
                  Aprove cadastros de usuários e defina a empresa correspondente
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-4">
                  <div>
                    <h4 className="text-sm font-medium">Aprovação de Usuários</h4>
                    <p className="text-sm text-muted-foreground mb-4">
                      Aprove novos cadastros e defina se o usuário pertence à Barão Madeiras ou Barão Móveis.
                    </p>
                    
                    <Dialog open={approvalDialogOpen} onOpenChange={setApprovalDialogOpen}>
                      <DialogTrigger asChild>
                        <Button className="flex items-center gap-2">
                          <CheckCircle className="w-4 h-4" />
                          Aprovar Cadastro
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-[500px]">
                        <DialogHeader>
                          <DialogTitle>Aprovação de Cadastro</DialogTitle>
                          <DialogDescription>
                            Revise as informações do usuário e selecione a empresa correspondente.
                          </DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-6 py-4">
                          {/* Profile and Company Information Section */}
                          <div className="space-y-4">
                            <h4 className="text-sm font-medium text-foreground">Informações do Perfil</h4>
                            <div className="bg-muted/30 p-4 rounded-lg space-y-3">
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <Label className="text-xs text-muted-foreground">Nome</Label>
                                  <p className="text-sm font-medium">{userProfile?.name || 'N/A'}</p>
                                </div>
                                <div>
                                  <Label className="text-xs text-muted-foreground">E-mail</Label>
                                  <p className="text-sm font-medium">{userProfile?.email || 'N/A'}</p>
                                </div>
                                <div>
                                  <Label className="text-xs text-muted-foreground">Função</Label>
                                  <p className="text-sm font-medium">{userProfile?.role || 'N/A'}</p>
                                </div>
                                <div>
                                  <Label className="text-xs text-muted-foreground">Status</Label>
                                  <p className="text-sm font-medium">{userProfile?.status || 'N/A'}</p>
                                </div>
                              </div>
                              {userProfile?.companies && (
                                <div className="pt-2 border-t border-border">
                                  <Label className="text-xs text-muted-foreground">Empresa Atual</Label>
                                  <p className="text-sm font-medium">{userProfile.companies.name} ({userProfile.companies.code})</p>
                                </div>
                              )}
                            </div>
                          </div>

                          <Separator />

                          {/* Company Selection */}
                          <div className="space-y-2">
                            <Label htmlFor="company-select">Aprovar para Empresa</Label>
                            <Select value={selectedCompany} onValueChange={setSelectedCompany}>
                              <SelectTrigger>
                                <SelectValue placeholder="Selecione a empresa" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="barao-madeiras">Barão Madeiras</SelectItem>
                                <SelectItem value="barao-moveis">Barão Móveis</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        <DialogFooter>
                          <Button variant="outline" onClick={() => setApprovalDialogOpen(false)}>
                            Cancelar
                          </Button>
                          <Button 
                            onClick={handleApproval}
                            disabled={approveUserMutation.isPending || !selectedCompany}
                            className="flex items-center gap-2"
                          >
                            <CheckCircle className="w-4 h-4" />
                            {approveUserMutation.isPending ? "Aprovando..." : "Aprovar"}
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
};

export default Configuracoes;