
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { 
  ArrowLeft,
  Info,
  Palette,
  Users
} from 'lucide-react';
import { MultipleAdsManager } from './MultipleAdsManager';
import { useNavigate } from 'react-router-dom';

interface CreativeManagerProps {
  campaignId: string;
  campaignName: string;
}

export function CreativeManager({ campaignId, campaignName }: CreativeManagerProps) {
  const navigate = useNavigate();

  const handleBackToCampaigns = () => {
    navigate('/marketing');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button 
            variant="outline" 
            onClick={handleBackToCampaigns}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar às Campanhas
          </Button>
          <div>
            <h1 className="text-2xl font-bold mp-text-gradient flex items-center gap-2">
              <Palette className="h-6 w-6" />
              Sistema de Múltiplos Anúncios
            </h1>
            <p className="text-sm mp-text-soft">
              Gestão completa de criativos com fluxo de aprovação multi-perfil
            </p>
          </div>
        </div>
      </div>

      {/* Instruções do Sistema */}
      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          <strong>Sistema Completo:</strong> Crie até 30 anúncios por campanha • 
          Fluxo: Redator (Copy) → Designer (Criativo) → Gestor de Tráfego (Publicação) • 
          Monitoramento individual de performance • Integração com Meta Ads
        </AlertDescription>
      </Alert>

      {/* Componente Principal */}
      <MultipleAdsManager 
        campaignId={campaignId} 
        campaignName={campaignName} 
      />

      {/* Informações do Fluxo de Trabalho */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Fluxo de Aprovação Multi-Perfil
          </CardTitle>
          <CardDescription>
            Como funciona o processo de criação e aprovação dos anúncios
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <h4 className="font-semibold text-blue-600">1. Redator</h4>
              <p className="text-sm text-muted-foreground">
                • Cria e edita copies dos anúncios<br/>
                • Define nome e prioridade<br/>
                • Envia para revisão do designer
              </p>
            </div>
            
            <div className="space-y-2">
              <h4 className="font-semibold text-green-600">2. Designer</h4>
              <p className="text-sm text-muted-foreground">
                • Cria e aprova materiais visuais<br/>
                • Upload de imagens e vídeos<br/>
                • Aprova criativos finalizados
              </p>
            </div>
            
            <div className="space-y-2">
              <h4 className="font-semibold text-purple-600">3. Gestor de Tráfego</h4>
              <p className="text-sm text-muted-foreground">
                • Publica anúncios no Meta Ads<br/>
                • Monitora performance individual<br/>
                • Gerencia orçamentos e otimizações
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
