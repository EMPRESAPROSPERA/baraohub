
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Label } from "@/core/ui/library/label";
import { Input } from "@/core/ui/library/input";
import { Switch } from "@/core/ui/library/switch";
import { Activity, MessageCircle } from 'lucide-react';
import { WhatsAppConfig } from '../../types/whatsapp.types';

interface AutomationTabProps {
  config: WhatsAppConfig;
  onUpdateConfig: (key: string, value: boolean | string | null | undefined) => void;
}

export const AutomationTab: React.FC<AutomationTabProps> = ({
  config,
  onUpdateConfig
}) => {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm flex items-center gap-2">
              <MessageCircle className="h-4 w-4" />
              Resposta Automática
            </CardTitle>
            <Switch
              id="auto_reply"
              checked={config.auto_reply}
              onCheckedChange={(checked) => onUpdateConfig('auto_reply', checked)}
            />
          </div>
        </CardHeader>
        {config.auto_reply && (
          <CardContent className="space-y-2">
            <Label htmlFor="auto_reply_message">Mensagem de Resposta Automática</Label>
            <Input
              id="auto_reply_message"
              placeholder="Mensagem automática para novas conversas"
              value={config.auto_reply_message || ''}
              onChange={(e) => onUpdateConfig('auto_reply_message', e.target.value)}
            />
          </CardContent>
        )}
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm flex items-center gap-2">
              <Activity className="h-4 w-4" />
              Horário Comercial
            </CardTitle>
            <Switch
              id="business_hours"
              checked={config.business_hours_enabled}
              onCheckedChange={(checked) => onUpdateConfig('business_hours_enabled', checked)}
            />
          </div>
        </CardHeader>
        {config.business_hours_enabled && (
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="business_hours_start">Horário de Início</Label>
                <Input
                  id="business_hours_start"
                  type="time"
                  value={config.business_hours_start || ''}
                  onChange={(e) => onUpdateConfig('business_hours_start', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="business_hours_end">Horário de Fim</Label>
                <Input
                  id="business_hours_end"
                  type="time"
                  value={config.business_hours_end || ''}
                  onChange={(e) => onUpdateConfig('business_hours_end', e.target.value)}
                />
              </div>
            </div>
          </CardContent>
        )}
      </Card>
    </div>
  );
};
