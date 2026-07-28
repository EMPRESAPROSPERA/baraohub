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
import { notifyCompanyChange } from "@/core/utils/companySync";
import { useAuth } from "@/core/systems/auth/hooks/useAuth";
import { getLoginErrorMessage } from "@/core/systems/auth/utils/loginFeedback";


const Auth = () => {
  console.log('[BOOT 40] Auth.tsx component start');

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [selectedCompany, setSelectedCompany] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [activeTab, setActiveTab] = useState("login");
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loginError, setLoginError] = useState("");

  const { signIn, loading: isLoading, user, isAuthorized, currentCompany, companyReady, mustChangePassword } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  const applyCompanyTheme = (companyCode: string) => {
    const root = document.documentElement;
    root.setAttribute('data-company', companyCode);
  };

  // Detectar empresa pela URL
  useEffect(() => {
    const path = location.pathname.toLowerCase();
    let companyCode = '';

    if (path.includes('/moveis')) {
      companyCode = 'MOVEIS';
    } else if (path.includes('/madeiras')) {
      companyCode = 'MADEIRAS';
    }

    if (companyCode) {
      setSelectedCompany(companyCode);
      applyCompanyTheme(companyCode);
      localStorage.setItem('selected_company', companyCode);
    } else {
      // Rota neutra /auth: apenas resetar tema visual.
      // NÃO apagar selected_company automaticamente se houver sessão ativa —
      // isso destruía a intenção (ex.: MOVEIS) durante refresh/race de boot.
      document.documentElement.removeAttribute('data-company');
      if (!user) {
        localStorage.removeItem('selected_company');
        setSelectedCompany('');
      } else {
        const stored = localStorage.getItem('selected_company') || '';
        setSelectedCompany(stored);
      }
    }
  }, [location.pathname, user]);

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

  // Redirecionar somente quando usuário autorizado E empresa resolvida.
  // Evita race condition: cache antigo liberava /home antes de currentCompany existir.
  useEffect(() => {
    if (user && isAuthorized && !isLoading && mustChangePassword) {
      navigate('/reset-password', { replace: true });
      return;
    }
    if (user && isAuthorized && !isLoading && (companyReady || currentCompany)) {
      console.log('✅ [Auth] Usuário autorizado + empresa pronta, redirecionando para /home');
      navigate('/home');
    }
  }, [user, isAuthorized, isLoading, companyReady, currentCompany, mustChangePassword, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget as HTMLFormElement);
    const submittedEmail = String(formData.get('email') || email).trim();
    const submittedPassword = String(formData.get('password') || password);

    setLoginError("");

    if (!submittedEmail || !submittedPassword) {
      const message = "Preencha email e senha";
      setLoginError(message);
      toast({
        title: "Campos obrigatórios",
        description: message,
        variant: "destructive"
      });
      return;
    }

    console.log('[LOGIN] Disparando signIn centralizado');
    setSubmitting(true);
    try {
      const result = await signIn(submittedEmail, submittedPassword);
      if (result?.error) {
        setLoginError(getLoginErrorMessage(result.error));
      }
    } catch (error) {
      const message = getLoginErrorMessage(error);
      setLoginError(message);
      toast({
        title: "Erro no login",
        description: message,
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompanyChange = (companyCode: string) => {
    setSelectedCompany(companyCode);
    localStorage.setItem('selected_company', companyCode);
    applyCompanyTheme(companyCode);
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

    setSubmitting(true);
    try {
      const { data: companyData, error: companyError } = await supabase
        .from('vw_core_companies')
        .select('id')
        .eq('code', selectedCompany)
        .eq('status', 'active')
        .single();

      if (companyError) {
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

      // Notifica admins do novo pedido (não bloqueia o fluxo se falhar)
      try {
        await supabase.functions.invoke('notify-admin-new-signup', {
          body: {
            requesterEmail: email,
            requesterName: name,
            companyCode: selectedCompany,
          },
        });
      } catch (notifyErr) {
        console.warn('[Auth] notify-admin-new-signup falhou:', notifyErr);
      }

      toast({
        title: "Solicitação enviada!",
        description:
          "Seu pedido de acesso foi registrado. Aguarde a aprovação do administrador — você receberá um email quando o acesso for liberado.",
      });
      setActiveTab('login');
    } catch (error: unknown) {
      toast({
        title: "Erro no cadastro",
        description: error.message || "Tente novamente",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();

    setSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke('reset-password-temp', {
        body: { email },
      });

      if (error) throw error;
      if (data && data.success === false) throw new Error(data.error || 'Falha ao enviar');

      toast({
        title: "Verifique seu email",
        description:
          "Se este email estiver cadastrado e aprovado, você receberá uma senha temporária em instantes. Use-a para entrar — será obrigatório trocá-la no primeiro login.",
      });
      setShowForgotPassword(false);
    } catch (error: unknown) {
      toast({
        title: "Erro ao solicitar senha",
        description: (error as Error).message || "Tente novamente",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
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
                  Digite seu email para receber uma senha temporária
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
                    disabled={submitting}
                  >
                    Voltar
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1 h-12 gradient-primary hover:scale-105 transition-all duration-300 font-semibold"
                    disabled={submitting}
                  >
                    {submitting ? (
                      <div className="flex items-center space-x-2">
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span>Enviando...</span>
                      </div>
                    ) : (
                      "Enviar senha temporária"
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
                      name="email"
                      type="email"
                      autoComplete="username"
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
                        name="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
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

                  {loginError ? (
                    <div
                      role="alert"
                      aria-live="assertive"
                      className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                    >
                      {loginError}
                    </div>
                  ) : null}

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
                    disabled={submitting}
                  >
                    {submitting ? (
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
                    disabled={submitting}
                  >
                    {submitting ? (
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
