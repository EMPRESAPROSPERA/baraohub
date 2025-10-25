
import { Button } from "@/core/ui/library/button";
import { useNavigate } from "react-router-dom";
import { Home, ArrowLeft, Search } from "lucide-react";

const NotFound = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen premium-bg flex items-center justify-center p-6">
      {/* Elementos decorativos de fundo */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-20 left-20 w-72 h-72 bg-[#A48CF0]/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-20 right-20 w-96 h-96 bg-[#91C8F6]/20 rounded-full blur-3xl animate-pulse" style={{animationDelay: '1s'}}></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-[#B9FBC0]/15 rounded-full blur-3xl animate-pulse" style={{animationDelay: '2s'}}></div>
      </div>

      <div className="glass-card p-12 max-w-2xl w-full text-center animate-fade-in-up hover-lift">
        {/* Ícone 404 Premium */}
        <div className="mb-8">
          <div className="text-9xl font-bold text-gradient mb-4">404</div>
          <div className="w-24 h-1 bg-gradient-to-r from-[#A48CF0] to-[#91C8F6] mx-auto rounded-full"></div>
        </div>

        {/* Título e Descrição */}
        <h1 className="heading-premium text-gradient mb-4">
          Página Não Encontrada
        </h1>
        <p className="subheading-premium mb-8 max-w-md mx-auto">
          A página que você está procurando não existe ou foi movida para outro local.
        </p>

        {/* Sugestões Premium */}
        <div className="glass-section mb-8">
          <h3 className="text-lg font-semibold text-gradient mb-4">
            Sugestões para você:
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="glass-button p-4 rounded-xl hover:scale-105 transition-transform">
              <Home className="w-6 h-6 text-[#A48CF0] mx-auto mb-2" />
              <p className="text-sm font-medium">Voltar ao Dashboard</p>
            </div>
            <div className="glass-button p-4 rounded-xl hover:scale-105 transition-transform">
              <Search className="w-6 h-6 text-[#91C8F6] mx-auto mb-2" />
              <p className="text-sm font-medium">Procurar no Sistema</p>
            </div>
            <div className="glass-button p-4 rounded-xl hover:scale-105 transition-transform">
              <ArrowLeft className="w-6 h-6 text-[#B9FBC0] mx-auto mb-2" />
              <p className="text-sm font-medium">Página Anterior</p>
            </div>
          </div>
        </div>

        {/* Botões de Ação Premium */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button
            onClick={() => navigate("/")}
            size="lg"
            className="gentle-glow"
          >
            <Home className="w-5 h-5 mr-2" />
            Voltar ao Dashboard
          </Button>
          <Button
            onClick={() => navigate(-1)}
            variant="outline"
            size="lg"
            className="gentle-glow"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Página Anterior
          </Button>
        </div>

        {/* Footer Premium */}
        <div className="mt-12 pt-8 border-t border-[#A48CF0]/10">
          <div className="flex items-center justify-center space-x-3 mb-4">
            <div className="w-8 h-8 bg-gradient-to-r from-[#A48CF0] to-[#91C8F6] rounded-xl flex items-center justify-center">
              <span className="text-white font-bold text-sm">MP</span>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gradient">
                MP Consórcios ERP
              </h3>
              <p className="text-xs text-soft">Sistema Premium</p>
            </div>
          </div>
          <p className="text-sm text-soft">
            Precisa de ajuda? Entre em contato com o suporte técnico.
          </p>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
