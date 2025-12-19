import { useMemo } from 'react';
import { Badge } from '@/core/ui/library/badge';
import { Button } from '@/core/ui/library/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Input } from '@/core/ui/library/input';
import { ScrollArea } from '@/core/ui/library/scroll-area';
import { Separator } from '@/core/ui/library/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/core/ui/library/tabs';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/core/ui/library/tooltip';
import { PageHeader } from '@/core/ui/library/PageHeader';
import { AutomationCard, AutomationFlowPreview, AutomationRunItem } from '../components';
import {
  Activity,
  BellRing,
  Bot,
  Clock3,
  Filter,
  GitBranch,
  MessageCircle,
  Plus,
  Rocket,
  Sparkles,
  TimerReset,
  Workflow,
  Zap
} from 'lucide-react';

const automations = [
  {
    title: 'Onboarding de leads',
    description: 'Cria tarefas e envia comunicações quando um novo lead chega',
    status: 'active' as const,
    runs: 324,
    triggers: ['Lead criado', 'Webhook CRM'],
    actions: ['Email de boas-vindas', 'Tarefa no CRM'],
    updatedAt: 'há 2h'
  },
  {
    title: 'Reengajamento de oportunidades',
    description: 'Reativa negociações paradas há mais de 14 dias',
    status: 'paused' as const,
    runs: 118,
    triggers: ['Oportunidade parada'],
    actions: ['Mensagem WhatsApp', 'Reatribuir dono'],
    updatedAt: 'Ontem'
  },
  {
    title: 'Pré-venda ativa',
    description: 'Distribui leads inbound e adiciona histórico no prontuário',
    status: 'draft' as const,
    runs: 42,
    triggers: ['Lead inbound'],
    actions: ['Criar ticket', 'Registrar observação'],
    updatedAt: 'Rascunho'
  }
];

const steps = [
  {
    id: 'trigger',
    label: 'Evento: Novo lead no CRM',
    description: 'Webhook de integração cadastrado',
    type: 'trigger' as const,
    icon: Workflow
  },
  {
    id: 'filter',
    label: 'Condição: Score >= 80',
    description: 'Somente leads qualificados seguem',
    type: 'condition' as const,
    icon: Filter
  },
  {
    id: 'message',
    label: 'Ação: Enviar mensagem WhatsApp',
    description: 'Template com variáveis dinâmicas',
    type: 'action' as const,
    icon: MessageCircle
  },
  {
    id: 'task',
    label: 'Ação: Criar tarefa no CRM',
    description: 'Associa ao vendedor correto',
    type: 'action' as const,
    icon: GitBranch
  }
];

const availableTriggers = [
  { icon: BellRing, label: 'Webhook', description: 'Disparos externos com payload' },
  { icon: TimerReset, label: 'Agendamento', description: 'Execuções recorrentes' },
  { icon: Activity, label: 'Eventos internos', description: 'Status do lead e CRM' }
];

const availableActions = [
  { icon: MessageCircle, label: 'Mensagens', description: 'Envie WhatsApp, email ou SMS' },
  { icon: Bot, label: 'Automação interna', description: 'Execute scripts e integrações' },
  { icon: Rocket, label: 'CRM', description: 'Crie tarefas, negócios e atividades' }
];

const runHistory = [
  {
    title: 'Execução #124',
    description: 'Lead inbound - onboarding automático',
    status: 'success' as const,
    timestamp: 'há 5 minutos',
    duration: '2.4s',
    completion: 100
  },
  {
    title: 'Execução #123',
    description: 'Oportunidade reengajada',
    status: 'processing' as const,
    timestamp: 'há 12 minutos',
    duration: '1.9s',
    completion: 72
  },
  {
    title: 'Execução #122',
    description: 'Webhook inválido - payload incompleto',
    status: 'warning' as const,
    timestamp: 'há 35 minutos',
    duration: '0.8s',
    completion: 45
  }
];

