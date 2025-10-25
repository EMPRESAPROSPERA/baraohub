import { useState, useEffect, useMemo } from "react";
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
  AlertTriangle,
  Calculator,
  Sofa
} from "lucide-react";
import grupoBaraoLogo from "@/assets/grupo-barao-logo.png";
import { useDashboardMetrics, useDashboardNotifications, useModuleKPIs, useUserProfile } from "@/hooks/useDashboardData";
import { useCompanyScope } from "@/hooks/useCompanyScope";

const Dashboard = () => {
  const { data: userProfile } = useUserProfile();
  const { data: companyScope, isAdmin, companies, setCompanyId } = useCompanyScope();
  const [expandedModule, setExpandedModule] = useState<string | null>(null);
  
  // Memoizar company ID do scope global
  const companyId = companyScope.companyId;
  
  console.log('[Dashboard] 🎯 RENDER - companyScope COMPLETO:', {
    'companyScope.companyId': companyScope.companyId,
    'companyId (local)': companyId,
    isAdmin,
    'localStorage': localStorage.getItem("currentCompanyId"),
  });
  
  // Determinar empresa selecionada para admins (para UI)
  const selectedCompanyType = useMemo(() => {
    console.log('[Dashboard] 🔄 useMemo EXECUTOU - companyId:', companyId);
    
    if (!isAdmin || !companyId) {
      console.log('[Dashboard] ❌ useMemo - Sem admin ou companyId');
      return null;
    }
    
    // Barão dos Móveis
    if (companyId === "f7e8d9c0-1234-5678-9abc-def012345678") {
      console.log('[Dashboard] ✅ useMemo - BARÃO DOS MÓVEIS detectado');
      return "loja";
    }
    
    // Barão das Madeiras
    if (companyId === "ca5a72d0-55af-4367-bb99-255b2c43c580") {
      console.log('[Dashboard] ✅ useMemo - BARÃO DAS MADEIRAS detectado');
      return "madereira";
    }
    
    console.log('[Dashboard] ⚠️ useMemo - Nenhuma empresa reconhecida, companyId:', companyId);
    return null;
  }, [isAdmin, companyId]);
  
  // Hooks para dados do dashboard
  const { data: metrics } = useDashboardMetrics(companyId, companyScope.role);
  const { data: notifications } = useDashboardNotifications(companyScope.userId || null);
  const { data: moduleKPIs } = useModuleKPIs(companyId, companyScope.role);

  // Memoizar módulos para evitar recriação em cada render
  const modules = useMemo(() => [
    {
      id: "gestao-interna",
      title: "Gestão Interna",
      description: "Reuniões, atas e plano de ação",
      icon: Calendar,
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
    },
    // Módulo exclusivo para admins do Barão das Madeiras
    ...(isAdmin && companyId === "ca5a72d0-55af-4367-bb99-255b2c43c580" ? [{
      id: "precificacao",
      title: "Precificação Inteligente",
      description: "Custos e precificação de madeiras",
      icon: Calculator,
      route: "/precificacao",
      kpis: [
        `Produtos: 0`,
        `Listas: 0`,
        `MC Média: 0%`
      ],
      active: true,
      options: [
        { name: "Simulador", description: "Cálculo de preços", icon: Calculator, connections: ["comercial", "financeiro"] },
        { name: "Cadastros", description: "Espécies, grades e produtos", icon: Database, connections: ["estoque"] },
        { name: "Custos", description: "Perfis e operações", icon: MoneyIcon, connections: ["financeiro", "producao"] },
        { name: "Listas de Preços", description: "Precificação por canal", icon: FileText, connections: ["comercial"] }
      ],
      badge: "Admin"
    }] : []),
    // Módulo exclusivo para admins do Barão dos Móveis
    ...(isAdmin && companyId === "f7e8d9c0-1234-5678-9abc-def012345678" ? [{
      id: "precificacao-moveis",
      title: "Precificação - Móveis",
      description: "BOM, processos e manutenção",
      icon: Sofa,
      route: "/precificacao-moveis",
      kpis: [
        `Modelos: 0`,
        `Serviços: 0`,
        `MC Média: 0%`
      ],
      active: true,
      options: [
        { name: "Simulador Móveis", description: "Preço por BOM e processos", icon: Calculator, connections: ["comercial", "financeiro"] },
        { name: "Simulador Manutenção", description: "Serviços de pós-venda", icon: Cog, connections: ["comercial"] },
        { name: "Cadastros", description: "Materiais, modelos e BOM", icon: Database, connections: ["estoque", "producao"] },
        { name: "Listas de Preços", description: "Precificação por canal", icon: FileText, connections: ["comercial"] }
      ],
      badge: "Admin"
    }] : [])
  ], [moduleKPIs, isAdmin, companyId]); // Dependência dos KPIs, status admin e companyId

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-optimized sticky top-0 z-40">
        <div className="flex h-16 items-center justify-between px-6">
          <div className="flex items-center space-x-4">
            <img src={grupoBaraoLogo} alt="Grupo Barão" className="w-8 h-8 logo-glow rounded-lg" />
            <h1 className="text-xl font-bold text-gradient-primary">Barão Hub</h1>
          </div>

          <div className="flex items-center space-x-4">
            {/* Company Selector - apenas para admin/superadmin */}
            {isAdmin && (
              <div className="flex bg-muted rounded-lg p-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    console.log('[Dashboard] 🔥 CLICOU MÓVEIS - Mudando para:', "f7e8d9c0-1234-5678-9abc-def012345678");
                    setCompanyId("f7e8d9c0-1234-5678-9abc-def012345678");
                  }}
                  className={`flex items-center space-x-2 ${
                    selectedCompanyType === "loja" 
                      ? "bg-[hsl(217,91%,60%)] text-white hover:bg-[hsl(217,91%,60%)]/90" 
                      : ""
                  }`}
                >
                  <Store className="w-4 h-4" />
                  <span>Barão dos Móveis</span>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    console.log('[Dashboard] 🔥 CLICOU MADEIRAS - Mudando para:', "ca5a72d0-55af-4367-bb99-255b2c43c580");
                    setCompanyId("ca5a72d0-55af-4367-bb99-255b2c43c580");
                  }}
                  className={`flex items-center space-x-2 ${
                    selectedCompanyType === "madereira" 
                      ? "bg-[hsl(142,76%,36%)] text-white hover:bg-[hsl(142,76%,36%)]/90" 
                      : ""
                  }`}
                >
                  <Factory className="w-4 h-4" />
                  <span>Barão das Madeiras</span>
                </Button>
              </div>
            )}

            <Button 
              variant="ghost" 
              size="sm" 
              className="hover:bg-primary/10 hover:text-primary transition-all hover:scale-105"
              onClick={() => {
                // Funcionalidade de busca será implementada
              }}
            >
              <Search className="w-4 h-4" />
            </Button>
            <Button 
              variant="ghost" 
              size="sm" 
              className="relative hover:bg-primary/10 hover:text-primary transition-all hover:scale-105" 
              onClick={() => {
                // Funcionalidade de notificações será implementada
              }}
            >
              <Bell className="w-4 h-4" />
              <Badge className="absolute -top-1 -right-1 w-2 h-2 p-0 bg-red-500 animate-pulse" />
            </Button>
            <Button variant="ghost" size="sm" className="hover:bg-primary/10 hover:text-primary transition-all hover:scale-105" asChild>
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
                  if (isAdmin && selectedCompanyType) {
                    return selectedCompanyType === "loja" ? "Barão dos Móveis" : "Barão das Madeiras";
                  }
                  // Para usuários normais, buscar nome da empresa via companies array
                  const company = companies.find(c => c.id === companyId);
                  return company?.name || "Dashboard";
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

          <Card className="glass-card border-l-4 border-l-primary">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Atendimentos</p>
                  <p className="text-2xl font-bold text-primary">{metrics?.interactions || 0}</p>
                  <p className="text-xs text-primary">
                    {metrics?.interactionsChange && metrics.interactionsChange >= 0 ? '+' : ''}
                    {metrics?.interactionsChange?.toFixed(0)} vs ontem
                  </p>
                </div>
                <Users className="w-8 h-8 text-primary" />
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card border-l-4 border-l-accent">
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
                  <p className="text-2xl font-bold text-primary">
                    {metrics?.monthlyTargetProgress?.toFixed(0)}%
                  </p>
                  <p className="text-xs text-primary">
                    {(metrics?.monthlyTargetProgress || 0) >= 100 ? 'Acima da meta' : 'Abaixo da meta'}
                  </p>
                </div>
                <Zap className="w-8 h-8 text-primary" />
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
                          <div className="w-12 h-12 rounded-lg bg-primary flex items-center justify-center">
                            <module.icon className="w-6 h-6 text-primary-foreground" />
                          </div>
                          <div className="flex items-center space-x-2">
                            {module.active ? (
                              <Badge variant="default" className="bg-primary">Ativo</Badge>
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
                      notification.type === 'error' ? 'bg-destructive' :
                      notification.type === 'warning' ? 'bg-orange-500' :
                      notification.type === 'success' ? 'bg-primary' :
                      'bg-primary'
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