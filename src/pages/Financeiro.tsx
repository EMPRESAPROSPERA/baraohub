import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, DollarSign, TrendingUp, TrendingDown, AlertCircle } from "lucide-react";

const Financeiro = () => {
  const [cashEntries] = useState([
    {
      id: 1,
      date: "2024-01-15",
      type: "in",
      account: "Vendas",
      amount: 12500,
      description: "Venda pedido #123"
    },
    {
      id: 2,
      date: "2024-01-14",
      type: "out",
      account: "Fornecedores",
      amount: -5200,
      description: "Compra matéria-prima"
    },
    {
      id: 3,
      date: "2024-01-14",
      type: "out",
      account: "Despesas",
      amount: -1800,
      description: "Aluguel loja"
    }
  ]);

  const [targets] = useState([
    {
      id: 1,
      type: "Financeira",
      description: "Faturamento Mensal",
      target: 180000,
      current: 145200,
      period: "Janeiro 2024"
    },
    {
      id: 2,
      type: "Comercial",
      description: "Novos Clientes",
      target: 25,
      current: 18,
      period: "Janeiro 2024"
    }
  ]);

  const calculateProgress = (current: number, target: number) => {
    return Math.min((current / target) * 100, 100);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Financeiro</h1>
          <p className="text-muted-foreground">Controle financeiro e fluxo de caixa</p>
        </div>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Novo Lançamento
        </Button>
      </div>

      {/* KPIs Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Saldo Atual</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">R$ 45.8k</div>
            <p className="text-xs text-muted-foreground">
              +12% em relação ao mês anterior
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Receitas</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">R$ 145.2k</div>
            <p className="text-xs text-muted-foreground">
              +8% em relação ao mês anterior
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Despesas</CardTitle>
            <TrendingDown className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">R$ 99.4k</div>
            <p className="text-xs text-muted-foreground">
              +3% em relação ao mês anterior
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Contas Vencidas</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">R$ 12.3k</div>
            <p className="text-xs text-muted-foreground">
              7 contas em atraso
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="fluxo-caixa" className="space-y-4">
        <TabsList>
          <TabsTrigger value="fluxo-caixa">Fluxo de Caixa</TabsTrigger>
          <TabsTrigger value="contas">Contas a Pagar/Receber</TabsTrigger>
          <TabsTrigger value="dre">DRE</TabsTrigger>
          <TabsTrigger value="metas">Metas</TabsTrigger>
          <TabsTrigger value="comissoes">Comissões</TabsTrigger>
        </TabsList>

        <TabsContent value="fluxo-caixa" className="space-y-4">
          <div className="grid gap-4">
            {cashEntries.map((entry) => (
              <Card key={entry.id}>
                <CardContent className="pt-6">
                  <div className="flex justify-between items-center">
                    <div className="flex-1">
                      <p className="font-semibold">{entry.description}</p>
                      <p className="text-sm text-muted-foreground">{entry.account}</p>
                    </div>
                    <div className="text-right">
                      <p className={`text-lg font-bold ${entry.type === 'in' ? 'text-green-600' : 'text-red-600'}`}>
                        {formatCurrency(Math.abs(entry.amount))}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(entry.date).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="contas" className="space-y-4">
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Contas a Receber</CardTitle>
                <CardDescription>Valores pendentes de clientes</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-center text-muted-foreground py-8">
                  Lista de contas a receber será implementada aqui
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Contas a Pagar</CardTitle>
                <CardDescription>Valores pendentes para fornecedores</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-center text-muted-foreground py-8">
                  Lista de contas a pagar será implementada aqui
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="dre" className="space-y-4">
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>DRE Gerencial</CardTitle>
                <CardDescription>Resultado do mês atual</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-center text-muted-foreground py-8">
                  DRE Gerencial será implementada aqui
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>DRE Projetada</CardTitle>
                <CardDescription>Projeção para próximos 90 dias</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-center text-muted-foreground py-8">
                  DRE Projetada será implementada aqui
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="metas" className="space-y-4">
          <div className="grid gap-4">
            {targets.map((target) => (
              <Card key={target.id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg">{target.description}</CardTitle>
                      <CardDescription>{target.period}</CardDescription>
                    </div>
                    <Badge variant="outline">{target.type}</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Progresso</span>
                      <span>{calculateProgress(target.current, target.target).toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-secondary rounded-full h-2">
                      <div 
                        className="bg-primary h-2 rounded-full transition-all"
                        style={{ width: `${calculateProgress(target.current, target.target)}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-sm text-muted-foreground">
                      <span>Atual: {target.type === 'Financeira' ? formatCurrency(target.current) : target.current}</span>
                      <span>Meta: {target.type === 'Financeira' ? formatCurrency(target.target) : target.target}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="comissoes" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Comissões</CardTitle>
              <CardDescription>
                Controle de comissões de vendedores
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-center text-muted-foreground py-8">
                Sistema de comissões será implementado aqui
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Financeiro;