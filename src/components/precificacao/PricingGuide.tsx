import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Info, Lightbulb, TrendingUp, Shield, Calculator } from "lucide-react";

export const PricingGuide = () => {
  return (
    <Card className="border-green-200 dark:border-green-900">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Lightbulb className="h-5 w-5 text-green-600" />
          Como Usar a Precificação Inteligente
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>
            O sistema de precificação inteligente calcula automaticamente o preço ideal baseado em seus custos, 
            canal de venda e margem desejada, garantindo lucratividade.
          </AlertDescription>
        </Alert>

        <div className="space-y-4">
          <div className="space-y-2">
            <h4 className="font-semibold flex items-center gap-2 text-green-600">
              <TrendingUp className="h-4 w-4" />
              Passo 1: Configure os Perfis de Custo
            </h4>
            <p className="text-sm text-muted-foreground">
              Antes de calcular preços, cadastre os <strong>Perfis de Custo</strong> de cada produto por canal. 
              Vá na aba "Perfis de Custo" e inclua:
            </p>
            <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1 ml-4">
              <li><strong>Custo de Compra:</strong> Quanto você paga pelo produto ao fornecedor</li>
              <li><strong>Frete:</strong> Custo de transporte na entrada</li>
              <li><strong>Perda (%):</strong> Percentual de desperdício, quebra ou avarias</li>
              <li><strong>Impostos de Saída (%):</strong> ICMS, PIS, COFINS na venda</li>
              <li><strong>Taxas:</strong> Cartão de crédito e/ou marketplace</li>
              <li><strong>Comissão (%):</strong> Para vendedores ou representantes</li>
              <li><strong>Logística de Saída:</strong> Custo de entrega ao cliente</li>
            </ul>
          </div>

          <div className="space-y-2">
            <h4 className="font-semibold flex items-center gap-2 text-green-600">
              <Calculator className="h-4 w-4" />
              Passo 2: Use o Simulador
            </h4>
            <p className="text-sm text-muted-foreground">
              No <strong>Simulador de Preço</strong>, selecione:
            </p>
            <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1 ml-4">
              <li><strong>Produto:</strong> Escolha o item a ser precificado</li>
              <li><strong>Canal:</strong> Balcão, Marketplace ou Delivery (cada um tem custos diferentes)</li>
              <li><strong>Margem Alvo:</strong> Quanto você quer de margem de contribuição (recomendado: 25-35%)</li>
              <li><strong>Desconto (opcional):</strong> Se aplicar promoção</li>
            </ul>
            <p className="text-sm text-muted-foreground mt-2">
              O sistema calcula automaticamente o <strong>Preço Sugerido</strong> e mostra se a margem é saudável.
            </p>
          </div>

          <div className="space-y-2">
            <h4 className="font-semibold flex items-center gap-2 text-green-600">
              <Shield className="h-4 w-4" />
              Passo 3: Crie Listas de Preços
            </h4>
            <p className="text-sm text-muted-foreground">
              Na aba <strong>Listas de Preços</strong>, você pode:
            </p>
            <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1 ml-4">
              <li>Criar tabelas de preço por canal (ex: "Tabela Balcão 2025")</li>
              <li>Adicionar múltiplos produtos de uma vez</li>
              <li>Calcular preços com um clique</li>
              <li>Visualizar e exportar tabelas completas</li>
              <li>Revisar preços periodicamente</li>
            </ul>
          </div>

          <Alert className="border-green-200 bg-green-50 dark:bg-green-950">
            <Lightbulb className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-900 dark:text-green-100">
              <strong>Dica:</strong> O sistema avisa se a margem está abaixo de 18% (mínimo recomendado). 
              Sempre revise custos e ajuste preços para garantir lucratividade!
            </AlertDescription>
          </Alert>
        </div>
      </CardContent>
    </Card>
  );
};