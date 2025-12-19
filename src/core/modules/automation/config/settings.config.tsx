import { Card, CardContent, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Switch } from '@/core/ui/library/switch';
import { Badge } from '@/core/ui/library/badge';
import { SettingsPageConfig } from '@/core/systems/module-loader';
import { Bot, Shield, Workflow } from 'lucide-react';
import React from 'react';

const AutomationsSettingsPage: React.FC = () => {
  return (
    <div className="space-y-4">
      <Card className="border-border/60">
        <CardHeader className="pb-2 flex-row items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Workflow className="h-4 w-4 text-blue-600" />
            Automações
          </CardTitle>
          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">Core</Badge>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-foreground">Permitir execuções em produção</p>
              <p>Habilita o construtor para usuários autorizados</p>
            </div>
            <Switch defaultChecked />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-foreground">Logs detalhados</p>
              <p>Armazena histórico completo para auditoria</p>
            </div>
            <Switch />
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/60">
        <CardHeader className="pb-2 flex-row items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Shield className="h-4 w-4 text-emerald-600" />
            Segurança e limites
          </CardTitle>
          <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 border border-emerald-200">Beta</Badge>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>Configure políticas de uso, throttling e isolamento de ambientes.</p>
        </CardContent>
      </Card>
    </div>
  );
};

export const automationsSettingsConfig: SettingsPageConfig[] = [
  {
    id: 'automation-builder-settings',
    label: 'Automações',
    icon: Bot,
    component: AutomationsSettingsPage,
    description: 'Configurações do construtor de automações',
    category: 'sistema',
    order: 32,
    source: {
      type: 'core',
      name: 'automation',
      description: 'Fluxos reutilizando componentes do core'
    }
  }
];

export default automationsSettingsConfig;
