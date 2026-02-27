import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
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
  return <div className="min-h-screen flex items-center justify-center premium-bg relative overflow-hidden p-4">
      {/* Elementos decorativos de fundo premium */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-20 left-20 w-96 h-96 bg-[#A48CF0]/15 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-20 right-20 w-[32rem] h-[32rem] bg-[#91C8F6]/15 rounded-full blur-3xl animate-pulse" style={{
        animationDelay: '1s'
      }}></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-[#B9FBC0]/10 rounded-full blur-3xl animate-pulse" style={{
        animationDelay: '2s'
      }}></div>
        <div className="absolute top-1/4 right-1/4 w-64 h-64 bg-[#FFB3B3]/10 rounded-full blur-3xl animate-pulse" style={{
        animationDelay: '3s'
      }}></div>
      </div>

      <Card className="w-full max-w-sm hover-lift animate-fade-in-up relative z-10">
        <CardHeader className="text-center pb-8">
          <div className="mx-auto mb-8 w-24 h-24 bg-gradient-to-r from-[#A48CF0] to-[#91C8F6] rounded-3xl flex items-center justify-center hover-lift gentle-glow shadow-2xl">
            <span className="text-3xl font-bold text-white">MP</span>
          </div>
          <CardTitle className="heading-premium text-gradient mb-4">
            MP Consórcios ERP
          </CardTitle>
          <p className="subheading-premium">
            Sistema Premium de Gestão
          </p>
        </CardHeader>
        
        <CardContent>
          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-8">
              <TabsTrigger value="login">Entrar</TabsTrigger>
              <TabsTrigger value="signup">Criar Conta</TabsTrigger>
            </TabsList>
            
            <TabsContent value="login">
              <form onSubmit={handleLogin} className="space-y-6">
                <div className="space-y-3">
                  <Label htmlFor="login-email" className="text-sm font-semibold text-gradient">
                    Email
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-soft" />
                    <Input id="login-email" type="email" value={loginEmail} onChange={e => setLoginEmail(e.target.value)} className="input-premium pl-12 h-14 text-base" placeholder="seu@email.com" required />
                  </div>
                </div>
                
                <div className="space-y-3">
                  <Label htmlFor="login-password" className="text-sm font-semibold text-gradient">
                    Senha
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-soft" />
                    <Input id="login-password" type={showLoginPassword ? "text" : "password"} value={loginPassword} onChange={e => setLoginPassword(e.target.value)} className="input-premium pl-12 pr-12 h-14 text-base" placeholder="••••••••" required />
                    <button type="button" onClick={() => setShowLoginPassword(!showLoginPassword)} className="absolute right-4 top-1/2 transform -translate-y-1/2 text-soft hover:text-gradient transition-colors">
                      {showLoginPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </div>
                
                <Button type="submit" disabled={loading} size="lg" className="w-full h-14 text-base font-semibold gentle-glow shadow-xl">
                  {loading ? <div className="flex items-center space-x-3">
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      <span>Entrando...</span>
                    </div> : "Entrar no Sistema"}
                </Button>
              </form>
            </TabsContent>
            
            <TabsContent value="signup">
              <form onSubmit={handleSignup} className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <Label htmlFor="first-name" className="text-sm font-semibold text-gradient">
                      Nome
                    </Label>
                    <div className="relative">
                      <User className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-soft" />
                      <Input id="first-name" type="text" value={firstName} onChange={e => setFirstName(e.target.value)} className="input-premium pl-12 h-12 text-base" placeholder="Nome" />
                    </div>
                  </div>
                  <div className="space-y-3">
                    <Label htmlFor="last-name" className="text-sm font-semibold text-gradient">
                      Sobrenome
                    </Label>
                    <div className="relative">
                      <User className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-soft" />
                      <Input id="last-name" type="text" value={lastName} onChange={e => setLastName(e.target.value)} className="input-premium pl-12 h-12 text-base" placeholder="Sobrenome" />
                    </div>
                  </div>
                </div>
                
                <div className="space-y-3">
                  <Label htmlFor="signup-email" className="text-sm font-semibold text-gradient">
                    Email
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-soft" />
                    <Input id="signup-email" type="email" value={signupEmail} onChange={e => setSignupEmail(e.target.value)} className="input-premium pl-12 h-14 text-base" placeholder="seu@email.com" required />
                  </div>
                </div>
                
                <div className="space-y-3">
                  <Label htmlFor="signup-password" className="text-sm font-semibold text-gradient">
                    Senha
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-soft" />
                    <Input id="signup-password" type={showSignupPassword ? "text" : "password"} value={signupPassword} onChange={e => setSignupPassword(e.target.value)} className="input-premium pl-12 pr-12 h-14 text-base" placeholder="••••••••" required />
                    <button type="button" onClick={() => setShowSignupPassword(!showSignupPassword)} className="absolute right-4 top-1/2 transform -translate-y-1/2 text-soft hover:text-gradient transition-colors">
                      {showSignupPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </div>
                
                <Button type="submit" disabled={loading} size="lg" className="w-full h-14 text-base font-semibold gentle-glow shadow-xl">
                  {loading ? <div className="flex items-center space-x-3">
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      <span>Criando conta...</span>
                    </div> : "Criar Conta"}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
          
          {/* Footer Premium */}
          <div className="mt-8 pt-6 border-t border-[#A48CF0]/10 text-center">
            <p className="text-xs text-soft">© 2025 MP Consórcios ERP Premium</p>
          </div>
        </CardContent>
      </Card>
    </div>;
};
export default Login;