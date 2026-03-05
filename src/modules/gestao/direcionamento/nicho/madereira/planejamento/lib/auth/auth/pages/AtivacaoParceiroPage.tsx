import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { AlertCircle, CheckCircle2, Eye, EyeOff } from 'lucide-react';

export const AtivacaoParceiro: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: ''
  });
  
  const [partnerInfo, setPartnerInfo] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [tokenValid, setTokenValid] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    validateToken();
  }, [token]);

  const validateToken = async () => {
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('partners')
        .select('id, name, email, company_name, invitation_expires_at, is_activated')
        .eq('invitation_token', token)
        .single();

      if (error) {
        console.error('Erro ao validar token:', error);
        setTokenValid(false);
        setLoading(false);
        return;
      }

      // Verificar se já foi ativado
      if (data.is_activated) {
        toast.error('Este convite já foi utilizado');
        navigate('/login');
        return;
      }

      // Verificar se expirou
      const now = new Date();
      const expiresAt = new Date(data.invitation_expires_at);
      
      if (now > expiresAt) {
        toast.error('Este convite expirou. Solicite um novo convite.');
        setTokenValid(false);
        setLoading(false);
        return;
      }

      setPartnerInfo(data);
      setFormData(prev => ({ ...prev, email: data.email }));
      setTokenValid(true);
      setLoading(false);
    } catch (error) {
      console.error('Erro ao validar convite:', error);
      setTokenValid(false);
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!tokenValid) {
      toast.error('Token inválido');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      toast.error('As senhas não coincidem');
      return;
    }

    if (formData.password.length < 6) {
      toast.error('A senha deve ter pelo menos 6 caracteres');
      return;
    }

    setSubmitting(true);

    try {
      // 1. Criar conta no auth
      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          emailRedirectTo: `${window.location.origin}/`,
          data: {
            first_name: partnerInfo.name.split(' ')[0],
            last_name: partnerInfo.name.split(' ').slice(1).join(' '),
            role: 'parceiro'
          }
        }
      });

      if (signUpError) {
        throw signUpError;
      }

      if (!authData.user) {
        throw new Error('Falha ao criar usuário');
      }

      // 2. Aguardar um pouco para o trigger do perfil funcionar
      await new Promise(resolve => setTimeout(resolve, 2000));

      // 3. Atualizar o perfil com role correto
      const { error: profileError } = await supabase
        .from('vw_core_profiles')
        .update({
          role: 'parceiro' as unknown,
          status: 'approved',
          is_active: true
        })
        .eq('id', authData.user.id);

      if (profileError) {
        console.error('Erro ao atualizar perfil:', profileError);
      }

      // 4. Ativar parceiro no banco de dados
      const { error: activateError } = await supabase
        .from('partners')
        .update({
          is_activated: true,
          invitation_token: null,
          invitation_expires_at: null,
          updated_at: new Date().toISOString()
        })
        .eq('invitation_token', token);

      if (activateError) {
        throw activateError;
      }

      toast.success('Conta ativada com sucesso! Redirecionando...');
      
      // Aguardar um pouco antes de redirecionar
      setTimeout(() => {
        navigate('/parceiros');
      }, 2000);

    } catch (error: unknown) {
      console.error('Erro ao ativar conta:', error);
      toast.error(error.message || 'Erro ao ativar conta');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen premium-bg flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-mp-lavender"></div>
      </div>
    );
  }

  if (!tokenValid) {
    return (
      <div className="min-h-screen premium-bg flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <CardTitle>Convite Inválido</CardTitle>
            <CardDescription>
              O link de ativação é inválido ou expirou.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <Button 
              onClick={() => navigate('/login')}
              className="w-full"
            >
              Ir para Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen premium-bg flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex items-center justify-center mb-4">
            <CheckCircle2 className="h-12 w-12 text-green-500" />
          </div>
          <CardTitle>Ativar Conta de Parceiro</CardTitle>
          <CardDescription>
            Bem-vindo(a), {partnerInfo?.name}!
            {partnerInfo?.company_name && ` - ${partnerInfo.company_name}`}
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          <Alert className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Defina sua senha para acessar o sistema de parceiros
            </AlertDescription>
          </Alert>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                disabled
                className="bg-muted"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Nova Senha</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                  placeholder="Mínimo 6 caracteres"
                  required
                  minLength={6}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirmar Senha</Label>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                  placeholder="Digite a senha novamente"
                  required
                  minLength={6}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>

            <Button
              type="submit"
              className="w-full mp-gradient-button"
              disabled={submitting}
            >
              {submitting ? 'Ativando...' : 'Ativar Conta'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default AtivacaoParceiro;