// @ts-nocheck
import { useEffect, useState } from "react";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { CheckCircle, Eye, EyeOff, Shield } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/core/lib/supabase";
import baraoHubLogo from "@/assets/logo-barao-hub.png";

const ResetPassword = () => {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    // Cenário 1: usuário já está logado (fluxo de senha temporária obrigatória).
    // Nesse caso não precisa validar o hash — usa a sessão ativa para atualizar a senha.
    (async () => {
      const { data: sess } = await supabase.auth.getSession();
      if (sess?.session) {
        return; // sessão pronta, mantém o form aberto
      }

      // Cenário 2: link de recuperação clássico com tokens no fragmento (#).
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      const accessToken = hashParams.get('access_token');
      const refreshToken = hashParams.get('refresh_token');
      const type = hashParams.get('type');

      if (!accessToken || !refreshToken || type !== 'recovery') {
        toast({
          title: "Link inválido",
          description: "Este link de redefinição de senha é inválido ou expirou.",
          variant: "destructive",
        });
        navigate("/auth");
        return;
      }

      await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      });
    })();
  }, [navigate, toast]);


  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (password !== confirmPassword) {
      toast({
        title: "Senhas não coincidem",
        description: "As senhas digitadas não são iguais.",
        variant: "destructive",
      });
      return;
    }

    if (password.length < 6) {
      toast({
        title: "Senha muito curta",
        description: "A senha deve ter pelo menos 6 caracteres.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      const { data: updated, error } = await supabase.auth.updateUser({
        password: password
      });

      if (error) throw error;

      // Limpa a flag must_change_password no profile para não travar o próximo login.
      // Usa a RPC dedicada com service-role via edge? Não — aqui usamos o cliente autenticado.
      // Como core.profiles não é exposto diretamente ao PostgREST, chamamos update via view.
      try {
        const userId = updated?.user?.id;
        if (userId) {
          await supabase
            .from('vw_core_profiles')
            .update({ must_change_password: false })
            .eq('user_id', userId);
        }
      } catch (flagErr) {
        console.warn('[ResetPassword] falha ao limpar must_change_password:', flagErr);
      }

      toast({
        title: "Senha redefinida com sucesso!",
        description: "Sua senha foi alterada. Faça login com a nova senha.",
      });
      
      // Sign out and redirect to login
      await supabase.auth.signOut();
      navigate("/auth");
    } catch (error: unknown) {
      toast({
        title: "Erro ao redefinir senha",
        description: error.message || "Tente novamente",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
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

      {/* Reset Password Card */}
      <Card className="w-full max-w-md mx-4 glass-card border-2 relative z-10">
        <CardHeader className="text-center space-y-4">
          <div className="flex justify-center">
            <div className="relative">
              <img 
                src={baraoHubLogo} 
                alt="Barão Hub"
                className="w-24 h-24 object-contain logo-glow animate-pulse-glow"
              />
              <div className="absolute -inset-4 bg-primary/20 rounded-full blur-xl -z-10" />
            </div>
          </div>
          <div>
            <CardTitle className="text-3xl font-bold text-gradient-primary">
              Nova Senha
            </CardTitle>
            <CardDescription className="text-muted-foreground mt-2">
              Digite sua nova senha para acessar o sistema
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="password">Nova senha</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Digite sua nova senha"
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

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirmar nova senha</Label>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirme sua nova senha"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={6}
                  className="glass-button h-12 pr-12"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 p-0 hover:bg-primary/20"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? (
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
                  <span>Redefinindo...</span>
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <CheckCircle className="w-4 h-4" />
                  <span>Redefinir Senha</span>
                </div>
              )}
            </Button>
          </form>

          <div className="text-center mt-4">
            <div className="flex items-center space-x-2 text-sm text-muted-foreground">
              <Shield className="w-4 h-4" />
              <span>Senha segura e criptografada</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ResetPassword;