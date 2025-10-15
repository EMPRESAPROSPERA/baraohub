import { useState, useEffect, useMemo, useCallback } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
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
  Store,
  ChevronDown,
  ExternalLink,
  ArrowRight,
  MessageSquare,
  BarChart,
  DollarSign as MoneyIcon,
  Phone,
  Mail,
  FileText,
  Database,
  Cog,
  Clock,
  CheckCircle,
  AlertTriangle
} from "lucide-react";
import grupoBaraoLogo from "@/assets/grupo-barao-logo.png";
import { useDashboardMetrics, useDashboardNotifications, useModuleKPIs, useUserProfile } from "@/hooks/useDashboardData";

const Dashboard = () => {
  const { data: userProfile } = useUserProfile();
  const [selectedCompany, setSelectedCompany] = useState<"loja" | "madereira">("loja");
  const [expandedModule, setExpandedModule] = useState<string | null>(null);
  
  // Sincronizar selectedCompany quando userProfile carregar
  useEffect(() => {
    if (userProfile?.companies?.code === 'MADEREIRA') {
      setSelectedCompany('madereira');
    }
  }, [userProfile?.companies?.code]);
  
  // Aplicar tema em tempo real ao trocar de empresa
  useEffect(() => {
    if (userProfile?.role === 'superadmin' || userProfile?.role === 'admin_grupo') {
      // Para admins, aplicar tema baseado na empresa selecionada
      const companyCode = selectedCompany === 'madereira' ? 'MADEREIRA' : 'MOVEIS';
      document.documentElement.setAttribute('data-company', companyCode);
    } else if (userProfile?.companies?.code) {
      // Para usuários normais, aplicar tema da empresa do perfil
      document.documentElement.setAttribute('data-company', userProfile.companies.code);
    }
  }, [selectedCompany, userProfile?.role, userProfile?.companies?.code]);
  
  // Memoizar company ID para evitar recálculos
  const companyId = useMemo(() => {
    if (userProfile?.role === 'superadmin' || userProfile?.role === 'admin_grupo') {
      return selectedCompany === "loja" 
        ? "61bda08e-30cf-45f4-bce2-7484f655bf30" 
        : "ca5a72d0-55af-4367-bb99-255b2c43c580";
    }
    return userProfile?.company_id || null;
  }, [userProfile?.role, userProfile?.company_id, selectedCompany]);
  
  // Hooks para dados do dashboard
  const { data: metrics } = useDashboardMetrics(companyId, userProfile?.role);
  const { data: notifications } = useDashboardNotifications(userProfile?.user_id || null);
  const { data: moduleKPIs } = useModuleKPIs(companyId, userProfile?.role);

  // Memoizar módulos para evitar recriação em cada render
  const modules = useMemo(() => [
    {
      id: "gestao-interna",
      title: "Gestão Interna",
      description: "Reuniões, atas e plano de ação",
      icon: Calendar,
      color: "from-cyan-500 to-blue-500",
      route: "/gestao-interna",
      kpis: [
        `Reuniões: ${moduleKPIs?.gestaoInterna?.reunioes || 0}`,
        `Ações: ${moduleKPIs?.gestaoInterna?.acoes || 0}`,
        `Concluídas: ${moduleKPIs?.gestaoInterna?.concluidas || 0}%`
      ],
      active: true,
      options: [
        { name: "Reuniões", description: "Missão e one-on-one", icon: Users, connections: ["rh"] },
        { name: "Atas", description: "Registro de reuniões", icon: FileText, connections: ["rh"] },
        { name: "Plano de Ação", description: "5W2H e acompanhamento", icon: CheckCircle, connections: ["producao", "comercial"] },
        { name: "Relatórios IA", description: "Insights e análises", icon: BarChart3, connections: ["relatorios"] }
      ]
    },
    {
      id: "marketing",
      title: "Marketing",
      description: "Google/Meta Ads, KPIs e campanhas",
      icon: TrendingUp,
      color: "from-pink-500 to-rose-500",
      route: "/marketing",
      kpis: [
        `ROAS: ${moduleKPIs?.marketing.roas?.toFixed(1)}x`,
        `CAC: R$ ${moduleKPIs?.marketing.cac?.toFixed(0)}`,
        `CTR: ${moduleKPIs?.marketing.ctr?.toFixed(1)}%`
      ],
      active: true,
      options: [
        { name: "Google Ads", description: "Campanhas de busca e display", icon: Search, connections: ["comercial", "relatorios"] },
        { name: "Meta Ads", description: "Facebook e Instagram", icon: MessageSquare, connections: ["comercial", "relatorios"] },
        { name: "Analytics", description: "Acompanhamento de métricas", icon: BarChart, connections: ["relatorios", "financeiro"] },
        { name: "Landing Pages", description: "Páginas de conversão", icon: ExternalLink, connections: ["comercial"] }
      ],
      integrations: ["comercial", "relatorios", "financeiro"]
    },
    {
      id: "comercial",
      title: "Comercial",
      description: "CRM, atendimento e pós-venda",
      icon: Users,
      color: "from-blue-500 to-cyan-500",
      route: "/comercial",
      kpis: [
        `Leads: ${moduleKPIs?.comercial.leads}`,
        `Conv: ${moduleKPIs?.comercial.conversion?.toFixed(0)}%`,
        `NPS: ${moduleKPIs?.comercial.nps}`
      ],
      active: true,
      options: [
        { name: "CRM", description: "Gestão de relacionamento", icon: Users, connections: ["marketing", "relatorios"] },
        { name: "Atendimento", description: "Suporte ao cliente", icon: Phone, connections: ["rh"] },
        { name: "Pós-venda", description: "Acompanhamento e NPS", icon: CheckCircle, connections: ["logistica"] },
        { name: "Propostas", description: "Geração de orçamentos", icon: FileText, connections: ["financeiro", "estoque"] }
      ]
    },
    {
      id: "producao",
      title: "Produção",
      description: "Acabamento e controle de qualidade",
      icon: Factory,
      color: "from-orange-500 to-amber-500",
      route: "/producao",
      kpis: [
        `Em Prod: ${moduleKPIs?.producao.inProduction}`,
        `Entregues: ${moduleKPIs?.producao.delivered}`,
        `Prazo: ${moduleKPIs?.producao.onTimeDelivery}%`
      ],
      active: true,
      options: [
        { name: "Controle de Produção", description: "Acompanhamento de etapas", icon: Cog, connections: ["fornecedores", "logistica"] },
        { name: "Qualidade", description: "Inspeção e testes", icon: CheckCircle, connections: ["comercial"] },
        { name: "Cronograma", description: "Prazos e entregas", icon: Clock, connections: ["comercial", "logistica"] },
        { name: "Recursos", description: "Mão de obra e equipamentos", icon: Users, connections: ["rh", "fornecedores"] }
      ]
    },
    {
      id: "logistica",
      title: "Logística",
      description: "Entregas e roteirização",
      icon: Truck,
      color: "from-red-500 to-pink-500",
      route: "/logistica",
      kpis: [
        `Entregas: ${moduleKPIs?.logistica.deliveries}`,
        `No Prazo: ${moduleKPIs?.logistica.onTime?.toFixed(0)}%`,
        `KM: ${moduleKPIs?.logistica.totalKm?.toFixed(1)}k`
      ],
      active: true,
      options: [
        { name: "Rotas", description: "Otimização de entregas", icon: Truck, connections: ["comercial"] },
        { name: "Rastreamento", description: "Acompanhamento em tempo real", icon: Search, connections: ["comercial"] },
        { name: "Frota", description: "Gestão de veículos", icon: Cog, connections: ["financeiro"] },
        { name: "Custos", description: "Análise de frete", icon: MoneyIcon, connections: ["financeiro", "relatorios"] }
      ]
    },
    {
      id: "rh",
      title: "Recursos Humanos",
      description: "Gestão de pessoas e ponto",
      icon: UserCheck,
      color: "from-indigo-500 to-blue-500",
      route: "/rh",
      kpis: [
        `Colab: ${moduleKPIs?.rh.employees}`,
        `Presença: ${moduleKPIs?.rh.attendance}%`,
        `H.E: ${moduleKPIs?.rh.overtime}h`
      ],
      active: true,
      options: [
        { name: "Funcionários", description: "Cadastro e gestão", icon: Users, connections: ["producao"] },
        { name: "Ponto", description: "Controle de horários", icon: Clock, connections: ["financeiro"] },
        { name: "Folha", description: "Salários e benefícios", icon: MoneyIcon, connections: ["financeiro"] },
        { name: "Treinamentos", description: "Capacitação da equipe", icon: CheckCircle, connections: ["producao"] }
      ]
    },
    {
      id: "estoque",
      title: "Estoque",
      description: "Controle e alertas de estoque",
      icon: ShoppingCart,
      color: "from-green-500 to-emerald-500",
      route: "/estoque",
      kpis: [
        `Itens: ${moduleKPIs?.estoque.totalItems?.toFixed(1)}k`,
        `Baixo: ${moduleKPIs?.estoque.lowStock}`,
        `Giro: ${moduleKPIs?.estoque.turnoverRate}x`
      ],
      active: true,
      options: [
        { name: "Inventário", description: "Controle de produtos", icon: Package, connections: ["fornecedores", "comercial"] },
        { name: "Alertas", description: "Estoque mínimo/máximo", icon: AlertTriangle, connections: ["fornecedores"] },
        { name: "Movimentações", description: "Entradas e saídas", icon: ArrowRight, connections: ["logistica", "producao"] },
        { name: "Relatórios", description: "Giro e análises", icon: BarChart, connections: ["relatorios", "financeiro"] }
      ]
    },
    {
      id: "fornecedores",
      title: "Fornecedores",
      description: "Compras e gestão de fornecedores",
      icon: Package,
      color: "from-purple-500 to-violet-500",
      route: "/fornecedores",
      kpis: [
        `Ativos: ${moduleKPIs?.fornecedores.activeSuppliers}`,
        `Pedidos: ${moduleKPIs?.fornecedores.pendingOrders}`,
        `Prazo: ${moduleKPIs?.fornecedores.onTimeDelivery}%`
      ],
      active: true,
      options: [
        { name: "Cadastro", description: "Gestão de fornecedores", icon: Database, connections: ["estoque"] },
        { name: "Cotações", description: "Solicitação de preços", icon: MoneyIcon, connections: ["financeiro"] },
        { name: "Pedidos", description: "Compras e entregas", icon: Package, connections: ["estoque", "producao"] },
        { name: "Avaliação", description: "Performance de fornecedores", icon: BarChart, connections: ["relatorios"] }
      ]
    },
    {
      id: "financeiro",
      title: "Financeiro",
      description: "Fluxo de caixa e DRE",
      icon: DollarSign,
      color: "from-green-600 to-green-500",
      route: "/financeiro",
      kpis: [
        `Receita: R$ ${moduleKPIs?.financeiro.monthlyRevenue?.toFixed(0)}k`,
        `Meta: ${moduleKPIs?.financeiro.targetProgress?.toFixed(0)}%`,
        `P.E: R$ ${moduleKPIs?.financeiro.breakEven}k`
      ],
      active: true,
      options: [
        { name: "Fluxo de Caixa", description: "Entradas e saídas", icon: MoneyIcon, connections: ["comercial", "fornecedores"] },
        { name: "Contas a Pagar", description: "Fornecedores e despesas", icon: FileText, connections: ["fornecedores"] },
        { name: "Contas a Receber", description: "Clientes e vendas", icon: CheckCircle, connections: ["comercial"] },
        { name: "DRE", description: "Demonstração de resultados", icon: BarChart, connections: ["relatorios"] }
      ]
    }
  ], [moduleKPIs]); // Dependência dos KPIs

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-optimized sticky top-0 z-40">
        <div className="flex h-16 items-center justify-between px-6">
          <div className="flex items-center space-x-4">
            <img src={grupoBaraoLogo} alt="Grupo Barão" className="w-8 h-8 logo-glow" />
            <h1 className="text-xl font-bold text-gradient-primary">Barão Hub</h1>
          </div>

          <div className="flex items-center space-x-4">
            {/* Company Selector - apenas para admin/superadmin */}
            {(userProfile?.role === 'superadmin' || userProfile?.role === 'admin_grupo') && (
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
            )}

            <Button variant="ghost" size="sm" onClick={() => {
              // Funcionalidade de busca será implementada
            }}>
              <Search className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" className="relative" onClick={() => {
              // Funcionalidade de notificações será implementada
            }}>
              <Bell className="w-4 h-4" />
              <Badge className="absolute -top-1 -right-1 w-2 h-2 p-0 bg-red-500" />
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/configuracoes">
                <Settings className="w-4 h-4" />
              </Link>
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
                Bem-vindo ao {(() => {
                  if (userProfile?.role === 'superadmin' || userProfile?.role === 'admin_grupo') {
                    return selectedCompany === "loja" ? "Barão dos Móveis" : "Barão das Madeiras";
                  }
                  // Para usuários normais, mostrar baseado na empresa do perfil
                  return userProfile?.companies?.name || "Dashboard";
                })()}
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
                  <p className="text-2xl font-bold text-green-400">
                    R$ {((metrics?.dailyRevenue || 0) / 1000).toFixed(1)}k
                  </p>
                  <p className="text-xs text-green-400">
                    {metrics?.dailyRevenueChange && metrics.dailyRevenueChange >= 0 ? '+' : ''}
                    {metrics?.dailyRevenueChange?.toFixed(0)}% vs ontem
                  </p>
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
                  <p className="text-2xl font-bold text-blue-400">{metrics?.interactions || 0}</p>
                  <p className="text-xs text-blue-400">
                    {metrics?.interactionsChange && metrics.interactionsChange >= 0 ? '+' : ''}
                    {metrics?.interactionsChange?.toFixed(0)} vs ontem
                  </p>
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
                  <p className="text-2xl font-bold text-purple-400">{metrics?.orders || 0}</p>
                  <p className="text-xs text-purple-400">
                    {metrics?.ordersChange && metrics.ordersChange >= 0 ? '+' : ''}
                    {metrics?.ordersChange?.toFixed(0)}% vs ontem
                  </p>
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
                  <p className="text-2xl font-bold text-orange-400">
                    {metrics?.monthlyTargetProgress?.toFixed(0)}%
                  </p>
                  <p className="text-xs text-orange-400">
                    {(metrics?.monthlyTargetProgress || 0) >= 100 ? 'Acima da meta' : 'Abaixo da meta'}
                  </p>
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
              <Collapsible 
                key={module.id}
                open={expandedModule === module.id}
                onOpenChange={(isOpen) => setExpandedModule(isOpen ? module.id : null)}
              >
                <Card 
                  className={`glass-card transition-all duration-300 ${
                    !module.active ? 'opacity-50' : ''
                  } ${expandedModule === module.id ? 'scale-105 shadow-lg' : 'hover:scale-105'}`}
                >
                  <CollapsibleTrigger asChild>
                    <div className="cursor-pointer w-full">
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <div className={`w-12 h-12 rounded-lg bg-gradient-to-r ${module.color} flex items-center justify-center`}>
                            <module.icon className="w-6 h-6 text-white" />
                          </div>
                          <div className="flex items-center space-x-2">
                            {module.active ? (
                              <Badge variant="default" className="bg-green-500">Ativo</Badge>
                            ) : (
                              <Badge variant="secondary">Inativo</Badge>
                            )}
                            <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${
                              expandedModule === module.id ? 'rotate-180' : ''
                            }`} />
                          </div>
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
                    </div>
                  </CollapsibleTrigger>

                  <CollapsibleContent className="animate-accordion-down">
                    <CardContent className="pt-4 border-t border-border/50">
                      <div className="space-y-4">
                        <h4 className="font-semibold text-sm text-primary">Funcionalidades Disponíveis</h4>
                        <div className="grid grid-cols-1 gap-3">
                          {module.options?.map((option, index) => (
                            <div key={index} className="flex items-start space-x-3 p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors">
                              <option.icon className="w-4 h-4 mt-0.5 text-primary" />
                              <div className="flex-1">
                                <p className="text-sm font-medium">{option.name}</p>
                                <p className="text-xs text-muted-foreground">{option.description}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                        
                        <div className="pt-3">
                          <Link to={module.route || `/${module.id}`}>
                            <Button className="w-full" size="sm">
                              <ExternalLink className="w-4 h-4 mr-2" />
                              Acessar {module.title}
                            </Button>
                          </Link>
                        </div>
                        
                        {module.options && module.options.length > 0 && (
                          <div className="pt-3 border-t border-border/30">
                            <h5 className="font-semibold text-xs text-muted-foreground mb-2">Integra com:</h5>
                            <div className="flex flex-wrap gap-1">
                              {Array.from(new Set(module.options.flatMap(option => option.connections))).map((connection) => {
                                const connectedModule = modules.find(m => m.id === connection);
                                return connectedModule ? (
                                  <Badge key={connection} variant="outline" className="text-xs">
                                    {connectedModule.title}
                                  </Badge>
                                ) : null;
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </CollapsibleContent>
                </Card>
              </Collapsible>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Bell className="w-5 h-5" />
                  <span>Notificações Recentes</span>
                </div>
                <Button variant="ghost" size="sm" asChild>
                  <Link to="/configuracoes">
                    <Settings className="w-4 h-4" />
                  </Link>
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {notifications && notifications.length > 0 ? (
                notifications.map((notification) => (
                  <div key={notification.id} className="flex items-start space-x-3 p-3 rounded-lg bg-muted/50">
                    <div className={`w-2 h-2 rounded-full mt-2 ${
                      notification.type === 'error' ? 'bg-red-500' :
                      notification.type === 'warning' ? 'bg-orange-500' :
                      notification.type === 'success' ? 'bg-green-500' :
                      'bg-blue-500'
                    }`} />
                    <div>
                      <p className="text-sm font-medium">{notification.title}</p>
                      <p className="text-xs text-muted-foreground">{notification.message}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-4">
                  <p className="text-sm text-muted-foreground">Nenhuma notificação recente</p>
                </div>
              )}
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