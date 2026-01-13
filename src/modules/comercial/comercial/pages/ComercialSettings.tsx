import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/core/ui/library/card";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Button } from "@/core/ui/library/button";
import { Separator } from "@/core/ui/library/separator";
import { Loader2, Save } from "lucide-react";
import { useSequences, EntityType } from '@/modules/comercial/_base/hooks/useSequences';
import { PageLayout } from '@/modules/comercial/crm/nicho/madereira/comercial/shared/components/PageLayout';

const SequenceConfig = ({ 
  title, 
  entityType 
}: { 
  title: string; 
  entityType: EntityType; 
}) => {
  const { getSettings, updateSettings } = useSequences();
  const { data: settings, isLoading } = getSettings(entityType);
  
  const [currentValue, setCurrentValue] = useState<string>('');
  const [prefix, setPrefix] = useState<string>('');
  const [padding, setPadding] = useState<number>(0);

  useEffect(() => {
    if (settings) {
      setCurrentValue(settings.current_value.toString());
      setPrefix(settings.prefix || '');
      setPadding(settings.padding || 0);
    }
  }, [settings]);

  const handleSave = () => {
    updateSettings.mutate({
      entityType,
      settings: {
        current_value: parseInt(currentValue) || 0,
        prefix: prefix,
        padding: padding
      }
    });
  };

  const preview = () => {
    const val = (parseInt(currentValue) || 0) + 1;
    let formatted = val.toString();
    if (padding > 0) formatted = formatted.padStart(padding, '0');
    if (prefix) formatted = prefix + formatted;
    return formatted;
  };

  if (isLoading) return <div className="flex justify-center p-4"><Loader2 className="animate-spin" /></div>;

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>Configure a numeração automática para {title.toLowerCase()}.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label>Próximo Número (Atual + 1)</Label>
            <div className="text-sm text-muted-foreground mb-2">
              Os novos documentos começarão a partir deste número + 1.
            </div>
            <Input 
              type="number" 
              value={currentValue} 
              onChange={(e) => setCurrentValue(e.target.value)} 
            />
          </div>
          
          <div className="space-y-2">
            <Label>Prefixo (Opcional)</Label>
            <div className="text-sm text-muted-foreground mb-2">
              Ex: ORC-, PED-
            </div>
            <Input 
              value={prefix} 
              onChange={(e) => setPrefix(e.target.value)} 
              placeholder="Ex: ORC-"
            />
          </div>

          <div className="space-y-2">
            <Label>Zeros à Esquerda (Padding)</Label>
            <div className="text-sm text-muted-foreground mb-2">
              Total de dígitos (ex: 4 gera 0001)
            </div>
            <Input 
              type="number" 
              value={padding} 
              onChange={(e) => setPadding(parseInt(e.target.value) || 0)} 
            />
          </div>
        </div>

        <div className="bg-muted p-4 rounded-md flex items-center justify-between">
          <div>
            <span className="text-sm font-medium">Preview do Próximo: </span>
            <span className="font-mono font-bold text-lg ml-2">{preview()}</span>
          </div>
          <Button 
            onClick={handleSave} 
            disabled={updateSettings.isPending}
          >
            {updateSettings.isPending ? <Loader2 className="animate-spin mr-2" /> : <Save className="mr-2 h-4 w-4" />}
            Salvar
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export const ComercialSettings = () => {
  return (
    <PageLayout title="Configurações Comerciais">
      <div className="container mx-auto py-6 max-w-4xl">
        <h2 className="text-2xl font-bold mb-6">Numeração de Documentos</h2>
        <SequenceConfig title="Orçamentos" entityType="QUOTATION" />
        <SequenceConfig title="Pedidos" entityType="ORDER" />
      </div>
    </PageLayout>
  );
};
