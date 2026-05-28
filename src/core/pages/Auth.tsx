// @ts-nocheck
import { useEffect, useState } from "react";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Eye, EyeOff, Shield, Sparkles, UserPlus } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/core/lib/supabase";
import baraoHubLogo from "@/assets/logo-barao-hub.png";
import { notifyCompanyChange, syncUserCompany } from "@/core/utils/companySync";

const LOGIN_TIMEOUT_MS = 15_000;
const PROFILE_TIMEOUT_MS = 10_000;
const COMPANIES_TIMEOUT_MS = 10_000;

const withTimeout = async <T,>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> => {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  const timeout = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error(`${label} demorou mais que o esperado. Verifique a conexão e tente novamente.`));
    }, timeoutMs);
  });

  try {
    return await Promise.race([promise, timeout]);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
};

const Auth = () => {
  console.log('[BOOT 40] Auth.tsx component start');

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [selectedCompany, setSelectedCompany] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("login");
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  const applyCompanyTheme = (companyCode: string) => {
    const root = document.documentElement;
    root.setAttribute('data-company', companyCode);
  };

  // Detectar empresa pela URL ou localStorage
  useEffect(() => {
    // Verificar se é uma rota específica de empresa de forma robusta
    const path = location.pathname.toLowerCase();
    let companyCode = '';
    
    if (path.includes('/moveis')) {
      companyCode = 'MOVEIS';
      console.log('🏢 [Auth] Rota /moveis detectada');
    } else if (path.includes('/madeiras')) {
      companyCode = 'MADEIRAS';
      console.log('🏢 [Auth] Rota /madeiras detectada');
    } else {
      // Rota genérica /auth - remover qualquer tema de empresa
      console.log('⚪ [Auth] Rota genérica - modo neutro');
      document.documentElement.removeAttribute('data-company');
      localStorage.removeItem('selected_company');
      setSelectedCompany('');
      return;
    }
    
    if (companyCode) {
      setSelectedCompany(companyCode);
      applyCompanyTheme(companyCode);
      // Salvar em localStorage para validação posterior
      localStorage.setItem('selected_company', companyCode);
    }
  }, [location.pathname]);

  // Definir título e subtítulo baseado na empresa selecionada
  const getCompanyInfo = () => {
    if (selectedCompany === 'MOVEIS') {
      return {
        title: 'Barão dos Móveis',
        subtitle: 'Sistema de Gestão - Móveis Planejados'
      };
    } else if (selectedCompany === 'MADEIRAS') {
      return {
        title: 'Barão das Madeiras',
        subtitle: 'Sistema de Gestão - Comércio de Madeiras'
      };
    } else {
      return {
        title: 'Grupo Barão',
        subtitle: 'Sistema de Gestão Empresarial'
      };
    }
  };

  const companyInfo = getCompanyInfo();

  useEffect(() => {
    // Verificar se usuário já está autenticado de forma inteligente
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        console.log('👤 [Auth] Sessão encontrada, validando perfil...');
        
        // Antes de redirecionar para /home, validar se o perfil está aprovado
        // Usamos cache aqui também para evitar redirecionamento lento se o contexto
        // já tiver validado.
        const isAuthorizedCache = localStorage.getItem('auth_is_authorized_cache') === 'true';
        
        if (isAuthorizedCache) {
          console.log('✅ [Auth] Autorização detectada no cache, redirecionando...');
          navigate('/home');
          return;
        }

        const { data: profile } = await supabase
          .from('vw_core_profiles')
          .select('status, role')
          .eq('user_id', session.user.id)
          .maybeSingle();

        if (profile && (profile.role === 'superadmin' || profile.status === 'approved')) {
          console.log('✅ [Auth] Perfil aprovado no banco, redirecionando...');
          // Sincronizar para processar qualquer selected_company nova
          await syncUserCompany();
          navigate('/home');
          return;
        } else {
          console.warn('⚠️ [Auth] Perfil não aprovado ou não encontrado. Mantendo na tela de login.');
        }
      } else {
        console.log('🎫 [Auth] Nenhuma sessão ativa encontrada.');
      }
    };
    
    checkAuth();

    // Aplicar tema baseado na empresa selecionada
    const preSelectedCompany = localStorage.getItem('selected_company');
    if (preSelectedCompany) {
      setSelectedCompany(preSelectedCompany);
      applyCompanyTheme(preSelectedCompany);
    }
  }, [navigate]);

  const handleCompanyChange = (companyCode: string) => {
    setSelectedCompany(companyCode);
    localStorage.setItem('selected_company', companyCode);
    applyCompanyTheme(companyCode);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      console.log('[LOGIN][1/5] signInWithPassword start', { email, selected: localStorage.getItem('selected_company') });
      const { data, error } = await withTimeout(
        supabase.auth.signInWithPassword({
          email,
          password,
        }),
        LOGIN_TIMEOUT_MS,
        "Login"
      );
      console.log('[LOGIN][1/5] signInWithPassword result', { userId: data?.user?.id, error });

      if (error) throw error;

      // Verificação de aprovação - usa .maybeSingle() para evitar erro quando perfil não existe
      console.log('[LOGIN][2/5] fetching vw_core_profiles for', data.user?.id);
      const { data: profile, error: profileError } = await withTimeout(
        supabase
          .from('vw_core_profiles')
          .select('status, role')
          .eq('user_id', data.user?.id)
          .maybeSingle(),
        PROFILE_TIMEOUT_MS,
        "Validação do perfil"
      );
      console.log('[LOGIN][2/5] profile result', { profile, profileError });

      if (profileError) {
        console.error('[LOGIN][2/5] Profile error:', profileError);
        toast({
          title: "Etapa 2: Erro ao buscar perfil",
          description: `vw_core_profiles falhou: ${profileError.message}`,
          variant: "destructive",
        });
        await supabase.auth.signOut();
        return;
      }

      if (!profile) {
        toast({
          title: "Etapa 2: Perfil não encontrado",
          description: "Nenhum registro em vw_core_profiles para este usuário. Contate o administrador.",
          variant: "destructive",
        });
        await supabase.auth.signOut();
        return;
      }

      if (profile.role !== 'superadmin' && profile.status !== 'approved') {
        toast({
          title: "Etapa 2: Aguardando aprovação",
          description: `Status atual: "${profile.status}", role: "${profile.role}". Sua conta precisa ser aprovada.`,
          variant: "destructive",
        });
        await supabase.auth.signOut();
        return;
      }

      // Buscar empresas via RPC uma unica vez no submit do login.
      console.log('[LOGIN][3/5] get_user_accessible_companies start');
      const { data: accessibleCompanies, error: companiesError } = await withTimeout(
        supabase.rpc('get_user_accessible_companies'),
        COMPANIES_TIMEOUT_MS,
        "Carregamento das empresas"
      );
      console.log('[LOGIN][3/5] accessibleCompanies', { accessibleCompanies, companiesError });

      if (companiesError) {
        console.error('[LOGIN][3/5] Erro RPC:', companiesError);
        toast({
          title: "Etapa 3: Erro ao carregar empresas",
          description: `get_user_accessible_companies falhou: ${companiesError.message}`,
          variant: "destructive",
        });
        await supabase.auth.signOut();
        return;
      }

      const userCompanies = (accessibleCompanies || []).map((c: unknown) => ({
        company_id: c.id,
        is_default: c.is_default,
        core_companies: {
          id: c.id,
          trade_name: c.trade_name,
          code: c.code
        }
      }));

      if (!userCompanies || userCompanies.length === 0) {
        toast({
          title: "Etapa 4: Sem empresas vinculadas",
          description: "Usuário não tem empresas vinculadas. Contate o administrador.",
          variant: "destructive",
        });
        await supabase.auth.signOut();
        return;
      }

      // Verificar qual empresa foi selecionada na tela inicial
      const selectedCompanyCode = localStorage.getItem('selected_company');
      const availableCodes = userCompanies.map(uc => (uc as unknown).core_companies?.code);
      console.log('[LOGIN][5/5] selectedCompanyCode', selectedCompanyCode, 'availableCodes', availableCodes);
      let resolvedCompany: unknown = null;
      let welcomeMessage = "Bem-vindo ao Barão Hub";
      
      if (selectedCompanyCode) {
        const targetCompany = userCompanies.find(
          uc => (uc as unknown).core_companies?.code === selectedCompanyCode
        );
        
        if (!targetCompany) {
          const companyName = selectedCompanyCode === 'MOVEIS' ? 'Barão dos Móveis' : 'Barão das Madeiras';
          
          toast({
            title: `Acesso não autorizado a ${companyName}`,
            description: `Seu usuário tem acesso a: [${availableCodes.join(', ') || 'nenhuma'}]. Não está vinculado a "${selectedCompanyCode}".`,
            variant: "destructive",
          });
          await supabase.auth.signOut();
          localStorage.removeItem('selected_company');
          return;
        }
        
        // ✅ Usuário tem acesso - usar sincronização centralizada
        const companyName = (targetCompany as unknown).core_companies?.trade_name || 'Barão Hub';
        const companyCode = (targetCompany as unknown).core_companies?.code;
        welcomeMessage = `Bem-vindo ao ${companyName}`;
        resolvedCompany = targetCompany;
        
        // Notificar mudança usando sistema centralizado
        localStorage.setItem('currentCompanyId', targetCompany.company_id);
        if (companyCode) localStorage.setItem('currentCompanyCode', companyCode);
        localStorage.setItem('company_last_sync_v2', Date.now().toString());
        notifyCompanyChange(targetCompany.company_id, companyCode);
        console.log('✅ Empresa selecionada validada (sync):', companyName, targetCompany.company_id);
        
      } else {
        // Usar empresa sincronizada automaticamente pelo sistema
        const defaultUserCompany = userCompanies.find(uc => uc.is_default) || userCompanies[0];
        
        if (defaultUserCompany) {
          const userCompany = defaultUserCompany;
          if (userCompany) {
            const companyName = (userCompany as unknown).core_companies?.trade_name || 'Barão Hub';
            const companyCode = (userCompany as unknown).core_companies?.code;
            welcomeMessage = `Bem-vindo ao ${companyName}`;
            resolvedCompany = userCompany;
            localStorage.setItem('currentCompanyId', userCompany.company_id);
            if (companyCode) localStorage.setItem('currentCompanyCode', companyCode);
            localStorage.setItem('company_last_sync_v2', Date.now().toString());
            notifyCompanyChange(userCompany.company_id, companyCode);
          }
        }
      }
      
      // Limpar selected_company após validação
      localStorage.removeItem('selected_company');

      if (!resolvedCompany) {
        toast({
          title: "Etapa 4: Empresa nao resolvida",
          description: "Nao foi possivel determinar a empresa de acesso. Tente novamente ou contate o suporte.",
          variant: "destructive",
        });
        await supabase.auth.signOut();
        return;
      }

      toast({
        title: "Login realizado!",
        description: welcomeMessage,
      });
      
      // Navegar imediatamente sem aguardar
      navigate("/dashboard");
    } catch (error: unknown) {
      console.error('Login error full details:', error);
      toast({
        title: "Erro no login",
        description: error.error_description || error.message || "Verifique suas credenciais",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedCompany) {
      toast({
        title: "Selecione uma empresa",
        description: "Por favor, selecione a empresa que você deseja acessar.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      // Buscar empresa no NOVO modelo (core_companies)
      const { data: companyData, error: companyError } = await supabase
        .from('vw_core_companies')
        .select('id')
        .eq('code', selectedCompany)
        .eq('status', 'active')
        .single();

      if (companyError) {
        console.error('[SignUp] Erro ao buscar empresa:', companyError);
        throw new Error('Empresa não encontrada ou inativa');
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name: name,
            company_code: selectedCompany,
            company_id: companyData.id
          },
          emailRedirectTo: `${window.location.origin}/dashboard`
        }
      });

      if (error) throw error;

      // Limpar seleção de empresa do localStorage (não mais necessário pós-login)
      localStorage.removeItem('selected_company');
      
      if (data.user && !data.session) {
        toast({
          title: "Cadastro realizado!",
          description: "Verifique seu email para confirmar a conta. Aguarde aprovação do administrador para acessar o sistema.",
        });
      } else {
        toast({
          title: "Cadastro realizado!",
          description: "Sua conta foi criada e está aguardando aprovação do administrador.",
        });
        await supabase.auth.signOut();
      }
    } catch (error: unknown) {
      toast({
        title: "Erro no cadastro",
        description: error.message || "Tente novamente",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`
      });

      if (error) throw error;

      toast({
        title: "Email enviado!",
        description: "Verifique sua caixa de entrada para redefinir sua senha.",
      });
      setShowForgotPassword(false);
    } catch (error: unknown) {
      toast({
        title: "Erro ao enviar email",
        description: error.message || "Tente novamente",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const clearAuthData = () => {
    localStorage.clear();
    sessionStorage.clear();
    window.location.reload();
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
      {/* Background with glassmorphism */}
      <div className="absolute inset-0 bg-gradient-to-br from-background via-background to-muted">
        <div 
          className="absolute inset-0" 
          style={{
            background: 'radial-gradient(circle at 50% 50%, hsl(var(--primary) / 0.1), transparent 70%)'
          }}
        />
        <div className="absolute top-20 left-20 w-72 h-72 bg-primary/20 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-20 right-20 w-96 h-96 bg-secondary/20 rounded-full blur-3xl animate-float" style={{ animationDelay: "-3s" }} />
      </div>

      {/* Auth Card */}
      <Card className="w-full max-w-md mx-4 glass-card border-2 relative z-10">
        <CardHeader className="text-center space-y-4">
          <div className="flex justify-center">
            <div className="relative">
              <img 
                src={baraoHubLogo} 
                alt="Barão Hub"
                className="w-20 h-20 object-contain logo-glow animate-pulse-glow"
              />
              <div className="absolute -inset-4 bg-primary/20 rounded-full blur-xl -z-10" />
            </div>
          </div>
          <div>
            <CardTitle className="text-3xl font-bold text-gradient-primary">
              {companyInfo.title}
            </CardTitle>
            <CardDescription className="text-muted-foreground mt-2">
              {companyInfo.subtitle}
            </CardDescription>
          </div>
          
          {/* Botão para voltar à seleção de empresas - aparece em todas as rotas */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/')}
            className="mt-4 text-muted-foreground hover:text-primary"
          >
            ← Voltar à seleção de empresas
          </Button>
        </CardHeader>

        <CardContent>
          {showForgotPassword ? (
            <div className="space-y-4">
              <div className="text-center">
                <h3 className="text-lg font-semibold">Esqueci minha senha</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Digite seu email para receber o link de redefinição
                </p>
              </div>
              
              <form onSubmit={handleForgotPassword} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="forgot-email">E-mail</Label>
                  <Input
                    id="forgot-email"
                    type="email"
                    placeholder="seu.email@barao.com.br"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="glass-button h-12"
                  />
                </div>

                <div className="flex space-x-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1 h-12"
                    onClick={() => setShowForgotPassword(false)}
                    disabled={isLoading}
                  >
                    Voltar
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1 h-12 gradient-primary hover:scale-105 transition-all duration-300 font-semibold"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <div className="flex items-center space-x-2">
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span>Enviando...</span>
                      </div>
                    ) : (
                      "Enviar Link"
                    )}
                  </Button>
                </div>
              </form>
            </div>
          ) : (
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login">Entrar</TabsTrigger>
                <TabsTrigger value="signup">Cadastrar</TabsTrigger>
              </TabsList>
              
              <TabsContent value="login" className="space-y-4">
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="login-email">E-mail</Label>
                    <Input
                      id="login-email"
                      type="email"
                      placeholder="seu.email@barao.com.br"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="glass-button h-12"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="login-password">Senha</Label>
                    <div className="relative">
                      <Input
                        id="login-password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Digite sua senha"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        className="glass-button h-12 pr-12"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 p-0 hover:bg-primary/20"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <Button
                      type="button"
                      variant="ghost"
                      className="p-0 h-auto font-normal text-muted-foreground hover:text-primary transition-colors flex items-center gap-1.5"
                      onClick={() => setShowForgotPassword(true)}
                    >
                      <Shield className="w-3.5 h-3.5" />
                      Esqueci minha senha
                    </Button>
                  </div>

                  <Button
                    type="submit"
                    className="w-full h-12 gradient-primary hover:scale-105 transition-all duration-300 font-semibold"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <div className="flex items-center space-x-2">
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span>Entrando...</span>
                      </div>
                    ) : (
                      <div className="flex items-center space-x-2">
                        <Sparkles className="w-4 h-4" />
                        <span>Entrar</span>
                      </div>
                    )}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="signup" className="space-y-4">
                <form onSubmit={handleSignUp} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="signup-name">Nome completo</Label>
                    <Input
                      id="signup-name"
                      type="text"
                      placeholder="Seu nome completo"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      className="glass-button h-12"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="signup-company">Empresa</Label>
                    <Select value={selectedCompany} onValueChange={handleCompanyChange} required>
                      <SelectTrigger className="glass-button h-12">
                        <SelectValue placeholder="Selecione sua empresa" />
                      </SelectTrigger>
                      <SelectContent className="bg-background z-50">
                        <SelectItem value="MOVEIS">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full bg-gradient-to-r from-blue-600 to-cyan-600" />
                            <span>Barão dos Móveis</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="MADEIRAS">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full bg-gradient-to-r from-green-600 to-emerald-600" />
                            <span>Barão das Madeiras</span>
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="signup-email">E-mail</Label>
                    <Input
                      id="signup-email"
                      type="email"
                      placeholder="seu.email@barao.com.br"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="glass-button h-12"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="signup-password">Senha</Label>
                    <div className="relative">
                      <Input
                        id="signup-password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Crie uma senha forte"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        minLength={6}
                        className="glass-button h-12 pr-12"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 p-0 hover:bg-primary/20"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    className="w-full h-12 gradient-primary hover:scale-105 transition-all duration-300 font-semibold"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <div className="flex items-center space-x-2">
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span>Criando conta...</span>
                      </div>
                    ) : (
                      <div className="flex items-center space-x-2">
                        <UserPlus className="w-4 h-4" />
                        <span>Criar conta</span>
                      </div>
                    )}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          )}

          <div className="text-center mt-4 space-y-2">
            <div className="flex items-center justify-center space-x-2 text-sm text-muted-foreground">
              <Shield className="w-4 h-4" />
              <span>Acesso seguro e auditado</span>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-xs text-muted-foreground hover:text-primary"
              onClick={clearAuthData}
            >
              Problemas de login? Limpar dados de autenticação
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Auth;
