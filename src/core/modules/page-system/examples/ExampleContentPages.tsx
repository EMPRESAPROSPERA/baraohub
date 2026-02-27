import React from 'react';
import { Content } from '../components/ContentPage';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { 
  Activity, 
  BarChart3, 
  Bell, 
  Calendar, 
  DollarSign,
  FileText,
  Heart,
  MessageSquare,
  Settings,
  Star,
  Target,
  TrendingUp,
  Users,
  Zap
} from 'lucide-react';

// Exemplo 1: Dashboard com m�tricas (4 colunas)
export const DashboardMetricsPage: React.FC = () => {
  const metrics = [
    { title: 'Total de Vendas', value: 'R$ 125.430', icon: DollarSign, change: '+12%', color: 'text-green-600' },
    { title: 'Novos Clientes', value: '1.254', icon: Users, change: '+5%', color: 'text-blue-600' },
    { title: 'Taxa de Convers�o', value: '24.5%', icon: TrendingUp, change: '+2%', color: 'text-purple-600' },
    { title: 'Tickets Ativos', value: '89', icon: Activity, change: '-8%', color: 'text-orange-600' }
  ];

  const metricCards = metrics.map((metric, index) => (
    <Content.Card key={index} className="p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">
            {metric.title}
          </p>
          <p className="text-2xl font-bold text-foreground dark:text-foreground dark:text-white">
            {metric.value}
          </p>
          <p className={`text-sm ${metric.color}`}>
            {metric.change} vs �ltimo m�s
          </p>
        </div>
        <div className={`p-3 rounded-full bg-muted/50 dark:bg-muted/30 dark:bg-gray-700 ${metric.color}`}>
          <metric.icon className="h-6 w-6" />
        </div>
      </div>
    </Content.Card>
  ));

  return (
    <Content.FourColumns
      columns={metricCards}
      className="space-y-6"
    />
  );
};

// Exemplo 2: Relat�rio com sidebar (2 colunas)
export const ReportWithSidebarPage: React.FC = () => {
  const sidebar = (
    <Content.Section title="Filtros" className="space-y-4">
      <Card>
        <CardContent className="p-4 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Per�odo</label>
            <select className="w-full p-2 border rounded-lg">
              <option>�ltimos 30 dias</option>
              <option>�ltimos 90 dias</option>
              <option>Este ano</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Status</label>
            <select className="w-full p-2 border rounded-lg">
              <option>Todos</option>
              <option>Ativos</option>
              <option>Conclu�dos</option>
            </select>
          </div>
          <Button className="w-full">Aplicar Filtros</Button>
        </CardContent>
      </Card>
    </Content.Section>
  );

  const main = (
    <Content.Section title="Relat�rio de Vendas" description="An�lise detalhada das vendas do per�odo">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Gr�fico de Vendas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 bg-muted/50 dark:bg-muted/30 dark:bg-gray-700 rounded-lg flex items-center justify-center">
              <p className="text-muted-foreground dark:text-muted-foreground/70">Gr�fico aqui</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Detalhes das Vendas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-2">Data</th>
                    <th className="text-left p-2">Cliente</th>
                    <th className="text-left p-2">Valor</th>
                    <th className="text-left p-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b">
                    <td className="p-2">01/12/2024</td>
                    <td className="p-2">Jo�o Silva</td>
                    <td className="p-2">R$ 1.250,00</td>
                    <td className="p-2">
                      <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs">
                        Pago
                      </span>
                    </td>
                  </tr>
                  <tr className="border-b">
                    <td className="p-2">30/11/2024</td>
                    <td className="p-2">Maria Santos</td>
                    <td className="p-2">R$ 890,00</td>
                    <td className="p-2">
                      <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs">
                        Pendente
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </Content.Section>
  );

  return (
    <Content.TwoColumns
      left={sidebar}
      right={main}
      leftSpan={4}
    />
  );
};