export default function AutomationBuilderPage() {
  const activeCount = useMemo(() => automations.filter((item) => item.status === 'active').length, []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Construtor de Automações"
        description="Monte fluxos reutilizáveis usando eventos, condições e ações conectadas ao core"
        icon={Zap}
        actions={
          <div className="flex items-center gap-2">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="outline" size="sm">
                    Guia rápido
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Documentação com exemplos de integrações</TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <Button size="sm" className="gap-2">
              <Plus className="h-4 w-4" />
              Nova automação
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card className="shadow-sm border-border/60">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Automações ativas</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="text-3xl font-semibold text-foreground">{activeCount}</div>
            <p className="text-xs text-muted-foreground">Fluxos rodando em produção</p>
          </CardContent>
        </Card>
        <Card className="shadow-sm border-border/60">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Execuções hoje</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="flex items-center gap-2">
              <div className="text-3xl font-semibold text-foreground">128</div>
              <Badge variant="outline" className="text-xs bg-emerald-50 text-emerald-700 border-emerald-200">+18% vs ontem</Badge>
            </div>
            <p className="text-xs text-muted-foreground">Última execução há 5 min</p>
          </CardContent>
        </Card>
        <Card className="shadow-sm border-border/60">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Integrações conectadas</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="flex items-center gap-2">
              <div className="text-3xl font-semibold text-foreground">6</div>
              <Badge variant="secondary" className="text-xs bg-blue-50 text-blue-700">Supabase, CRM, WhatsApp...</Badge>
            </div>
            <p className="text-xs text-muted-foreground">Design system + hooks core reutilizados</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-1 space-y-4">
          <Card className="border-border/60">
            <CardHeader className="pb-3 flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg">Biblioteca</CardTitle>
                <p className="text-sm text-muted-foreground">Modelos rápidos para começar</p>
              </div>
              <Badge variant="outline" className="bg-white text-xs">Core</Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-3">
                {automations.map((automation) => (
                  <AutomationCard key={automation.title} {...automation} />
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="xl:col-span-2 space-y-4">
          <Tabs defaultValue="builder" className="w-full">
            <div className="flex items-center justify-between">
              <TabsList>
                <TabsTrigger value="builder">Fluxo em construção</TabsTrigger>
                <TabsTrigger value="runs">Execuções</TabsTrigger>
              </TabsList>
              <div className="flex items-center gap-2">
                <Input placeholder="Buscar eventos, ações ou tags" className="w-[260px]" />
                <Button variant="outline" size="sm" className="gap-2">
                  <Sparkles className="h-4 w-4" />
                  Sugerir otimizações
                </Button>
              </div>
            </div>

            <TabsContent value="builder" className="space-y-4 mt-4">
              <AutomationFlowPreview steps={steps} />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="border-border/60">
                  <CardHeader className="pb-2 flex-row items-center justify-between">
                    <CardTitle className="text-base flex items-center gap-2">
                      <BellRing className="h-4 w-4 text-blue-600" />
                      Disparos disponíveis
                    </CardTitle>
                    <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">Eventos</Badge>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {availableTriggers.map((trigger) => (
                      <div key={trigger.label} className="p-3 rounded-lg border border-border/60 bg-muted/50 flex items-start gap-3">
                        <div className="p-2 rounded-md bg-white shadow-sm border">
                          <trigger.icon className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">{trigger.label}</p>
                          <p className="text-xs text-muted-foreground">{trigger.description}</p>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                <Card className="border-border/60">
                  <CardHeader className="pb-2 flex-row items-center justify-between">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Bot className="h-4 w-4 text-emerald-600" />
                      Ações rápidas
                    </CardTitle>
                    <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">Execuções</Badge>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {availableActions.map((action) => (
                      <div key={action.label} className="p-3 rounded-lg border border-border/60 bg-muted/50 flex items-start gap-3">
                        <div className="p-2 rounded-md bg-white shadow-sm border">
                          <action.icon className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">{action.label}</p>
                          <p className="text-xs text-muted-foreground">{action.description}</p>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="runs" className="mt-4">
              <Card className="border-border/60">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Clock3 className="h-4 w-4 text-muted-foreground" />
                    Histórico recente
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-[320px] pr-4">
                    <div className="space-y-3">
                      {runHistory.map((run) => (
                        <AutomationRunItem key={run.title} {...run} />
                      ))}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          <Card className="border-dashed border-border/60">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-foreground">Precisa de um bloco específico?</p>
                <p className="text-xs text-muted-foreground">Use o design system do core para extender o construtor.</p>
              </div>
              <Button variant="outline" size="sm" className="gap-2">
                <GitBranch className="h-4 w-4" />
                Criar componente
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      <Separator />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="border-border/60">
          <CardHeader className="pb-2 flex-row items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-purple-600" />
              Sugestões inteligentes
            </CardTitle>
            <Badge variant="secondary" className="bg-purple-50 text-purple-700 border border-purple-200">Beta</Badge>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>Identificamos 3 automações com baixa conversão.</p>
            <p className="text-foreground">Ative métricas e logs detalhados para otimizar.</p>
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardHeader className="pb-2 flex-row items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Zap className="h-4 w-4 text-amber-500" />
              Pontos de integração
            </CardTitle>
            <Badge variant="outline" className="bg-white text-xs">Design System</Badge>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2">
            <p>Use hooks e componentes do core para manter consistência.</p>
            <p className="text-foreground">Todos os blocos estão alinhados com '@/core'.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
