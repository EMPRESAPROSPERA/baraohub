
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Label } from "@/core/ui/library/label";
import { Button } from "@/core/ui/library/button";
import { Checkbox } from "@/core/ui/library/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { Building2, CheckCircle, Info, Loader2 } from 'lucide-react';


import { WhatsAppConfig } from '../../types/whatsapp.types';

interface AccessControlTabProps {
  config: WhatsAppConfig;
  onUpdateConfig: (key: string, value: boolean | string | null | undefined) => void;
  onSave: () => void;
  isSaving: boolean;
  companies: { id: string; name: string }[];
  groups: { id: string; name: string }[];
}

export const AccessControlTab: React.FC<AccessControlTabProps> = ({
  config,
  onUpdateConfig,
  onSave,
  isSaving,
  companies,
  groups
}) => {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="pb-3 text-sm">
          <CardTitle className="text-base flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Escopo de Acesso (Multi-Tenancy)
          </CardTitle>
          <p className="text-xs text-muted-foreground">Controle quem pode visualizar e usar esta instância de WhatsApp.</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/30 transition-colors">
            <div className="space-y-0.5">
              <Label className="text-sm font-bold">Instância Global</Label>
              <p className="text-xs text-muted-foreground">Disponível para todas as empresas do sistema.</p>
            </div>
            <Checkbox 
              checked={config.is_global} 
              onCheckedChange={(checked) => {
                onUpdateConfig('is_global', checked);
                if (checked) {
                  onUpdateConfig('hub_company_id', null);
                  onUpdateConfig('scope_set_id', null);
                  onUpdateConfig('effective_scope', 'global');
                }
              }} 
            />
          </div>

          {!config.is_global && (
            <div className="space-y-4 p-4 border rounded-lg bg-muted/20">
              <div className="space-y-2">
                <Label>Restringir a Empresa</Label>
                <Select 
                  value={config.hub_company_id || 'none'} 
                  onValueChange={(val) => {
                    onUpdateConfig('hub_company_id', val === 'none' ? null : val);
                    onUpdateConfig('effective_scope', val === 'none' ? 'global' : 'per_company');
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione uma empresa" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Nenhuma (Global)</SelectItem>
                    {companies.map(c => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Restringir a Scope Set (Grupo)</Label>
                <Select 
                  value={config.scope_set_id || 'none'} 
                  onValueChange={(val) => {
                    onUpdateConfig('scope_set_id', val === 'none' ? null : val);
                    if (val !== 'none') onUpdateConfig('effective_scope', 'hybrid');
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione um Scope Set" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Nenhum</SelectItem>
                    {groups.map(g => (
                      <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          <Alert className={config.is_global ? "bg-green-50" : "bg-blue-50"}>
            <Info className="h-4 w-4" />
            <AlertDescription className="text-xs">
              {config.is_global 
                ? "Este recurso está em modo Global e será exibido para todos os usuários." 
                : "Este recurso está com acesso restrito às seleções acima."
              }
            </AlertDescription>
          </Alert>
          
          <div className="flex justify-end">
            <Button onClick={onSave} disabled={isSaving}>
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <CheckCircle className="h-4 w-4 mr-2" />}
              Salvar Escopo
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
