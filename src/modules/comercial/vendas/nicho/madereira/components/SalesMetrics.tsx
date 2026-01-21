import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { DollarSign, FileText, ShoppingCart, TrendingUp } from "lucide-react";

interface SalesMetricProps {
    totalQuotes: number; // e.g. 150
    activeQuotes: number; // e.g. 45
    conversionRate: number; // e.g. 32 (percent)
    monthlyVolume: number; // e.g. 450 (m3 or currency)
}

export function SalesMetrics({ totalQuotes = 0, activeQuotes = 0, conversionRate = 0, monthlyVolume = 0 }: Partial<SalesMetricProps>) {
  return (
    <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
      <Card className="shadow-sm">
        <CardContent className="p-4 flex items-center justify-between">
          <div className="space-y-1">
             <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Total de Orçamentos</p>
             <div className="text-2xl font-bold text-foreground">{totalQuotes}</div>
          </div>
          <div className="h-10 w-10 bg-primary/10 rounded-full flex items-center justify-center">
             <FileText className="h-5 w-5 text-primary" />
          </div>
        </CardContent>
      </Card>
      
      <Card className="shadow-sm">
        <CardContent className="p-4 flex items-center justify-between">
          <div className="space-y-1">
             <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Em Aberto</p>
             <div className="text-2xl font-bold text-foreground">{activeQuotes}</div>
          </div>
           <div className="h-10 w-10 bg-blue-500/10 rounded-full flex items-center justify-center">
            <ShoppingCart className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          </div>
        </CardContent>
      </Card>
      
      <Card className="shadow-sm">
        <CardContent className="p-4 flex items-center justify-between">
          <div className="space-y-1">
             <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Taxa de Conversão</p>
             <div className="text-2xl font-bold text-foreground">{conversionRate}%</div>
          </div>
           <div className="h-10 w-10 bg-green-500/10 rounded-full flex items-center justify-center">
            <TrendingUp className="h-5 w-5 text-green-600 dark:text-green-400" />
          </div>
        </CardContent>
      </Card>
      
      <Card className="shadow-sm">
        <CardContent className="p-4 flex items-center justify-between">
           <div className="space-y-1">
             <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Faturamento (Mês)</p>
             <div className="text-2xl font-bold text-foreground">
               {monthlyVolume.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
             </div>
          </div>
          <div className="h-10 w-10 bg-amber-500/10 rounded-full flex items-center justify-center">
            <DollarSign className="h-5 w-5 text-amber-600 dark:text-amber-400" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
