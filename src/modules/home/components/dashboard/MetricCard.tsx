
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Skeleton } from "@/core/ui/library/skeleton";

interface MetricCardProps {
  title: string;
  value: string | number;
  change?: string;
  icon: React.ReactNode; // Changed from string to React.ReactNode
  description?: string;
  loading?: boolean;
  error?: boolean;
}

export const MetricCard = ({ title, value, change, icon, description, loading, error }: MetricCardProps) => {
  if (loading) {
    return (
      <Card className="hover-lift animate-fade-in-up-stagger">
        <CardHeader className="pb-3">
          <Skeleton className="h-4 w-24" />
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <Skeleton className="h-8 w-32" />
              <Skeleton className="h-4 w-20" />
            </div>
            <Skeleton className="h-16 w-16 rounded-2xl" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="hover-lift animate-fade-in-up-stagger border-red-200 dark:border-red-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-red-600 dark:text-red-400">
            {title}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-red-500">
            Erro ao carregar dados
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="hover-lift animate-fade-in-up-stagger">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium mp-text-soft">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-3xl font-bold mp-text-gradient mb-2">
              {typeof value === 'number' && value > 999 
                ? `${(value / 1000).toFixed(1)}k` 
                : value
              }
            </div>
            {change && (
              <div className="text-sm font-semibold status-success rounded-full px-3 py-1">
                {change}
              </div>
            )}
            {description && (
              <div className="text-sm text-muted-foreground dark:text-muted-foreground/70 mt-1">
                {description}
              </div>
            )}
          </div>
          <div className="w-16 h-16 bg-gradient-to-r from-mp-lavender to-mp-pastel-blue rounded-2xl flex items-center justify-center text-white text-2xl shadow-lg mp-gentle-glow">
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