// Exemplo 3: Configura��es em 3 colunas
export const SettingsThreeColumnPage: React.FC = () => {
  const leftColumn = (
    <Content.Section title="Perfil" className="space-y-4">
      <Card>
        <CardContent className="p-4 text-center">
          <div className="w-20 h-20 bg-gray-300 rounded-full mx-auto mb-4"></div>
          <h3 className="font-semibold">Jo�o Silva</h3>
          <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">Administrador</p>
          <Button variant="outline" className="mt-4 w-full">
            Editar Perfil
          </Button>
        </CardContent>
      </Card>
    </Content.Section>
  );

  const centerColumn = (
    <Content.Section title="Configura��es Gerais" className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Sistema
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <span>Notifica��es</span>
            <input type="checkbox" className="toggle" defaultChecked />
          </div>
          <div className="flex items-center justify-between">
            <span>Modo Escuro</span>
            <input type="checkbox" className="toggle" />
          </div>
          <div className="flex items-center justify-between">
            <span>Auto-save</span>
            <input type="checkbox" className="toggle" defaultChecked />
          </div>
        </CardContent>
      </Card>
    </Content.Section>
  );

  const rightColumn = (
    <Content.Section title="Atividade Recente" className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            �ltimas A��es
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[
              { action: 'Login realizado', time: '2 min atr�s', icon: Bell },
              { action: 'Relat�rio gerado', time: '1 hora atr�s', icon: FileText },
              { action: 'Configura��o alterada', time: '3 horas atr�s', icon: Settings }
            ].map((item, index) => (
              <div key={index} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/30 dark:bg-muted/20 dark:hover:bg-gray-700">
                <item.icon className="h-4 w-4 text-muted-foreground dark:text-muted-foreground/70" />
                <div>
                  <p className="text-sm font-medium">{item.action}</p>
                  <p className="text-xs text-muted-foreground dark:text-muted-foreground/70">{item.time}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </Content.Section>
  );

  return (
    <Content.ThreeColumns
      left={leftColumn}
      center={centerColumn}
      right={rightColumn}
    />
  );
};

// Exemplo 4: P�gina simples (1 coluna)
export const SimpleFormPage: React.FC = () => {
  return (
    <Content.SingleColumn className="max-w-2xl mx-auto">
      <Content.Section 
        title="Criar Nova Campanha" 
        description="Preencha os dados para criar uma nova campanha de marketing"
      >
        <Card>
          <CardContent className="p-6 space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="block text-sm font-medium mb-2">Nome da Campanha</label>
                <input 
                  type="text" 
                  className="w-full p-3 border rounded-lg"
                  placeholder="Ex: Black Friday 2024"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Or�amento</label>
                <input 
                  type="number" 
                  className="w-full p-3 border rounded-lg"
                  placeholder="R$ 0,00"
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-2">Descri��o</label>
              <textarea 
                className="w-full p-3 border rounded-lg h-32"
                placeholder="Descreva os objetivos da campanha..."
              />
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <label className="block text-sm font-medium mb-2">Data de In�cio</label>
                <input type="date" className="w-full p-3 border rounded-lg" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Data de Fim</label>
                <input type="date" className="w-full p-3 border rounded-lg" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Prioridade</label>
                <select className="w-full p-3 border rounded-lg">
                  <option>Alta</option>
                  <option>M�dia</option>
                  <option>Baixa</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <Button variant="outline">Cancelar</Button>
              <Button>Criar Campanha</Button>
            </div>
          </CardContent>
        </Card>
      </Content.Section>
    </Content.SingleColumn>
  );
};

// Exemplo 5: Dashboard completo com sidebar
export const FullDashboardPage: React.FC = () => {
  const sidebar = (
    <Content.Section title="Menu">
      <div className="space-y-2">
        {[
          { label: 'Vis�o Geral', icon: BarChart3, active: true },
          { label: 'Vendas', icon: DollarSign },
          { label: 'Clientes', icon: Users },
          { label: 'Campanhas', icon: Target },
          { label: 'Relat�rios', icon: FileText },
          { label: 'Configura��es', icon: Settings }
        ].map((item, index) => (
          <button
            key={index}
            className={`w-full flex items-center gap-3 p-3 rounded-lg text-left transition-colors ${
              item.active 
                ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
                : 'hover:bg-muted/50 dark:bg-muted/30 dark:hover:bg-gray-700'
            }`}
          >
            <item.icon className="h-5 w-5" />
            {item.label}
          </button>
        ))}
      </div>
    </Content.Section>
  );

  const main = (
    <div className="space-y-6">
      <Content.Section 
        title="Dashboard de Vendas" 
        description="Vis�o geral do desempenho das vendas"
        headerActions={
          <div className="flex gap-2">
            <Button variant="outline" size="sm">Exportar</Button>
            <Button size="sm">Novo Relat�rio</Button>
          </div>
        }
      >
        {/* M�tricas principais */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            { title: 'Receita Total', value: 'R$ 45.231,89', change: '+12%', color: 'text-green-600' },
            { title: 'Vendas Hoje', value: '23', change: '+5%', color: 'text-blue-600' },
            { title: 'Convers�o', value: '3.24%', change: '+0.5%', color: 'text-purple-600' },
            { title: 'Ticket M�dio', value: 'R$ 1.967', change: '+8%', color: 'text-orange-600' }
          ].map((metric, index) => (
            <Card key={index}>
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">{metric.title}</p>
                <p className="text-xl font-bold">{metric.value}</p>
                <p className={`text-sm ${metric.color}`}>{metric.change}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Gr�ficos */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Vendas por M�s</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64 bg-muted/50 dark:bg-muted/30 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                <p className="text-muted-foreground dark:text-muted-foreground/70">Gr�fico de barras aqui</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Top Produtos</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[
                  { name: 'Produto A', sales: 45, value: 'R$ 12.500' },
                  { name: 'Produto B', sales: 32, value: 'R$ 8.900' },
                  { name: 'Produto C', sales: 28, value: 'R$ 7.200' }
                ].map((product, index) => (
                  <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-muted/30 dark:bg-muted/20 dark:bg-gray-700">
                    <div>
                      <p className="font-medium">{product.name}</p>
                      <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">{product.sales} vendas</p>
                    </div>
                    <p className="font-semibold">{product.value}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </Content.Section>
    </div>
  );

  return (
    <Content.Dashboard
      sidebar={sidebar}
      main={main}
      sidebarWidth={3}
    />
  );
};
