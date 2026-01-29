
import React from 'react';
import { Card, CardContent } from "@/core/ui/library/card";
import { Label } from "@/core/ui/library/label";
import { Switch } from "@/core/ui/library/switch";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Loader2, Save } from 'lucide-react';
import { EvolutionSettings } from '../../types/whatsapp.types';

interface EvolutionSettingsTabProps {
  settings: EvolutionSettings;
  onUpdate: (key: keyof EvolutionSettings, value: unknown) => void;
  onSave: () => void;
  isSaving: boolean;
}

export const EvolutionSettingsTab: React.FC<EvolutionSettingsTabProps> = ({
  settings,
  onUpdate,
  onSave,
  isSaving
}) => {
  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="pt-6 space-y-6">
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="space-y-0.5">
              <Label className="text-base">Rejeitar Chamadas</Label>
              <p className="text-sm text-muted-foreground">Rejeita automaticamente chamadas de voz e vídeo</p>
            </div>
            <Switch 
              checked={settings.reject_call} 
              onCheckedChange={(v) => onUpdate('reject_call', v)} 
            />
          </div>

          {settings.reject_call && (
            <div className="space-y-2 px-4">
              <Label htmlFor="msg_call">Mensagem de rejeição</Label>
              <Input 
                id="msg_call"
                value={settings.msg_call} 
                onChange={(e) => onUpdate('msg_call', e.target.value)}
                placeholder="Ex: Não atendemos chamadas por aqui."
              />
            </div>
          )}

          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="space-y-0.5">
              <Label className="text-base">Ignorar Grupos</Label>
              <p className="text-sm text-muted-foreground">Não processa mensagens vindas de grupos</p>
            </div>
            <Switch 
              checked={settings.groups_ignore} 
              onCheckedChange={(v) => onUpdate('groups_ignore', v)} 
            />
          </div>

          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="space-y-0.5">
              <Label className="text-base">Sempre Online</Label>
              <p className="text-sm text-muted-foreground">Mantém o status como "Online" mesmo sem atividade</p>
            </div>
            <Switch 
              checked={settings.always_online} 
              onCheckedChange={(v) => onUpdate('always_online', v)} 
            />
          </div>

          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="space-y-0.5">
              <Label className="text-base">Ler Mensagens</Label>
              <p className="text-sm text-muted-foreground">Marca mensagens como lidas automaticamente</p>
            </div>
            <Switch 
              checked={settings.read_messages} 
              onCheckedChange={(v) => onUpdate('read_messages', v)} 
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={onSave} disabled={isSaving} className="gap-2">
          {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Salvar Configurações API
        </Button>
      </div>
    </div>
  );
};
