import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";

interface ProtectedRouteProps {
  children: React.ReactNode;
}

const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    let mounted = true;
    const timeout = setTimeout(() => {
      if (mounted && loading) {
        console.warn('Auth check taking longer than expected. Keeping user on page.');
        // Não desloga automaticamente em timeouts de rede; apenas para o loader
        setLoading(false);
      }
    }, 15000); // 15s sem forçar logout

    const checkAuth = async () => {
      try {
        // Otimização: Buscar sessão e perfil em paralelo quando possível
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
          console.error('Session error:', sessionError);
          throw sessionError;
        }

        if (!session) {
          if (mounted) {
            navigate("/auth");
          }
          return;
        }

        // Otimização: Usar .single() ao invés de .maybeSingle() quando esperamos resultado
        const { data: profile, error } = await supabase
          .from('core_profiles')
          .select('status, role')
          .eq('user_id', session.user.id)
          .single();

        if (error) {
          console.error('Profile fetch error:', error);
          throw error;
        }

        // Verificação simplificada
        if (!profile) {
          console.log('Profile not found');
          await supabase.auth.signOut();
          if (mounted) {
            navigate("/auth");
          }
          return;
        }
        
        if (profile.role !== 'superadmin' && profile.status !== 'approved') {
          console.log('User not approved yet:', profile.status);
          await supabase.auth.signOut();
          if (mounted) {
            navigate("/auth");
          }
          return;
        }

        if (mounted) {
          setAuthenticated(true);
        }
      } catch (err: any) {
        console.error('Auth check error:', err);
        const isNetworkIssue = (err && (err.message?.includes('Failed to fetch') || String(err).includes('ERR_NAME_NOT_RESOLVED')));
        if (isNetworkIssue) {
          console.warn('Network issue during auth. Preserving current session and staying on page.');
          if (mounted) setAuthenticated(true);
        } else {
          await supabase.auth.signOut();
          if (mounted) {
            navigate("/auth");
          }
        }
      } finally {
        if (mounted) {
          clearTimeout(timeout);
          setLoading(false);
        }
      }
    };

    checkAuth();

    // Otimização: Listener mais eficiente
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;

      if (event === 'SIGNED_OUT' || !session) {
        setAuthenticated(false);
        navigate("/auth");
      } else if (event === 'SIGNED_IN' && session) {
        // Não revalidar aqui - já foi validado no login
        setAuthenticated(true);
      }
    });

    return () => {
      mounted = false;
      clearTimeout(timeout);
      subscription.unsubscribe();
    };
  }, [navigate]);

  // Memoizar o loader para evitar re-renders
  const loader = useMemo(() => (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="flex flex-col items-center space-y-4">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-muted-foreground">Verificando autenticação...</p>
      </div>
    </div>
  ), []);

  if (loading) {
    return loader;
  }

  return authenticated ? <>{children}</> : null;
};

export default ProtectedRoute;
