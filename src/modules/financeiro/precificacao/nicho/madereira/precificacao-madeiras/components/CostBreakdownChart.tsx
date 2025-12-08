import { Card } from "@/core/ui/library/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';

interface CostBreakdownChartProps {
  percentages: {
    directCostPercent: number;
    taxesPercent: number;
    feesPercent: number;
    commissionPercent: number;
    logisticsPercent: number;
    fixedCostPercent: number;
    netProfitPercent: number;
  };
}

export const CostBreakdownChart = ({ percentages }: CostBreakdownChartProps) => {
  const data = [
    { 
      name: 'Custo Direto', 
      value: percentages.directCostPercent,
      color: '#ef4444' // red
    },
    { 
      name: 'Impostos', 
      value: percentages.taxesPercent,
      color: '#f97316' // orange
    },
    { 
      name: 'Taxas/Marketplace', 
      value: percentages.feesPercent,
      color: '#f59e0b' // amber
    },
    { 
      name: 'Comissão', 
      value: percentages.commissionPercent,
      color: '#eab308' // yellow
    },
    { 
      name: 'Logística', 
      value: percentages.logisticsPercent,
      color: '#84cc16' // lime
    },
    { 
      name: 'Custos Fixos', 
      value: percentages.fixedCostPercent,
      color: '#06b6d4' // cyan
    },
    { 
      name: 'Lucro Líquido', 
      value: percentages.netProfitPercent,
      color: '#10b981' // green
    }
  ].filter(item => item.value > 0);

  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-4">Composição do Preço</h3>
      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={({ name, value }) => `${name}: ${value.toFixed(1)}%`}
            outerRadius={80}
            fill="#8884d8"
            dataKey="value"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip formatter={(value: number) => `${value.toFixed(2)}%`} />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </Card>
  );
};
