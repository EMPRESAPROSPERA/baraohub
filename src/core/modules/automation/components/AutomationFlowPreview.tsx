import { Badge } from '@/core/ui/library/badge';
import { Card, CardContent } from '@/core/ui/library/card';
import { Separator } from '@/core/ui/library/separator';
import { cn } from '@/core/ui/utils';
import { LucideIcon } from 'lucide-react';

export type AutomationStepType = 'trigger' | 'condition' | 'action';

export interface AutomationStep {
  id: string;
  label: string;
  description?: string;
  type: AutomationStepType;
  icon: LucideIcon;
  status?: 'ready' | 'pending' | 'error';
}

interface AutomationFlowPreviewProps {
  steps: AutomationStep[];
}

const typeStyles: Record<AutomationStepType, string> = {
  trigger: 'bg-blue-50 text-blue-800 border-blue-200',
  condition: 'bg-amber-50 text-amber-800 border-amber-200',
  action: 'bg-emerald-50 text-emerald-800 border-emerald-200'
};

export function AutomationFlowPreview({ steps }: AutomationFlowPreviewProps) {
  return (
    <Card className="border-border/60 shadow-sm">
      <CardContent className="p-4">
        <div className="flex items-center gap-2 mb-3 text-sm text-muted-foreground">
          <span className="px-2 py-1 rounded-full bg-muted/60 border text-xs">Fluxo atual</span>
          <Separator orientation="vertical" className="h-5" />
          <span>{steps.length} etapas configuradas</span>
        </div>
        <div className="flex flex-col gap-4">
          {steps.map((step, index) => (
            <div key={step.id} className="flex items-start gap-4">
              <div className="flex items-center gap-3 min-w-[220px]">
                <div className={cn('p-2 rounded-lg border bg-white shadow-sm', typeStyles[step.type])}>
                  <step.icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">{step.label}</p>
                  {step.description && <p className="text-xs text-muted-foreground">{step.description}</p>}
                </div>
              </div>
              {index < steps.length - 1 && (
                <div className="flex-1 h-10 border-b border-dashed border-border/60" />
              )}
              <Badge variant="outline" className="bg-white text-xs capitalize">
                {step.type}
              </Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export default AutomationFlowPreview;
