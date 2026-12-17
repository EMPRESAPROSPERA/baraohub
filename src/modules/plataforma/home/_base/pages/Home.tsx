import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/core/ui/library/collapsible";
import { 
  AlertTriangle, 
  ArrowRight, 
  BarChart, 
  BarChart3, 
  Bell, 
  Calculator, 
  Calendar, 
  CheckCircle,
  ChevronDown,
  Clock,
  Cog,
  Database,
  DollarSign,
  ExternalLink,
  Factory,
  FileText,
  Mail,
  MessageSquare,
  DollarSign as MoneyIcon,
  Package,
  Phone,
  Search,
  Settings,
  ShoppingCart,
  Sofa,
  Store,
  Target,
  TrendingUp,
  Truck,
  UserCheck,
  Users,
  Zap
} from "lucide-react";
import grupoBaraoLogo from "@/assets/grupo-barao-logo.png";
import { useDashboardMetrics, useDashboardNotifications, useUserProfile } from "@/modules/plataforma/home/_base/hooks/useDashboardData";
import { useModuleKPIs } from "@/modules/plataforma/home/_base/hooks/useHomeData";
import { useMoveisHomeKPIs } from "@/modules/plataforma/home/_base/hooks/useMoveisHomeKPIs";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { COMPANY_CODES } from "@/core/constants/companies";
import { MadeirasHelpActions } from "@/modules/plataforma/home/_base/components/MadeirasHelpActions";
import { MoveisHelpActions } from "@/modules/plataforma/home/_base/components/MoveisHelpActions";
import { NoCompanyAccess } from "@/core/ui/components/NoCompanyAccess";
import { MissaoGrupoCard } from "@/modules/plataforma/home/_base/components/dashboard/MissaoGrupoCard";
import { formatKpiNumber, toFiniteNumber } from "@/modules/plataforma/home/_base/utils/dashboardValues";

