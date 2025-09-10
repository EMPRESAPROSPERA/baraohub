import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNavigate } from "react-router-dom";
import { Plus, Package, AlertTriangle, TrendingDown, BarChart3, ArrowLeft } from "lucide-react";

const Estoque = () => {
  const navigate = useNavigate();
  const [products] = useState([
    {
      id: 1,
      name: "Mesa de Escritório MDF",
      sku: "ME001",
      category: "Móveis de Escritório",
      stockQuantity: 15,
      minStockQuantity: 10,
      maxStockQuantity: 50,
      cost: 180,
      price: 320,
      isActive: true
    },
    {
      id: 2,
      name: "Cadeira Ergonômica",
      sku: "CE002",
      category: "Móveis de Escritório",
      stockQuantity: 5,
      minStockQuantity: 8,
      maxStockQuantity: 30,
      cost: 250,
      price: 450,
      isActive: true
    },
    {
      id: 3,
      name: "Estante Modulada",
      sku: "EM003",
      category: "Móveis Planejados",
      stockQuantity: 0,
      minStockQuantity: 5,
      maxStockQuantity: 20,
      cost: 420,
      price: 750,
      isActive: true
    }
  ]);

  const [movements] = useState([
    {
      id: 1,
      productName: "Mesa de Escritório MDF",
      type: "out",
      quantity: 3,
      reason: "Venda",
      date: "2024-01-15"
    },
    {
      id: 2,
      productName: "Cadeira Ergonômica",
      type: "in",
      quantity: 10,
      reason: "Compra",
      date: "2024-01-14"
    },
    {
      id: 3,
      productName: "Estante Modulada",
      type: "out",
      quantity: 2,
      reason: "Venda",
      date: "2024-01-13"
    }
  ]);

  const getStockStatus = (current: number, min: number) => {
    if (current === 0) return { status: "Sem Estoque", color: "destructive" };
    if (current <= min) return { status: "Estoque Baixo", color: "secondary" };
    return { status: "Normal", color: "default" };
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const criticalProducts = products.filter(p => p.stockQuantity <= p.minStockQuantity);
  const totalValue = products.reduce((sum, p) => sum + (p.stockQuantity * p.cost), 0);

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Estoque & Produtos</h1>
            <p className="text-muted-foreground">Gerencie produtos e movimentações de estoque</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <BarChart3 className="h-4 w-4 mr-2" />
            Inventário
          </Button>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Novo Produto
          </Button>
        </div>
      </div>

      {/* KPIs Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Produtos</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{products.length}</div>
            <p className="text-xs text-muted-foreground">
              {products.filter(p => p.isActive).length} ativos
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Valor Estoque</CardTitle>
            <TrendingDown className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalValue)}</div>
            <p className="text-xs text-muted-foreground">
              Custo total do estoque
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Estoque Crítico</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{criticalProducts.length}</div>
            <p className="text-xs text-muted-foreground">
              Produtos abaixo do mínimo
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Movimentações</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{movements.length}</div>
            <p className="text-xs text-muted-foreground">
              Esta semana
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="produtos" className="space-y-4">
        <TabsList>
          <TabsTrigger value="produtos">Produtos</TabsTrigger>
          <TabsTrigger value="movimentacoes">Movimentações</TabsTrigger>
          <TabsTrigger value="inventario">Inventário</TabsTrigger>
        </TabsList>

        <TabsContent value="produtos" className="space-y-4">
          <div className="grid gap-4">
            {products.map((product) => {
              const stockStatus = getStockStatus(product.stockQuantity, product.minStockQuantity);
              return (
                <Card key={product.id}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-lg">{product.name}</CardTitle>
                        <CardDescription>SKU: {product.sku} • {product.category}</CardDescription>
                      </div>
                      <Badge variant={stockStatus.color as any}>
                        {stockStatus.status}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Estoque Atual</p>
                        <p className="text-lg font-semibold">{product.stockQuantity}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Mín / Máx</p>
                        <p className="text-lg font-semibold">{product.minStockQuantity} / {product.maxStockQuantity}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Custo</p>
                        <p className="text-lg font-semibold">{formatCurrency(product.cost)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Preço</p>
                        <p className="text-lg font-semibold">{formatCurrency(product.price)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Margem</p>
                        <p className="text-lg font-semibold">
                          {(((product.price - product.cost) / product.price) * 100).toFixed(1)}%
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="movimentacoes" className="space-y-4">
          <div className="grid gap-4">
            {movements.map((movement) => (
              <Card key={movement.id}>
                <CardContent className="pt-6">
                  <div className="flex justify-between items-center">
                    <div className="flex-1">
                      <p className="font-semibold">{movement.productName}</p>
                      <p className="text-sm text-muted-foreground">{movement.reason}</p>
                    </div>
                    <div className="text-right">
                      <p className={`text-lg font-bold ${movement.type === 'in' ? 'text-green-600' : 'text-red-600'}`}>
                        {movement.type === 'in' ? '+' : '-'}{movement.quantity}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(movement.date).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="inventario" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Inventário</CardTitle>
              <CardDescription>
                Realize contagens e ajustes de estoque
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-center text-muted-foreground py-8">
                Sistema de inventário será implementado aqui
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Estoque;