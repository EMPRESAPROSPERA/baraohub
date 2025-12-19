import { Badge } from '@/core/ui/library/badge';
import { Button } from '@/core/ui/library/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/core/ui/library/tooltip';
import { cn } from '@/core/utils/cn';
import { ArrowRight, Clock3, PauseCircle, PlayCircle, Zap } from 'lucide-react';

export type AutomationStatus = 'active' | 'paused' | 'draft';

export interface AutomationCardProps {
  title: string;
  description: string;
  status: AutomationStatus;
  runs: number;
  triggers: string[];
  actions: string[];
  updatedAt: string;
}

const statusStyles: Record<AutomationStatus, string> = {
  active: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  paused: 'bg-amber-100 text-amber-800 border-amber-200',
  draft: 'bg-slate-100 text-slate-800 border-slate-200'
};

const statusIcons: Record<AutomationStatus, JSX.Element> = {
  active: <PlayCircle className="h-4 w-4" />, 
  paused: <PauseCircle className="h-4 w-4" />, 
  draft: <Clock3 className="h-4 w-4" />
};

export function AutomationCard({
  title,
  description,
  status,
  runs,
  triggers,
  actions,
  updatedAt
}: AutomationCardProps) {
  return (
    <Card className="h-full shadow-sm border-border/60">
      <CardHeader className="flex flex-row items-start justify-between pb-3">
        <div className="space-y-1">
          <CardTitle className="text-lg text-foreground flex items-center gap-2">
            <Zap className="h-5 w-5 text-amber-500" />
            {title}
          </CardTitle>
          <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
        </div>
        <Badge className={cn('border px-2 py-1 text-xs font-medium flex items-center gap-1', statusStyles[status])}>
          {statusIcons[status]}
          {status === 'active' && 'Ativa'}
          {status === 'paused' && 'Pausada'}
          {status === 'draft' && 'Rascunho'}
        </Badge>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Disparos</p>
            <div className="flex flex-wrap gap-1.5">
              {triggers.map((trigger) => (
                <Badge key={trigger} variant="secondary" className="bg-slate-100 text-slate-800 border border-border/50">
                  {trigger}
                </Badge>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Ações</p>
            <div className="flex flex-wrap gap-1.5">
              {actions.map((action) => (
                <Badge key={action} variant="outline" className="border-dashed text-foreground">
                  {action}
                </Badge>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>Execuções: <strong className="text-foreground">{runs.toLocaleString()}</strong></span>
          <span>Atualizado: {updatedAt}</span>
        </div>
      </CardContent>

      <CardFooter className="flex items-center justify-between pt-2">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="sm" className="text-sm">
                Ver histórico
              </Button>
            </TooltipTrigger>
            <TooltipContent>Logs de execução e auditoria</TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <Button size="sm" variant="secondary" className="gap-2">
          Abrir construtor
          <ArrowRight className="h-4 w-4" />
        </Button>
      </CardFooter>
    </Card>
  );
}

export default AutomationCard;