const Dashboard = () => {
  const { data: userProfile } = useUserProfile();
  const { data: companyScope, isAdmin, companies, setCompanyId, isLoading: scopeLoading } = useCompanyScope();
  
  const [expandedModule, setExpandedModule] = useState<string | null>(null);
  
  // Memoizar company ID do scope global
  const companyId = companyScope.companyId;
  
  console.log('[Dashboard] 🎯 RENDER - companyScope COMPLETO:', {
    'companyScope.companyId': companyScope.companyId,
    'companyId (local)': companyId,
    isAdmin,
    'companies.length': companies.length,
    scopeLoading,
    'localStorage': localStorage.getItem("currentCompanyId"),
  });
  
  // Determinar empresa selecionada (para UI) - DINÂMICO para todos os usuários
  const selectedCompany = useMemo(() => {
    console.log('[Dashboard] 🔄 useMemo EXECUTOU - companyId:', companyId);
    
    if (!companyId || companies.length === 0) {
      console.log('[Dashboard] ❌ useMemo - Sem companyId ou empresas');
      return null;
    }
    
    const company = companies.find(c => c.id === companyId);
    
    if (company) {
      console.log('[Dashboard] ✅ Empresa encontrada:', company.name, '| Code:', company.code);
    } else {
      console.log('[Dashboard] ⚠️ Empresa não encontrada na lista. CompanyId:', companyId);
    }
    
    return company || null;
  }, [isAdmin, companyId, companies]);

  const companyCode = String(companyScope.companyCode || selectedCompany?.code || '').toUpperCase();
  const opportunityInsight = companyCode === COMPANY_CODES.MADEIRAS
    ? 'Produtos com estoque positivo e preço de venda preenchido estão prontos para orçamento.'
    : 'Campanha "Móveis de Sala" com +40% de conversão. Considere aumentar o budget.';
  
  // Hooks para dados do dashboard (SEMPRE chamados - não condicionais!)
  console.log('[Dashboard] 🔧 Chamando hooks com:', {
    companyId,
    'companyScope.role': companyScope.role,
    'userProfile?.role': userProfile?.role,
    'companyScope.userId': companyScope.userId
  });

  const { data: metrics } = useDashboardMetrics(companyId, companyScope.role);
  const { data: notifications } = useDashboardNotifications(companyScope.userId || null);
  const { data: moduleKPIs } = useModuleKPIs(companyId, companyScope.role);

  // Móveis: KPIs específicos do nicho (não afeta Madeiras)
  const isMoveis = selectedCompany?.code === COMPANY_CODES.MOVEIS;
  const { data: moveisKPIs } = useMoveisHomeKPIs(companyId, isMoveis);

  console.log('[Dashboard] 📊 Dados recebidos:', {
    'metrics': metrics,
    'moduleKPIs': moduleKPIs,
    'moduleKPIs.gestaoInterna': moduleKPIs?.gestaoInterna,
    'moduleKPIs.comercial': moduleKPIs?.comercial,
    'moduleKPIs.logistica': moduleKPIs?.logistica,
    'isMoveis': isMoveis,
    'moveisKPIs': moveisKPIs,
  });

  // Memoizar módulos para evitar recriação em cada render (mantido para compatibilidade)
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
        `ROAS: ${formatKpiNumber(moduleKPIs?.marketing?.roas, 1)}x`,
        `CAC: R$ ${formatKpiNumber(moduleKPIs?.marketing?.cac)}`,
        `CTR: ${formatKpiNumber(moduleKPIs?.marketing?.ctr, 1)}%`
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
        `Leads: ${formatKpiNumber(moduleKPIs?.comercial?.leads)}`,
        `Conv: ${formatKpiNumber(moduleKPIs?.comercial?.conversion)}%`,
        `NPS: ${formatKpiNumber(moduleKPIs?.comercial?.nps)}`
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
        `Em Prod: ${formatKpiNumber(moduleKPIs?.producao?.inProduction)}`,
        `Entregues: ${formatKpiNumber(moduleKPIs?.producao?.delivered)}`,
        `Prazo: ${formatKpiNumber(moduleKPIs?.producao?.onTimeDelivery)}%`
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
        `Entregas: ${formatKpiNumber(moduleKPIs?.logistica?.deliveries)}`,
        `No Prazo: ${formatKpiNumber(moduleKPIs?.logistica?.onTime)}%`,
        `KM: ${formatKpiNumber(moduleKPIs?.logistica?.totalKm, 1)}k`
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
        `Colab: ${formatKpiNumber(moduleKPIs?.rh?.employees)}`,
        `Presença: ${formatKpiNumber(moduleKPIs?.rh?.attendance)}%`,
        `H.E: ${formatKpiNumber(moduleKPIs?.rh?.overtime)}h`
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
      id: "meu-ponto",
      title: "Meu Ponto",
      description: "Bater ponto pelo rosto",
      icon: Clock,
      route: "/meu-ponto",
      kpis: ["Entrada e saída", "Intervalo"],
      active: true,
      options: [
        { name: "Bater ponto", description: "Pelo celular, com foto e localização", icon: Clock, connections: ["rh"] }
      ]
    },
    {
      id: "meus-holerites",
      title: "Meus Holerites",
      description: "Conferir e assinar holerites",
      icon: FileText,
      route: "/meus-holerites",
      kpis: ["Conferir", "Assinar"],
      active: true,
      options: [
        { name: "Holerites", description: "Receber, conferir, contestar ou assinar", icon: FileText, connections: ["rh"] }
      ]
    },
    {
      id: "estoque",
      title: "Produtos",
      description: "Catálogo, Estoque e Movimentações",
      icon: Package,
      route: "/produtos/catalogo",
      kpis: [
        `Peças: ${moduleKPIs?.estoque.totalPieces || 0}`,
        `Baixo: ${formatKpiNumber(moduleKPIs?.estoque?.lowStock)}`,
        `m³ Total: ${formatKpiNumber(
          Object.values(moduleKPIs?.estoque?.cubicMetersByEssence || {}).reduce(
            (sum: number, entry: unknown) =>
              sum + toFiniteNumber((entry as { totalM3?: unknown })?.totalM3),
            0,
          ),
          2,
        )}`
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
        `Ativos: ${formatKpiNumber(moduleKPIs?.fornecedores?.activeSuppliers)}`,
        `Pedidos: ${formatKpiNumber(moduleKPIs?.fornecedores?.pendingOrders)}`,
        `Prazo: ${formatKpiNumber(moduleKPIs?.fornecedores?.onTimeDelivery)}%`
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
        `Receita: R$ ${formatKpiNumber(moduleKPIs?.financeiro?.monthlyRevenue)}k`,
        `Meta: ${formatKpiNumber(moduleKPIs?.financeiro?.targetProgress)}%`,
        `P.E: R$ ${formatKpiNumber(moduleKPIs?.financeiro?.breakEven)}k`
      ],
      active: true,
      options: [
        { name: "Fluxo de Caixa", description: "Entradas e saídas", icon: MoneyIcon, connections: ["comercial", "fornecedores"] },
        { name: "Contas a Pagar", description: "Fornecedores e despesas", icon: FileText, connections: ["fornecedores"] },
        { name: "Contas a Receber", description: "Clientes e vendas", icon: CheckCircle, connections: ["comercial"] },
        { name: "DRE", description: "Demonstração de resultados", icon: BarChart, connections: ["relatorios"] }
      ]
    },
    // Precificação Madeiras — REMOVIDO (módulo oculto para ambas empresas)
    // ...(isAdmin && companyId === "ca5a72d0-55af-4367-bb99-255b2c43c580" ? [{ ... }] : []),
    // Módulo Precificação Móveis — OCULTO no go-live (100% placeholder, feature futura)
    // ...(isAdmin && companyId === "f7e8d9c0-1234-5678-9abc-def012345678" ? [{ ... }] : [])
  ], [moduleKPIs, isAdmin, companyId]); // Dependência dos KPIs, status admin e companyId

  // ─────────────────────────────────────────────────────────────────────────
  // KPIs específicos da Barão dos Móveis (não afeta Madeiras).
  // Substituem métricas defasadas/hard-coded (NPS, Presença, H.E., P.E., NaN%)
  // por dados reais do fluxo Móveis: Orçamentos, Produção, Logística, Financeiro.
  // ─────────────────────────────────────────────────────────────────────────
  const modulesMoveis = useMemo(() => [
    {
      id: "gestao-interna",
      title: "Gestão Interna",
      description: "Reuniões, atas e plano de ação",
      icon: Calendar,
      route: "/gestao-interna",
      kpis: [
        `Reuniões: ${moveisKPIs?.gestaoInterna.reunioes ?? 0}`,
        `Ações: ${moveisKPIs?.gestaoInterna.acoes ?? 0}`,
        `Concluídas: ${moveisKPIs?.gestaoInterna.concluidas ?? 0}%`,
      ],
      active: true,
      options: [
        { name: "Reuniões", description: "Missão e one-on-one", icon: Users, connections: ["rh"] },
        { name: "Atas", description: "Registro de reuniões", icon: FileText, connections: ["rh"] },
        { name: "Plano de Ação", description: "5W2H e acompanhamento", icon: CheckCircle, connections: ["producao", "comercial"] },
        { name: "Relatórios IA", description: "Insights e análises", icon: BarChart3, connections: ["relatorios"] },
      ],
    },
    {
      id: "marketing",
      title: "Marketing",
      description: "Google/Meta Ads, KPIs e campanhas",
      icon: TrendingUp,
      route: "/marketing",
      kpis: [
        `ROAS: ${formatKpiNumber(moduleKPIs?.marketing?.roas, 1)}x`,
        `CAC: R$ ${formatKpiNumber(moduleKPIs?.marketing?.cac)}`,
        `CTR: ${formatKpiNumber(moduleKPIs?.marketing?.ctr, 1)}%`,
      ],
      active: true,
      options: [
        { name: "Google Ads", description: "Campanhas de busca e display", icon: Search, connections: ["comercial", "relatorios"] },
        { name: "Meta Ads", description: "Facebook e Instagram", icon: MessageSquare, connections: ["comercial", "relatorios"] },
        { name: "Analytics", description: "Acompanhamento de métricas", icon: BarChart, connections: ["relatorios", "financeiro"] },
        { name: "Landing Pages", description: "Páginas de conversão", icon: ExternalLink, connections: ["comercial"] },
      ],
      integrations: ["comercial", "relatorios", "financeiro"],
    },
    {
      id: "comercial",
      title: "Comercial",
      description: "Orçamentos, atendimento e pós-venda",
      icon: Users,
      route: "/comercial",
      kpis: [
        `Orçamentos: ${moveisKPIs?.comercial.orcamentos ?? 0}`,
        `Aprovados: ${moveisKPIs?.comercial.aprovados ?? 0}`,
        `Aprovação: ${moveisKPIs?.comercial.aprovacao ?? 0}%`,
      ],
      active: true,
      options: [
        { name: "Orçamentos", description: "Geração de propostas", icon: FileText, connections: ["financeiro", "producao"] },
        { name: "Atendimento", description: "Suporte ao cliente", icon: Phone, connections: ["rh"] },
        { name: "Pós-venda", description: "Acompanhamento pós-entrega", icon: CheckCircle, connections: ["logistica"] },
      ],
    },
    {
      id: "producao",
      title: "Produção",
      description: "Acabamento e controle de qualidade",
      icon: Factory,
      route: "/producao",
      kpis: [
        `Em Prod: ${moveisKPIs?.producao.inProduction ?? 0}`,
        `Concluídas: ${moveisKPIs?.producao.delivered ?? 0}`,
        `Prazo: ${moveisKPIs?.producao.onTimeDelivery ?? 0}%`,
      ],
      active: true,
      options: [
        { name: "Controle de Produção", description: "Acompanhamento de etapas", icon: Cog, connections: ["logistica"] },
        { name: "Qualidade", description: "Inspeção e testes", icon: CheckCircle, connections: ["comercial"] },
        { name: "Cronograma", description: "Prazos e entregas", icon: Clock, connections: ["comercial", "logistica"] },
      ],
    },
    {
      id: "logistica",
      title: "Logística",
      description: "Entregas e roteirização",
      icon: Truck,
      route: "/logistica",
      kpis: [
        `Entregas: ${moveisKPIs?.logistica.entregas ?? 0}`,
        `Entregues: ${moveisKPIs?.logistica.entregues ?? 0}`,
        `Pendentes: ${moveisKPIs?.logistica.pendentes ?? 0}`,
      ],
      active: true,
      options: [
        { name: "Rotas", description: "Otimização de entregas", icon: Truck, connections: ["comercial"] },
        { name: "Rastreamento", description: "Acompanhamento em tempo real", icon: Search, connections: ["comercial"] },
        { name: "Frota", description: "Gestão de veículos", icon: Cog, connections: ["financeiro"] },
      ],
    },
    {
      id: "rh",
      title: "Recursos Humanos",
      description: "Gestão de pessoas",
      icon: UserCheck,
      route: "/rh",
      kpis: [
        `Colaboradores: ${moveisKPIs?.rh.employees ?? 0}`,
      ],
      active: true,
      options: [
        { name: "Funcionários", description: "Cadastro e gestão", icon: Users, connections: ["producao"] },
        { name: "Folha", description: "Salários e benefícios", icon: MoneyIcon, connections: ["financeiro"] },
      ],
    },
    {
      id: "estoque",
      title: "Produtos",
      description: "Catálogo, Estoque e Movimentações",
      icon: Package,
      route: "/produtos/catalogo",
      kpis: [
        `Produtos: ${moveisKPIs?.estoque.totalProducts ?? 0}`,
        `Valor: R$ ${formatKpiNumber(moveisKPIs?.estoque?.totalSellK, 1)}k`,
        `Críticos: ${moveisKPIs?.estoque.criticalProducts ?? 0}`,
      ],
      active: true,
      options: [
        { name: "Inventário", description: "Controle de produtos", icon: Package, connections: ["comercial"] },
        { name: "Alertas", description: "Estoque mínimo/máximo", icon: AlertTriangle, connections: [] },
        { name: "Movimentações", description: "Entradas e saídas", icon: ArrowRight, connections: ["logistica", "producao"] },
      ],
    },
    {
      id: "fornecedores",
      title: "Fornecedores",
      description: "Compras e gestão de fornecedores",
      icon: Package,
      route: "/fornecedores",
      kpis: [
        `Ativos: ${formatKpiNumber(moduleKPIs?.fornecedores?.activeSuppliers)}`,
        `Pedidos: ${formatKpiNumber(moduleKPIs?.fornecedores?.pendingOrders)}`,
        `Prazo: ${formatKpiNumber(moduleKPIs?.fornecedores?.onTimeDelivery)}%`,
      ],
      active: true,
      options: [
        { name: "Cadastro", description: "Gestão de fornecedores", icon: Database, connections: ["estoque"] },
        { name: "Cotações", description: "Solicitação de preços", icon: MoneyIcon, connections: ["financeiro"] },
        { name: "Pedidos", description: "Compras e entregas", icon: Package, connections: ["estoque", "producao"] },
        { name: "Avaliação", description: "Performance de fornecedores", icon: BarChart, connections: ["relatorios"] },
      ],
    },
    {
      id: "financeiro",
      title: "Financeiro",
      description: "Fluxo de caixa e DRE",
      icon: DollarSign,
      route: "/financeiro",
      kpis: [
        `Receita: R$ ${formatKpiNumber(moveisKPIs?.financeiro?.monthlyRevenueK, 1)}k`,
        `Meta: ${moveisKPIs?.financeiro.targetProgress ?? 0}%`,
        `A Receber: R$ ${formatKpiNumber(moveisKPIs?.financeiro?.receivableK, 1)}k`,
      ],
      active: true,
      options: [
        { name: "Fluxo de Caixa", description: "Entradas e saídas", icon: MoneyIcon, connections: ["comercial"] },
        { name: "Contas a Pagar", description: "Fornecedores e despesas", icon: FileText, connections: [] },
        { name: "Contas a Receber", description: "Clientes e vendas", icon: CheckCircle, connections: ["comercial"] },
        { name: "DRE", description: "Demonstração de resultados", icon: BarChart, connections: ["relatorios"] },
      ],
    },
  ], [moveisKPIs, moduleKPIs]);

  const displayModules = isMoveis ? modulesMoveis : modules;

  // P0 fix 27/04/2026: usuário sem empresa vinculada vê card amigável
  // em vez da tela de "Erro inesperado" que ocorria quando metrics/KPIs
  // tentavam consultar com companyId nulo.
  if (!scopeLoading && !companyId) {
    return (
      <div className="bg-background min-h-screen">
        <NoCompanyAccess />
      </div>
    );
  }

  return (
    <div className="bg-background">
      {/* Main Content */}
      <div className="p-6">
        {/* Welcome Section */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-3xl font-bold mb-2">
                Bem-vindo ao {selectedCompany?.name || "Barão Hub"}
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

        {/* Missão 550 — Indicadores do Grupo */}
        <MissaoGrupoCard currentCompanyId={companyId} />

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="glass-card border-l-4 border-l-green-500">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Faturamento Hoje</p>
                  <p className="text-2xl font-bold text-green-400">
                    R$ {formatKpiNumber(toFiniteNumber(metrics?.dailyRevenue) / 1000, 1)}k
                  </p>
                  <p className="text-xs text-green-400">
                    {metrics?.dailyRevenueChange && metrics.dailyRevenueChange >= 0 ? '+' : ''}
                    {formatKpiNumber(metrics?.dailyRevenueChange)}% vs ontem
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
                  <p className="text-2xl font-bold text-primary">{formatKpiNumber(metrics?.interactions)}</p>
                  <p className="text-xs text-primary">
                    {metrics?.interactionsChange && metrics.interactionsChange >= 0 ? '+' : ''}
                    {formatKpiNumber(metrics?.interactionsChange)} vs ontem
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
                  <p className="text-2xl font-bold text-purple-400">{formatKpiNumber(metrics?.orders)}</p>
                  <p className="text-xs text-purple-400">
                    {metrics?.ordersChange && metrics.ordersChange >= 0 ? '+' : ''}
                    {formatKpiNumber(metrics?.ordersChange)}% vs ontem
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
                    {formatKpiNumber(metrics?.monthlyTargetProgress)}%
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
          <div className="flex items-center justify-between flex-wrap gap-3 mb-6">
            <h3 className="text-2xl font-bold">Módulos do Sistema</h3>
            {(() => {
              const code =
                selectedCompany?.code ||
                companyScope.companyCode ||
                (typeof window !== "undefined"
                  ? localStorage.getItem("currentCompanyCode")
                  : null);
              if (code === COMPANY_CODES.MADEIRAS) return <MadeirasHelpActions />;
              if (code === COMPANY_CODES.MOVEIS) return <MoveisHelpActions />;
              return null;
            })()}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayModules.map((module) => (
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
                                const connectedModule = displayModules.find(m => m.id === connection);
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
                  {opportunityInsight}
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
      </div>
    </div>
  );
};

export default Dashboard;
