import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  BarChart3, 
  Users, 
  ShoppingCart, 
  Package, 
  DollarSign, 
  UserCheck, 
  Truck, 
  TrendingUp,
  Settings,
  Bell,
  Search,
  Calendar,
  Target,
  Zap,
  Factory,
  Store
} from "lucide-react";
import grupoBaraoLogo from "@/assets/grupo-barao-logo.png";

const Dashboard = () => {
  const [selectedCompany, setSelectedCompany] = useState<"loja" | "madereira">("loja");

  const modules = [
    {
      id: "marketing",
      title: "Marketing",
      description: "Google/Meta Ads, KPIs e campanhas",
      icon: TrendingUp,
      color: "from-pink-500 to-rose-500",
      kpis: ["ROAS: 4.2x", "CAC: R$ 125", "CTR: 3.8%"],
      active: true
    },
    {
      id: "comercial",
      title: "Comercial",
      description: "CRM, atendimento e pós-venda",
      icon: Users,
      color: "from-blue-500 to-cyan-500",
      kpis: ["Leads: 247", "Conv: 32%", "NPS: 8.7"],
      active: true
    },
    {
      id: "producao",
      title: "Produção",
      description: "Acabamento e controle de qualidade",
      icon: Factory,
      color: "from-orange-500 to-amber-500",
      kpis: ["Em Prod: 45", "Entregues: 128", "Prazo: 95%"],
      active: selectedCompany === "madereira"
    },
    {
      id: "fornecedores",
      title: "Fornecedores",
      description: "Compras e gestão de fornecedores",
      icon: Package,
      color: "from-purple-500 to-violet-500",
      kpis: ["Ativos: 23", "Pedidos: 12", "Prazo: 98%"],
      active: true
    },
    {
      id: "estoque",
      title: "Estoque",
      description: "Controle e alertas de estoque",
      icon: ShoppingCart,
      color: "from-green-500 to-emerald-500",
      kpis: ["Itens: 1.2k", "Baixo: 8", "Giro: 2.3x"],
      active: true
    },
    {
      id: "financeiro",
      title: "Financeiro",
      description: "Fluxo de caixa e DRE",
      icon: DollarSign,
      color: "from-green-600 to-green-500",
      kpis: ["Receita: R$ 890k", "Meta: 103%", "P.E: R$ 320k"],
      active: true
    },
    {
      id: "rh",
      title: "Recursos Humanos",
      description: "Gestão de pessoas e ponto",
      icon: UserCheck,
      color: "from-indigo-500 to-blue-500",
      kpis: ["Colab: 87", "Presença: 96%", "H.E: 12h"],
      active: true
    },
    {
      id: "logistica",
      title: "Logística",
      description: "Entregas e roteirização",
      icon: Truck,
      color: "from-red-500 to-pink-500",
      kpis: ["Entregas: 45", "No Prazo: 94%", "KM: 1.2k"],
      active: true
    },
    {
      id: "relatorios",
      title: "Relatórios IA",
      description: "Visão 360 com insights inteligentes",
      icon: BarChart3,
      color: "from-cyan-500 to-blue-500",
      kpis: ["Dashboards: 12", "Alerts: 3", "Insights: 8"],
      active: true
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="flex h-16 items-center justify-between px-6">
          <div className="flex items-center space-x-4">
            <img src={grupoBaraoLogo} alt="Grupo Barão" className="w-8 h-8 logo-glow" />
            <h1 className="text-xl font-bold text-gradient-primary">Barão Hub</h1>
          </div>

          <div className="flex items-center space-x-4">
            {/* Company Selector */}
            <div className="flex bg-muted rounded-lg p-1">
              <Button
                variant={selectedCompany === "loja" ? "default" : "ghost"}
                size="sm"
                onClick={() => setSelectedCompany("loja")}
                className="flex items-center space-x-2"
              >
                <Store className="w-4 h-4" />
                <span>Barão dos Móveis</span>
              </Button>
              <Button
                variant={selectedCompany === "madereira" ? "default" : "ghost"}
                size="sm"
                onClick={() => setSelectedCompany("madereira")}
                className="flex items-center space-x-2"
              >
                <Factory className="w-4 h-4" />
                <span>Barão das Madeiras</span>
              </Button>
            </div>

            <Button variant="ghost" size="sm">
              <Search className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" className="relative">
              <Bell className="w-4 h-4" />
              <Badge className="absolute -top-1 -right-1 w-2 h-2 p-0 bg-red-500" />
            </Button>
            <Button variant="ghost" size="sm">
              <Settings className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="p-6">
        {/* Welcome Section */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-3xl font-bold mb-2">
                Bem-vindo ao {selectedCompany === "loja" ? "Barão dos Móveis" : "Barão das Madeiras"}
              </h2>
              <p className="text-muted-foreground">
                {new Date().toLocaleDateString('pt-BR', { 
                  weekday: 'long', 
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric' 
                })}
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Última atualização: agora</span>
            </div>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="glass-card border-l-4 border-l-green-500">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Faturamento Hoje</p>
                  <p className="text-2xl font-bold text-green-400">R$ 45.2k</p>
                  <p className="text-xs text-green-400">+12% vs ontem</p>
                </div>
                <Target className="w-8 h-8 text-green-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card border-l-4 border-l-blue-500">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Atendimentos</p>
                  <p className="text-2xl font-bold text-blue-400">127</p>
                  <p className="text-xs text-blue-400">+8 vs ontem</p>
                </div>
                <Users className="w-8 h-8 text-blue-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card border-l-4 border-l-purple-500">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Pedidos</p>
                  <p className="text-2xl font-bold text-purple-400">89</p>
                  <p className="text-xs text-purple-400">+15% vs ontem</p>
                </div>
                <ShoppingCart className="w-8 h-8 text-purple-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card border-l-4 border-l-orange-500">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Meta Mensal</p>
                  <p className="text-2xl font-bold text-orange-400">103%</p>
                  <p className="text-xs text-orange-400">Acima da meta</p>
                </div>
                <Zap className="w-8 h-8 text-orange-400" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Modules Grid */}
        <div className="mb-8">
          <h3 className="text-2xl font-bold mb-6">Módulos do Sistema</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {modules.map((module) => (
              <Card 
                key={module.id} 
                className={`glass-card hover:scale-105 transition-all duration-300 cursor-pointer ${
                  !module.active ? 'opacity-50' : ''
                }`}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className={`w-12 h-12 rounded-lg bg-gradient-to-r ${module.color} flex items-center justify-center`}>
                      <module.icon className="w-6 h-6 text-white" />
                    </div>
                    {module.active ? (
                      <Badge variant="default" className="bg-green-500">Ativo</Badge>
                    ) : (
                      <Badge variant="secondary">Inativo</Badge>
                    )}
                  </div>
                  <CardTitle className="text-lg">{module.title}</CardTitle>
                  <CardDescription>{module.description}</CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-1">
                    {module.kpis.map((kpi, index) => (
                      <div key={index} className="text-xs text-muted-foreground flex justify-between">
                        <span>{kpi.split(':')[0]}:</span>
                        <span className="font-medium text-foreground">{kpi.split(':')[1]}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Bell className="w-5 h-5" />
                <span>Notificações Recentes</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start space-x-3 p-3 rounded-lg bg-muted/50">
                <div className="w-2 h-2 bg-red-500 rounded-full mt-2" />
                <div>
                  <p className="text-sm font-medium">Estoque baixo</p>
                  <p className="text-xs text-muted-foreground">Mesa de Jantar Oak - 3 unidades restantes</p>
                </div>
              </div>
              <div className="flex items-start space-x-3 p-3 rounded-lg bg-muted/50">
                <div className="w-2 h-2 bg-green-500 rounded-full mt-2" />
                <div>
                  <p className="text-sm font-medium">Pedido finalizado</p>
                  <p className="text-xs text-muted-foreground">Cliente Maria Silva - Entrega programada</p>
                </div>
              </div>
              <div className="flex items-start space-x-3 p-3 rounded-lg bg-muted/50">
                <div className="w-2 h-2 bg-blue-500 rounded-full mt-2" />
                <div>
                  <p className="text-sm font-medium">Novo lead</p>
                  <p className="text-xs text-muted-foreground">João Santos - Interesse em móveis planejados</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <BarChart3 className="w-5 h-5" />
                <span>Insights IA</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-3 rounded-lg bg-primary/10 border border-primary/20">
                <p className="text-sm font-medium text-primary">💡 Oportunidade</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Campanha "Móveis de Sala" com +40% de conversão. Considere aumentar o budget.
                </p>
              </div>
              <div className="p-3 rounded-lg bg-orange-500/10 border border-orange-500/20">
                <p className="text-sm font-medium text-orange-400">⚠️ Atenção</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Prazo médio de entrega aumentou 2 dias. Revisar fluxo de produção.
                </p>
              </div>
              <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20">
                <p className="text-sm font-medium text-green-400">✅ Destaque</p>
                <p className="text-xs text-muted-foreground mt-1">
                  NPS subiu para 8.7. Estratégia de pós-venda está funcionando bem.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;