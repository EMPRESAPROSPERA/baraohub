import { useEffect, useState } from "react";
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
    const checkAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session) {
          navigate("/auth");
          return;
        }

        // Check if user has a profile and is approved
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', session.user.id)
          .maybeSingle();

        if (error || !profile) {
          console.error('Profile not found:', error);
          await supabase.auth.signOut();
          navigate("/auth");
          return;
        }

        // Only allow access to approved users (except superadmin)
        if (profile.role !== 'superadmin' && profile.status !== 'approved') {
          console.log('User not approved yet:', profile.status);
          await supabase.auth.signOut();
          navigate("/auth");
          return;
        }

        setAuthenticated(true);
      } catch (error) {
        console.error('Auth check error:', error);
        await supabase.auth.signOut();
        navigate("/auth");
      } finally {
        setLoading(false);
      }
    };

    checkAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_OUT' || !session) {
        setAuthenticated(false);
        navigate("/auth");
      } else if (event === 'SIGNED_IN' && session) {
        // Revalidar quando o usuário fizer login
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', session.user.id)
          .maybeSingle();
        
        if (profile && (profile.role === 'superadmin' || profile.status === 'approved')) {
          setAuthenticated(true);
        }
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center space-y-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Verificando autenticação...</p>
        </div>
      </div>
    );
  }

  return authenticated ? <>{children}</> : null;
};

export default ProtectedRoute;