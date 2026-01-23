import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { ArrowRight, Building2, Factory } from "lucide-react";
import grupoBaraoLogo from "@/assets/grupo-barao-logo.png";
import { ThemeSelector } from "@/core/ui/components/ThemeSelector";

const Index = () => {
  const navigate = useNavigate();
  const [hoveredCompany, setHoveredCompany] = useState<string | null>(null);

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

  // Determinar a cor de fundo com base na empresa em hover
  // Determinar a cor de fundo com base na empresa em hover
  const getBackgroundColor = () => {
    if (hoveredCompany === 'MADEIRAS') {
      return 'bg-emerald-50 dark:bg-emerald-950/90';
    } else if (hoveredCompany === 'MOVEIS') {
      return 'bg-blue-50 dark:bg-blue-950/90';
    }
    return 'bg-white dark:bg-[#0f1115]'; // Branco no claro, Cinza empresarial no escuro
  };

  const getGradientOverlay = () => {
    if (hoveredCompany === 'MADEIRAS') {
      return 'from-emerald-100/40 via-white to-white dark:from-emerald-900/40 dark:via-background/50 dark:to-background/50';
    } else if (hoveredCompany === 'MOVEIS') {
      return 'from-blue-100/40 via-white to-white dark:from-blue-900/40 dark:via-background/50 dark:to-background/50';
    }
    return 'from-white via-white to-neutral-50 dark:from-neutral-900/40 dark:via-[#1a1c20] dark:to-[#0f1115]';
  };

  // Determinar cor do título
  const getTitleColor = () => {
    if (hoveredCompany === 'MADEIRAS') return 'text-emerald-600 dark:text-emerald-400 drop-shadow-[0_0_15px_rgba(16,185,129,0.3)]';
    if (hoveredCompany === 'MOVEIS') return 'text-blue-600 dark:text-blue-400 drop-shadow-[0_0_15px_rgba(59,130,246,0.3)]';
    return 'text-neutral-900 dark:text-white drop-shadow-sm dark:drop-shadow-[0_0_15px_rgba(255,255,255,0.2)]';
  };

  // Variáveis css dinâmicas para o brilho
  const getThemeVariables = () => {
    if (hoveredCompany === 'MADEIRAS') {
      return {
        '--primary': '142 76% 36%',
        '--primary-glow': '142 76% 45%'
      } as React.CSSProperties;
    } else if (hoveredCompany === 'MOVEIS') {
      return {
        '--primary': '217 91% 60%',
        '--primary-glow': '224 76% 48%'
      } as React.CSSProperties;
    }
    // Branco/Neutro para estado padrão
    return {
      '--primary': '0 0% 100%',
      '--primary-glow': '0 0% 80%'
    } as React.CSSProperties;
  };

  // Determine logo border color based on hover
  const getLogoBorderColor = () => {
    if (hoveredCompany === 'MADEIRAS') return 'border-emerald-500 dark:border-emerald-400';
    if (hoveredCompany === 'MOVEIS') return 'border-blue-500 dark:border-blue-400';
    return 'border-neutral-300 dark:border-white/10'; // Lighter gray default
  };

  return (
    <div 
      className={`min-h-screen flex items-center justify-center relative overflow-hidden transition-colors duration-700 ease-in-out ${getBackgroundColor()}`}
      style={getThemeVariables()}
    >
      {/* Theme Selector - Top Right */}
      <div className="absolute top-4 right-4 z-20">
        <ThemeSelector />
      </div>

      {/* Background with glassmorphism */}
      <div className={`absolute inset-0 bg-gradient-to-br transition-all duration-700 ease-in-out ${getGradientOverlay()}`}>
        <div 
          className="absolute inset-0 transition-opacity duration-700" 
          style={{
            background: 'radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.03), transparent 70%)',
            opacity: 1
          }}
        />
        {/* Animated Orbs - Dynamic colors based on selection */}
        <div 
          className={`absolute top-20 left-20 w-72 h-72 rounded-full blur-3xl animate-float transition-all duration-700 ${
            hoveredCompany === 'MADEIRAS' ? 'bg-emerald-600/20 opacity-100' : 
            hoveredCompany === 'MOVEIS' ? 'bg-blue-600/20 opacity-100' : 'bg-white/5 opacity-50'
          }`} 
        />
        <div 
          className={`absolute bottom-20 right-20 w-96 h-96 rounded-full blur-3xl animate-float transition-all duration-700 ${
            hoveredCompany === 'MADEIRAS' ? 'bg-green-600/20 opacity-100' : 
            hoveredCompany === 'MOVEIS' ? 'bg-cyan-600/20 opacity-100' : 'bg-white/5 opacity-50'
          }`}
          style={{ animationDelay: "-3s" }} 
        />
      </div>

      {/* Content */}
      <div className="relative z-10 max-w-4xl mx-auto px-6">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <div className="relative group">
              <img 
                src={grupoBaraoLogo} 
                alt="Grupo Barão"
                className={`w-24 h-24 object-contain rounded-full border-2 bg-white/50 dark:bg-transparent logo-glow animate-pulse-glow transition-all duration-500 group-hover:scale-110 p-1 ${getLogoBorderColor()}`}
              />
              <div className={`absolute -inset-6 rounded-full blur-xl -z-10 transition-colors duration-500 ${
                hoveredCompany === 'MADEIRAS' ? 'bg-emerald-500/20' : 
                hoveredCompany === 'MOVEIS' ? 'bg-blue-500/20' : 'bg-white/10'
              }`} />
            </div>
          </div>
          <h1 className={`text-5xl font-bold mb-4 tracking-tight transition-all duration-500 ${getTitleColor()}`}>
            Barão Hub
          </h1>
          <p className="text-xl text-muted-foreground mb-8 font-light">
            Central de Gestão Integrada do Grupo Barão
          </p>
        </div>

        {/* Companies - Reordered: Madeiras First */}
        <div className="grid md:grid-cols-2 gap-8 mb-8">
          {/* Barão das Madeiras */}
          <Card 
            className={`glass-card border-2 transition-all duration-300 transform cursor-pointer relative overflow-hidden group/card ${
              hoveredCompany === 'MADEIRAS' 
                ? 'scale-105 border-emerald-500/50 shadow-[0_0_30px_rgba(16,185,129,0.2)]' 
                : 'hover:scale-102 border-neutral-200 dark:border-white/5 opacity-100'
            }`}
            style={{
              background: 'linear-gradient(135deg, rgba(6, 78, 59, 0.1), rgba(6, 78, 59, 0.05))' // Emerald tint
            }}
            onMouseEnter={() => setHoveredCompany('MADEIRAS')}
            onMouseLeave={() => setHoveredCompany(null)}
            onClick={() => handleCompanySelect('MADEIRAS')}
          >
            <div className={`absolute inset-0 bg-emerald-500/10 transition-opacity duration-300 ${
              hoveredCompany === 'MADEIRAS' ? 'opacity-100' : 'opacity-0'
            }`} />
            
            <CardHeader className="text-center relative z-10">
              <div className="flex justify-center mb-4">
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-all duration-300 ${
                  hoveredCompany === 'MADEIRAS' 
                    ? 'bg-gradient-to-br from-emerald-500 to-green-600 shadow-lg shadow-emerald-500/20' 
                    : 'bg-emerald-100 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-500/20 border'
                }`}>
                  <Factory className={`w-8 h-8 transition-colors duration-300 ${
                    hoveredCompany === 'MADEIRAS' ? 'text-white' : 'text-emerald-700 dark:text-emerald-500'
                  }`} />
                </div>
              </div>
              <CardTitle className="text-2xl font-bold text-emerald-950 dark:text-white transition-colors">Barão das Madeiras</CardTitle>
              <CardDescription className="text-neutral-600 dark:text-neutral-400 transition-colors">
                Beneficiamento e comercialização de madeiras
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center relative z-10">
              <Button 
                onClick={(e) => { e.stopPropagation(); handleCompanySelect('MADEIRAS'); }}
                className="w-full transition-all duration-300 font-medium bg-gradient-to-r !from-emerald-600 !to-green-600 hover:!from-emerald-500 hover:!to-green-500 text-white shadow-lg border-0"
              >
                Acessar Sistema
                <ArrowRight className={`w-4 h-4 ml-2 transition-transform duration-300 ${
                  hoveredCompany === 'MADEIRAS' ? 'translate-x-1' : ''
                }`} />
              </Button>
            </CardContent>
          </Card>

          {/* Barão dos Móveis */}
          <Card 
            className={`glass-card border-2 transition-all duration-300 transform cursor-pointer relative overflow-hidden group/card ${
              hoveredCompany === 'MOVEIS' 
                ? 'scale-105 border-blue-500/50 shadow-[0_0_30px_rgba(59,130,246,0.2)]' 
                : 'hover:scale-102 border-neutral-200 dark:border-white/5 opacity-100'
            }`}
             style={{
              background: 'linear-gradient(135deg, rgba(30, 58, 138, 0.1), rgba(30, 58, 138, 0.05))' // Blue tint
            }}
            onMouseEnter={() => setHoveredCompany('MOVEIS')}
            onMouseLeave={() => setHoveredCompany(null)}
            onClick={() => handleCompanySelect('MOVEIS')}
          >
            <div className={`absolute inset-0 bg-blue-500/10 transition-opacity duration-300 ${
              hoveredCompany === 'MOVEIS' ? 'opacity-100' : 'opacity-0'
            }`} />

            <CardHeader className="text-center relative z-10">
              <div className="flex justify-center mb-4">
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-all duration-300 ${
                  hoveredCompany === 'MOVEIS' 
                    ? 'bg-gradient-to-br from-blue-500 to-cyan-600 shadow-lg shadow-blue-500/20' 
                    : 'bg-blue-100 border-blue-200 dark:bg-blue-950/30 dark:border-blue-500/20 border'
                }`}>
                  <Building2 className={`w-8 h-8 transition-colors duration-300 ${
                    hoveredCompany === 'MOVEIS' ? 'text-white' : 'text-blue-700 dark:text-blue-500'
                  }`} />
                </div>
              </div>
              <CardTitle className="text-2xl font-bold text-blue-950 dark:text-white transition-colors">Barão dos Móveis</CardTitle>
              <CardDescription className="text-neutral-600 dark:text-neutral-400 transition-colors">
                Móveis planejados e decoração residencial
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center relative z-10">
              <Button 
                onClick={(e) => { e.stopPropagation(); handleCompanySelect('MOVEIS'); }} 
                className="w-full transition-all duration-300 font-medium bg-gradient-to-r !from-blue-600 !to-cyan-600 hover:!from-blue-500 hover:!to-cyan-500 text-white shadow-lg border-0"
              >
                Acessar Sistema
                <ArrowRight className={`w-4 h-4 ml-2 transition-transform duration-300 ${
                  hoveredCompany === 'MOVEIS' ? 'translate-x-1' : ''
                }`} />
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Features */}
        <div className="text-center">
          <p className="text-muted-foreground mb-4 text-sm font-medium uppercase tracking-wider opacity-70">
            Gestão completa com módulos integrados
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {[
              "Marketing", "Comercial", "Financeiro", "Estoque", 
              "Produção", "RH", "Logística", "Relatórios IA"
            ].map((module) => (
              <span 
                key={module}
                className="px-3 py-1 bg-secondary/30 border border-border/50 text-foreground/80 rounded-full text-xs font-medium hover:bg-secondary/50 transition-colors cursor-default"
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