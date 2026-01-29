
import React from 'react';
import { Card, CardContent } from "@/core/ui/library/card";
import { Label } from "@/core/ui/library/label";
import { Checkbox } from "@/core/ui/library/checkbox";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Badge } from "@/core/ui/library/badge";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Loader2, Save } from 'lucide-react';
import { WebhookConfig } from '../../types/whatsapp.types';

interface WebhookSettingsTabProps {
  config: WebhookConfig;
  onUpdate: (key: keyof WebhookConfig, value: unknown) => void;
  onSave: () => void;
  isSaving: boolean;
  availableEvents: string[];
  recommendedEvents: string[];
}

export const WebhookSettingsTab: React.FC<WebhookSettingsTabProps> = ({
  config,
  onUpdate,
  onSave,
  isSaving,
  availableEvents,
  recommendedEvents
}) => {
  const toggleEvent = (event: string) => {
    const newEvents = config.events.includes(event)
      ? config.events.filter(e => e !== event)
      : [...config.events, event];
    onUpdate('events', newEvents);
  };

  const selectRecommended = () => {
    onUpdate('events', Array.from(new Set([...config.events, ...recommendedEvents])));
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="pt-6 space-y-6">
          <div className="space-y-2">
            <Label htmlFor="webhook_url">URL do Webhook</Label>
            <Input 
              id="webhook_url"
              value={config.url} 
              onChange={(e) => onUpdate('url', e.target.value)}
              placeholder="https://seu-workflow-n8n.com/webhook/..."
            />
            <p className="text-xs text-muted-foreground">URL onde a Evolution API enviará notificações de novas mensagens e eventos.</p>
          </div>

          <div className="flex items-center space-x-2 p-4 border rounded-lg bg-muted/30">
            <Checkbox 
              id="base64" 
              checked={config.base64} 
              onCheckedChange={(v) => onUpdate('base64', v)} 
            />
            <div className="grid gap-1.5 leading-none">
              <Label htmlFor="base64" className="text-sm font-medium">Converter mídias para Base64</Label>
              <p className="text-xs text-muted-foreground">Útil para processar imagens diretamente no webhook sem precisar baixar do servidor.</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Eventos Disponíveis</Label>
              <Button variant="outline" size="sm" onClick={selectRecommended} className="h-7 text-[10px]">
                Selecionar Recomendados
              </Button>
            </div>
            
            <ScrollArea className="h-[250px] border rounded-md p-3 bg-muted/10">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {availableEvents.map((event) => (
                  <div key={event} className="flex items-center space-x-2 p-1.5 hover:bg-muted/50 rounded-md transition-colors">
                    <Checkbox 
                      id={event}
                      checked={config.events.includes(event)}
                      onCheckedChange={() => toggleEvent(event)}
                    />
                    <label htmlFor={event} className="text-xs cursor-pointer truncate flex-1">
                      {event}
                      {recommendedEvents.includes(event) && (
                        <Badge variant="outline" className="ml-2 text-[10px] h-4 px-1 bg-green-50 text-green-700 border-green-200">Rec</Badge>
                      )}
                    </label>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={onSave} disabled={isSaving} className="gap-2">
          {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Salvar Webhooks
        </Button>
      </div>
    </div>
  );
};
