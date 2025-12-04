/**
 * System Selector Modal
 * 
 * Modal para seleção de sistema/empresa para administradores
 */

import React from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Card, CardContent } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Store, Factory, Check } from 'lucide-react';
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useToast } from "@/core/ui/hooks/useToast";

interface SystemSelectorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SystemSelectorModal({ open, onOpenChange }: SystemSelectorModalProps) {
  const { data: companyScope, companies, setCompanyId } = useCompanyScope();
  const { toast } = useToast();
  const [isChanging, setIsChanging] = React.useState(false);

  const handleSystemChange = async (companyId: string, companyName: string) => {
    try {
      setIsChanging(true);
      console.log('[SystemSelector] 🔄 Mudando para:', companyName, '| ID:', companyId);
      
      setCompanyId(companyId);
      
      toast({
        title: "Sistema alterado com sucesso!",
        description: `Você está agora no sistema ${companyName}`,
      });
      
      // Aguardar um momento para o usuário ver a confirmação
      setTimeout(() => {
        onOpenChange(false);
        setIsChanging(false);
      }, 800);
    } catch (error) {
      console.error('[SystemSelector] ❌ Erro ao mudar sistema:', error);
      toast({
        title: "Erro ao alterar sistema",
        description: "Não foi possível alterar o sistema. Tente novamente.",
        variant: "destructive"
      });
      setIsChanging(false);
    }
  };

  const baraoDosMoveis = companies.find(c => c.code === 'MOVEIS');
  const baraoDasMadeiras = companies.find(c => c.code === 'MADEIRAS');

  const systems = [
    {
      id: baraoDosMoveis?.id,
      name: 'Barão dos Móveis',
      code: 'MOVEIS',
      description: 'Sistema de gestão de móveis e decoração',
      icon: Store,
      color: 'from-[hsl(217,91%,60%)] to-[hsl(270,91%,65%)]',
      available: !!baraoDosMoveis
    },
    {
      id: baraoDasMadeiras?.id,
      name: 'Barão das Madeiras',
      code: 'MADEIRAS',
      description: 'Sistema de gestão de madeiras e materiais',
      icon: Factory,
      color: 'from-[hsl(142,76%,36%)] to-[hsl(180,70%,40%)]',
      available: !!baraoDasMadeiras
    }
  ];

  const currentSystemId = companyScope?.companyId;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="text-2xl">Selecionar Sistema</DialogTitle>
          <DialogDescription>
            Escolha qual sistema você deseja acessar. Você pode alternar entre os sistemas a qualquer momento.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          {systems.map((system) => {
            if (!system.available) return null;
            
            const isSelected = currentSystemId === system.id;
            const Icon = system.icon;

            return (
              <Card 
                key={system.code}
                className={`relative overflow-hidden cursor-pointer transition-all hover:shadow-lg ${
                  isSelected 
                    ? 'ring-2 ring-primary shadow-md' 
                    : 'hover:ring-1 hover:ring-border'
                }`}
                onClick={() => !isChanging && !isSelected && handleSystemChange(system.id!, system.name)}
              >
                <CardContent className="p-6 space-y-4">
                  {/* Header do Card */}
                  <div className="flex items-start justify-between">
                    <div className={`p-3 rounded-lg bg-gradient-to-br ${system.color}`}>
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    {isSelected && (
                      <Badge className="bg-green-500 text-white">
                        <Check className="w-3 h-3 mr-1" />
                        Ativo
                      </Badge>
                    )}
                  </div>

                  {/* Conteúdo */}
                  <div>
                    <h3 className="font-semibold text-lg mb-1">
                      {system.name}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {system.description}
                    </p>
                  </div>

                  {/* Botão de Ação */}
                  <Button
                    variant={isSelected ? "outline" : "default"}
                    className={`w-full ${
                      !isSelected && `bg-gradient-to-r ${system.color} hover:opacity-90 text-white`
                    }`}
                    disabled={isSelected || isChanging}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!isSelected && !isChanging) {
                        handleSystemChange(system.id!, system.name);
                      }
                    }}
                  >
                    {isChanging && !isSelected ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Mudando...
                      </>
                    ) : isSelected ? (
                      'Sistema Atual'
                    ) : (
                      'Selecionar Sistema'
                    )}
                  </Button>
                </CardContent>

                {/* Indicador Visual de Sistema Ativo */}
                {isSelected && (
                  <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${system.color}`} />
                )}
              </Card>
            );
          })}
        </div>

        {companies.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <p>Nenhum sistema disponível.</p>
            <p className="text-sm mt-2">Entre em contato com o administrador.</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
