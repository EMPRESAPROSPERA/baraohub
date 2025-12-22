import { Badge } from '@/core/ui/library/badge';
import { Card, CardContent } from '@/core/ui/library/card';
import { Progress } from '@/core/ui/library/progress';
import { cn } from '@/core/ui/utils';
import { AlertTriangle, CheckCircle, Clock3, Loader2 } from 'lucide-react';

export type RunStatus = 'success' | 'processing' | 'warning';

export interface AutomationRunItemProps {
  title: string;
  description: string;
  status: RunStatus;
  timestamp: string;
  duration: string;
  completion?: number;
}

const statusConfig: Record<RunStatus, { label: string; icon: JSX.Element; badge: string }> = {
  success: {
    label: 'Concluída',
    icon: <CheckCircle className="h-4 w-4" />,
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200'
  },
  processing: {
    label: 'Processando',
    icon: <Loader2 className="h-4 w-4 animate-spin" />,
    badge: 'bg-blue-100 text-blue-800 border-blue-200'
  },
  warning: {
    label: 'Atenção',
    icon: <AlertTriangle className="h-4 w-4" />,
    badge: 'bg-amber-100 text-amber-800 border-amber-200'
  }
};

export function AutomationRunItem({
  title,
  description,
  status,
  timestamp,
  duration,
  completion = 100
}: AutomationRunItemProps) {
  const config = statusConfig[status];

  return (
    <Card className="border-border/60">
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-foreground">{title}</p>
            <p className="text-xs text-muted-foreground">{description}</p>
          </div>
          <Badge className={cn('border px-2 py-1 text-xs font-medium flex items-center gap-1', config.badge)}>
            {config.icon}
            {config.label}
          </Badge>
        </div>
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Clock3 className="h-3 w-3" />
            {timestamp}
          </span>
          <span>Duração: {duration}</span>
        </div>
        <Progress value={completion} className="h-2" />
      </CardContent>
    </Card>
  );
}

export default AutomationRunItem;
