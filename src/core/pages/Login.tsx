import { useState } from "react";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Checkbox } from "@/core/ui/library/checkbox";
import { Eye, EyeOff, Shield, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/core/lib/supabase";
import grupoBaraoLogo from "@/assets/grupo-barao-logo.png";
import { ThemeSelector } from "@/core/ui/components/ThemeSelector";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        // Erros específicos de autenticação
        if (error.message.includes('Invalid login credentials')) {
          throw new Error('E-mail ou senha incorretos');
        }
        if (error.message.includes('Email not confirmed')) {
          throw new Error('Por favor, confirme seu e-mail antes de fazer login');
        }
        throw error;
      }

      if (!data.user) {
        throw new Error('Erro ao processar login');
      }

      toast({
        title: "Login realizado com sucesso!",
        description: `Bem-vindo, ${data.user.email}`,
      });
      
      navigate("/dashboard");
    } catch (error: any) {
      console.error('Erro de login:', error);
      
      let errorMessage = error.message || "Erro ao fazer login";
      
      // Traduzir erros de rede específicos
      if (errorMessage.includes('fetch') || errorMessage.includes('Failed to fetch')) {
        errorMessage = 'Erro de conexão com o servidor. Verifique sua internet e tente novamente.';
      } else if (errorMessage.includes('NetworkError') || errorMessage.includes('network')) {
        errorMessage = 'Problema de rede detectado. Verifique sua conexão.';
      }
      
      toast({
        title: "Erro no login",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
      {/* Theme Selector - Top Right */}
      <div className="absolute top-4 right-4 z-20">
        <ThemeSelector />
      </div>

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

      {/* Login Card */}
      <Card className="w-full max-w-md mx-4 glass-card border-2 relative z-10">
        <CardHeader className="text-center space-y-4">
          <div className="flex justify-center">
            <div className="relative">
              <img 
                src={grupoBaraoLogo} 
                alt="Grupo Barão"
                className="w-20 h-20 object-contain logo-glow animate-pulse-glow"
              />
              <div className="absolute -inset-4 bg-primary/20 rounded-full blur-xl -z-10" />
            </div>
          </div>
          <div>
            <CardTitle className="text-3xl font-bold text-gradient-primary">
              Barão Hub
            </CardTitle>
            <CardDescription className="text-muted-foreground mt-2">
              Central de Gestão do Grupo Barão
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">E-mail</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="seu.email@barao.com.br"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="glass-button h-12"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Senha</Label>
                <div className="relative">
                  <Input
                    id="password"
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
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="remember"
                  checked={remember}
                  onCheckedChange={(checked) => setRemember(checked as boolean)}
                />
                <Label
                  htmlFor="remember"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  Lembrar-me
                </Label>
              </div>
              <Button
                variant="link"
                className="p-0 h-auto font-normal text-primary hover:text-primary-glow"
              >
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

            <div className="text-center">
              <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                <Shield className="w-4 h-4" />
                <span>2FA disponível após primeiro acesso</span>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default Login;