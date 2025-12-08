/**
 * Configuração de Integração WhatsApp - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Badge } from "@/core/ui/library/badge";
import { MessageCircle, Plus, RefreshCw, CheckCircle, XCircle } from 'lucide-react';
import { useSettings, useUpdateSetting } from '../../hooks/useSettings';

export const WhatsAppIntegrationConfig = () => {
  const { data: settings } = useSettings('whatsapp');
  const updateSetting = useUpdateSetting();
  const [isEditing, setIsEditing] = useState(false);

  const apiUrl = settings?.find(s => s.key === 'evolution_api_url')?.value || '';
  const apiKey = settings?.find(s => s.key === 'evolution_api_key')?.value || '';
  const instanceName = settings?.find(s => s.key === 'evolution_instance_name')?.value || '';

  const handleSave = async () => {
    // TODO: Implementar salvamento de configurações
    setIsEditing(false);
  };

  return (
    <div className="space-y-6">
      <Card className="bg-[--color-card] border-[--color-border]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-[--color-foreground]">
            <MessageCircle className="h-5 w-5 text-[--color-primary]" />
            Configuração Evolution API
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="api_url" className="text-[--color-foreground]">URL da API</Label>
            <Input
              id="api_url"
              value={apiUrl}
              onChange={(e) => {/* TODO: Implementar atualização */}}
              placeholder="https://api.evolution.com"
              className="bg-[--color-background] border-[--color-border] text-[--color-foreground]"
              disabled={!isEditing}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="api_key" className="text-[--color-foreground]">Chave da API</Label>
            <Input
              id="api_key"
              type="password"
              value={apiKey}
              onChange={(e) => {/* TODO: Implementar atualização */}}
              placeholder="Sua chave da API"
              className="bg-[--color-background] border-[--color-border] text-[--color-foreground]"
              disabled={!isEditing}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="instance_name" className="text-[--color-foreground]">Nome da Instância</Label>
            <Input
              id="instance_name"
              value={instanceName}
              onChange={(e) => {/* TODO: Implementar atualização */}}
              placeholder="minha-instancia"
              className="bg-[--color-background] border-[--color-border] text-[--color-foreground]"
              disabled={!isEditing}
            />
          </div>

          <div className="flex gap-2">
            {!isEditing ? (
              <Button onClick={() => setIsEditing(true)} className="bg-[--color-primary] text-white">
                Editar Configurações
              </Button>
            ) : (
              <>
                <Button onClick={handleSave} className="bg-[--color-success] text-white">
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Salvar
                </Button>
                <Button onClick={() => setIsEditing(false)} variant="outline" className="bg-[--color-background] border-[--color-border] text-[--color-foreground]">
                  <XCircle className="h-4 w-4 mr-2" />
                  Cancelar
                </Button>
              </>
            )}
          </div>

          {apiUrl && apiKey && (
            <div className="mt-4 p-4 rounded-lg bg-[--color-success]/10 border border-[--color-success]">
              <div className="flex items-center gap-2 text-[--color-success]">
                <CheckCircle className="h-4 w-4" />
                <span className="text-sm font-medium">Configuração ativa</span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

