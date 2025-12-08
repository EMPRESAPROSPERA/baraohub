import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { ArrowRight, Building2, Factory } from "lucide-react";
import grupoBaraoLogo from "@/assets/grupo-barao-logo.png";
import { ThemeSelector } from "@/core/ui/components/ThemeSelector";

const Index = () => {
  const navigate = useNavigate();

  const applyCompanyTheme = (companyCode: string) => {
    const root = document.documentElement;
    root.setAttribute('data-company', companyCode);
  };

  const handleCompanySelect = (companyCode: string) => {
    // Aplicar tema antes de navegar
    applyCompanyTheme(companyCode);
    
    // Navegar para rota específica da empresa
    if (companyCode === 'MOVEIS') {
      console.log('🏢 Redirecionando para: /auth/moveis');
      navigate("/auth/moveis");
    } else if (companyCode === 'MADEIRAS') {
      console.log('🏢 Redirecionando para: /auth/madeiras');
      navigate("/auth/madeiras");
    } else {
      // Fallback para rota genérica
      navigate("/auth");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background relative overflow-hidden">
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

      {/* Content */}
      <div className="relative z-10 max-w-4xl mx-auto px-6">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <img 
                src={grupoBaraoLogo} 
                alt="Grupo Barão"
                className="w-24 h-24 object-contain logo-glow animate-pulse-glow"
              />
              <div className="absolute -inset-6 bg-primary/20 rounded-full blur-xl -z-10" />
            </div>
          </div>
          <h1 className="text-5xl font-bold text-gradient-primary mb-4">
            Barão Hub
          </h1>
          <p className="text-xl text-muted-foreground mb-8">
            Central de Gestão Integrada do Grupo Barão
          </p>
        </div>

        {/* Companies */}
        <div className="grid md:grid-cols-2 gap-8 mb-8">
          <Card className="glass-card border-2 hover:scale-105 transition-all duration-300">
            <CardHeader className="text-center">
              <div className="flex justify-center mb-4">
                <div className="w-16 h-16 rounded-lg bg-gradient-to-r from-blue-500 to-cyan-500 flex items-center justify-center">
                  <Building2 className="w-8 h-8 text-white" />
                </div>
              </div>
              <CardTitle className="text-2xl">Barão dos Móveis</CardTitle>
              <CardDescription>
                Móveis planejados e decoração residencial
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              <Button 
                onClick={() => handleCompanySelect('MOVEIS')} 
                className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white hover:scale-105 transition-all duration-300"
              >
                Acessar Sistema
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </CardContent>
          </Card>

          <Card className="glass-card border-2 hover:scale-105 transition-all duration-300">
            <CardHeader className="text-center">
              <div className="flex justify-center mb-4">
                <div className="w-16 h-16 rounded-lg bg-gradient-to-r from-green-600 to-emerald-600 flex items-center justify-center">
                  <Factory className="w-8 h-8 text-white" />
                </div>
              </div>
              <CardTitle className="text-2xl">Barão das Madeiras</CardTitle>
              <CardDescription>
                Beneficiamento e comercialização de madeiras
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              <Button 
                onClick={() => handleCompanySelect('MADEIRAS')} 
                className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white hover:scale-105 transition-all duration-300"
              >
                Acessar Sistema
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Features */}
        <div className="text-center">
          <p className="text-muted-foreground mb-4">
            Gestão completa com módulos integrados
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {[
              "Marketing", "Comercial", "Financeiro", "Estoque", 
              "Produção", "RH", "Logística", "Relatórios IA"
            ].map((module) => (
              <span 
                key={module}
                className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm"
              >
                {module}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Index;