import { useState } from 'react';
import { BusinessType } from '../types';
import { useBusinessType } from '../hooks';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/core/ui/library/card';
import { RadioGroup, RadioGroupItem } from '@/core/ui/library/radio-group';
import { Label } from '@/core/ui/library/label';
import { Button } from '@/core/ui/library/button';
import { toast } from '@/core/ui/library/use-toast';

export function BusinessTypeSelector() {
  const { businessType, setBusinessType } = useBusinessType();
  const [selectedType, setSelectedType] = useState(businessType);

  const handleSave = () => {
    setBusinessType(selectedType);
    toast({
      title: 'Tipo de Negócio Atualizado',
      description: `Sistema configurado para: ${selectedType}`,
    });
    
    // Reload to apply changes
    setTimeout(() => window.location.reload(), 1000);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tipo de Negócio</CardTitle>
        <CardDescription>
          Configure o sistema para o tipo de operação da empresa
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <RadioGroup value={selectedType} onValueChange={(v) => setSelectedType(v as BusinessType)}>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value={BusinessType.LUMBER} id="lumber" />
            <Label htmlFor="lumber" className="cursor-pointer">
              🟤 Madereira / Móveis
              <p className="text-xs text-muted-foreground ml-6">
                Estoque, Produção, Fornecedores, Logística, Precificação
              </p>
            </Label>
          </div>

          <div className="flex items-center space-x-2">
            <RadioGroupItem value={BusinessType.BROKERAGE} id="brokerage" />
            <Label htmlFor="brokerage" className="cursor-pointer">
              🔵 Corretora / Consórcio
              <p className="text-xs text-muted-foreground ml-6">
                Atendimento WhatsApp, Disparo, Comissões, Contratos
              </p>
            </Label>
          </div>

          <div className="flex items-center space-x-2">
            <RadioGroupItem value={BusinessType.HYBRID} id="hybrid" />
            <Label htmlFor="hybrid" className="cursor-pointer">
              🔀 Híbrido (Todos os Módulos)
              <p className="text-xs text-muted-foreground ml-6">
                Todas as funcionalidades disponíveis
              </p>
            </Label>
          </div>
        </RadioGroup>

        <Button onClick={handleSave} disabled={selectedType === businessType}>
          Salvar Configuração
        </Button>
      </CardContent>
    </Card>
  );
}
