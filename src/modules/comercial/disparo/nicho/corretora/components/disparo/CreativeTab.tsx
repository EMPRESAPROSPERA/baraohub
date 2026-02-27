/**
 * Aba de Criativo do Disparo - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Button } from '@/core/ui/library/button';
import { ArrowLeft, ArrowRight } from 'lucide-react';

interface CreativeTabProps {
  campaignData: unknown;
  updateCampaignData: (updates: unknown) => void;
  onNext: () => void;
  onBack: () => void;
}

export const CreativeTab: React.FC<CreativeTabProps> = ({ 
  campaignData, 
  updateCampaignData, 
  onNext,
  onBack
}) => {
  return (
    <div className="space-y-6">
      <Card className="bg-[--color-card] border-[--color-border]">
        <CardHeader>
          <CardTitle className="text-[--color-foreground]">Criativo da Campanha</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-center py-12 text-[--color-muted-foreground]">
            Editor de criativo será implementado aqui
          </div>

          <div className="flex justify-between">
            <Button 
              onClick={onBack}
              variant="outline"
              className="bg-[--color-background] border-[--color-border] text-[--color-foreground]"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Voltar
            </Button>
            <Button 
              onClick={onNext}
              className="bg-[--color-primary] text-white"
            >
              Próximo: Envio
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

