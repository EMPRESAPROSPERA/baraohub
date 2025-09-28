import { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface PageLayoutProps {
  children: ReactNode;
  title: string;
  showBackButton?: boolean;
  actions?: ReactNode;
}

export const PageLayout = ({ 
  children, 
  title, 
  showBackButton = true, 
  actions 
}: PageLayoutProps) => {
  const navigate = useNavigate();

  const handleBackClick = () => {
    // Se há histórico, voltar; senão, ir para comercial
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/comercial-new');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            {showBackButton && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleBackClick}
                className="gap-2"
              >
                <ArrowLeft className="h-4 w-4" />
                Voltar
              </Button>
            )}
            <h1 className="text-3xl font-bold text-gradient-primary">
              {title}
            </h1>
          </div>
          {actions && (
            <div className="flex items-center gap-2">
              {actions}
            </div>
          )}
        </div>
        {children}
      </div>
    </div>
  );
};