import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Eye, EyeOff, Mail, Lock, User } from "lucide-react";
import { useAuth } from "@/core/systems/auth/hooks/useAuth";
import { ThemeSelector } from "@/core/ui/components/ThemeSelector";
const Login = () => {
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const {
    signIn,
    signUp,
    user,
    loading
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/";
  useEffect(() => {
    if (user) {
      navigate(from, {
        replace: true
      });
    }
  }, [user, navigate, from]);
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail || !loginPassword) return;
    const {
      error
    } = await signIn(loginEmail, loginPassword);
    if (!error) {
      navigate(from, {
        replace: true
      });
    }
  };
  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signupEmail || !signupPassword) return;
    const userData = firstName || lastName ? {
      first_name: firstName,
      last_name: lastName
    } : undefined;
    const {
      error
    } = await signUp(signupEmail, signupPassword, userData);
    if (!error) {
      // Reset form
      setSignupEmail("");
      setSignupPassword("");
      setFirstName("");
      setLastName("");
    }
  };
  return <div className="min-h-screen flex items-center justify-center premium-bg relative overflow-hidden p-3 sm:p-4 md:p-6">
      {/* Theme Selector - Top Right */}
      <div className="absolute top-4 right-4 z-20">
        <ThemeSelector />
      </div>

      {/* Elementos decorativos de fundo premium - Responsivos */}
      <div className="absolute inset-0 overflow-hidden">
        {/* Mobile: elementos menores e mais sutis */}
        <div className="absolute top-10 left-10 w-48 h-48 sm:top-20 sm:left-20 sm:w-64 sm:h-64 md:w-80 md:h-80 lg:w-96 lg:h-96 bg-primary/15 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-10 right-10 w-56 h-56 sm:bottom-20 sm:right-20 sm:w-80 sm:h-80 md:w-96 md:h-96 lg:w-[32rem] lg:h-[32rem] bg-accent/15 rounded-full blur-3xl animate-pulse" style={{
        animationDelay: '1s'
      }}></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-40 h-40 sm:w-56 sm:h-56 md:w-64 md:h-64 lg:w-80 lg:h-80 bg-secondary/10 rounded-full blur-3xl animate-pulse" style={{
        animationDelay: '2s'
      }}></div>
        <div className="absolute top-1/4 right-1/4 w-32 h-32 sm:w-48 sm:h-48 md:w-56 md:h-56 lg:w-64 lg:h-64 bg-primary-glow/10 rounded-full blur-3xl animate-pulse" style={{
        animationDelay: '3s'
      }}></div>
      </div>

      <Card className="w-full max-w-[95%] sm:max-w-md md:max-w-lg lg:max-w-xl hover-lift animate-fade-in-up relative z-10">
        <CardHeader className="text-center pb-4 sm:pb-6 md:pb-8 pt-6 sm:pt-8 md:pt-10">
          <div className="mx-auto mb-4 sm:mb-6 md:mb-8 w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 bg-gradient-to-r from-primary to-accent rounded-2xl sm:rounded-3xl flex items-center justify-center hover-lift gentle-glow shadow-2xl">
            <span className="text-xl sm:text-2xl md:text-3xl font-bold text-white">MP</span>
          </div>
          <CardTitle className="heading-premium text-gradient mb-2 sm:mb-3 md:mb-4 text-xl sm:text-2xl md:text-3xl">
            MP Consórcios ERP
          </CardTitle>
          <p className="subheading-premium text-xs sm:text-sm md:text-base">
            Sistema Premium de Gestão
          </p>
        </CardHeader>
        
        <CardContent className="px-4 sm:px-6 md:px-8">
          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-4 sm:mb-6 md:mb-8 h-10 sm:h-11 md:h-12">
              <TabsTrigger value="login" className="text-xs sm:text-sm md:text-base">Entrar</TabsTrigger>
              <TabsTrigger value="signup" className="text-xs sm:text-sm md:text-base">Criar Conta</TabsTrigger>
            </TabsList>
            
            <TabsContent value="login">
              <form onSubmit={handleLogin} className="space-y-4 sm:space-y-5 md:space-y-6">
                <div className="space-y-2 sm:space-y-2.5 md:space-y-3">
                  <Label htmlFor="login-email" className="text-xs sm:text-sm md:text-sm font-semibold text-gradient">
                    Email
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-3 sm:left-4 top-1/2 transform -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-soft" />
                    <Input id="login-email" type="email" value={loginEmail} onChange={e => setLoginEmail(e.target.value)} className="input-premium pl-10 sm:pl-12 h-11 sm:h-12 md:h-14 text-sm sm:text-base" placeholder="seu@email.com" required />
                  </div>
                </div>
                
                <div className="space-y-2 sm:space-y-2.5 md:space-y-3">
                  <Label htmlFor="login-password" className="text-xs sm:text-sm md:text-sm font-semibold text-gradient">
                    Senha
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-3 sm:left-4 top-1/2 transform -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-soft" />
                    <Input id="login-password" type={showLoginPassword ? "text" : "password"} value={loginPassword} onChange={e => setLoginPassword(e.target.value)} className="input-premium pl-10 sm:pl-12 pr-10 sm:pr-12 h-11 sm:h-12 md:h-14 text-sm sm:text-base" placeholder="••••••••" required />
                    <button type="button" onClick={() => setShowLoginPassword(!showLoginPassword)} className="absolute right-3 sm:right-4 top-1/2 transform -translate-y-1/2 text-soft hover:text-gradient transition-colors">
                      {showLoginPassword ? <EyeOff className="h-4 w-4 sm:h-5 sm:w-5" /> : <Eye className="h-4 w-4 sm:h-5 sm:w-5" />}
                    </button>
                  </div>
                </div>
                
                <Button type="submit" disabled={loading} size="lg" className="w-full h-11 sm:h-12 md:h-14 text-sm sm:text-base font-semibold gentle-glow shadow-xl">
                  {loading ? <div className="flex items-center space-x-2 sm:space-x-3">
                      <div className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      <span>Entrando...</span>
                    </div> : "Entrar no Sistema"}
                </Button>
              </form>
            </TabsContent>
            
            <TabsContent value="signup">
              <form onSubmit={handleSignup} className="space-y-4 sm:space-y-5 md:space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div className="space-y-2 sm:space-y-2.5 md:space-y-3">
                    <Label htmlFor="first-name" className="text-xs sm:text-sm md:text-sm font-semibold text-gradient">
                      Nome
                    </Label>
                    <div className="relative">
                      <User className="absolute left-3 sm:left-4 top-1/2 transform -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-soft" />
                      <Input id="first-name" type="text" value={firstName} onChange={e => setFirstName(e.target.value)} className="input-premium pl-10 sm:pl-12 h-10 sm:h-11 md:h-12 text-sm sm:text-base" placeholder="Nome" />
                    </div>
                  </div>
                  <div className="space-y-2 sm:space-y-2.5 md:space-y-3">
                    <Label htmlFor="last-name" className="text-xs sm:text-sm md:text-sm font-semibold text-gradient">
                      Sobrenome
                    </Label>
                    <div className="relative">
                      <User className="absolute left-3 sm:left-4 top-1/2 transform -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-soft" />
                      <Input id="last-name" type="text" value={lastName} onChange={e => setLastName(e.target.value)} className="input-premium pl-10 sm:pl-12 h-10 sm:h-11 md:h-12 text-sm sm:text-base" placeholder="Sobrenome" />
                    </div>
                  </div>
                </div>
                
                <div className="space-y-2 sm:space-y-2.5 md:space-y-3">
                  <Label htmlFor="signup-email" className="text-xs sm:text-sm md:text-sm font-semibold text-gradient">
                    Email
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-3 sm:left-4 top-1/2 transform -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-soft" />
                    <Input id="signup-email" type="email" value={signupEmail} onChange={e => setSignupEmail(e.target.value)} className="input-premium pl-10 sm:pl-12 h-11 sm:h-12 md:h-14 text-sm sm:text-base" placeholder="seu@email.com" required />
                  </div>
                </div>
                
                <div className="space-y-2 sm:space-y-2.5 md:space-y-3">
                  <Label htmlFor="signup-password" className="text-xs sm:text-sm md:text-sm font-semibold text-gradient">
                    Senha
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-3 sm:left-4 top-1/2 transform -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-soft" />
                    <Input id="signup-password" type={showSignupPassword ? "text" : "password"} value={signupPassword} onChange={e => setSignupPassword(e.target.value)} className="input-premium pl-10 sm:pl-12 pr-10 sm:pr-12 h-11 sm:h-12 md:h-14 text-sm sm:text-base" placeholder="••••••••" required />
                    <button type="button" onClick={() => setShowSignupPassword(!showSignupPassword)} className="absolute right-3 sm:right-4 top-1/2 transform -translate-y-1/2 text-soft hover:text-gradient transition-colors">
                      {showSignupPassword ? <EyeOff className="h-4 w-4 sm:h-5 sm:w-5" /> : <Eye className="h-4 w-4 sm:h-5 sm:w-5" />}
                    </button>
                  </div>
                </div>
                
                <Button type="submit" disabled={loading} size="lg" className="w-full h-11 sm:h-12 md:h-14 text-sm sm:text-base font-semibold gentle-glow shadow-xl">
                  {loading ? <div className="flex items-center space-x-2 sm:space-x-3">
                      <div className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      <span>Criando conta...</span>
                    </div> : "Criar Conta"}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
          
          {/* Footer Premium */}
          <div className="mt-4 sm:mt-6 md:mt-8 pt-4 sm:pt-5 md:pt-6 border-t border-primary/10 text-center">
            <p className="text-[10px] sm:text-xs text-soft">© 2025 MP Consórcios ERP Premium</p>
          </div>
        </CardContent>
      </Card>
    </div>;
};
export default Login;