/**
 * Modal para Configuração de Tema da Empresa
 * 
 * Permite configurar o tema visual específico para cada empresa
 */

import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/core/ui/library/dialog';
import { Button } from '@/core/ui/library/button';
import { Badge } from '@/core/ui/library/badge';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/core/ui/library/select';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import { useToast } from '@/core/ui/hooks/useToast';
import { Building2, Check, Eye, Globe2, Info, Paintbrush, Sparkles } from 'lucide-react';
import { useAvailableThemes, useTheme } from '@/core/ui/design-tokens/hooks';
import { ThemeService } from '@/core/ui/design-tokens/services/ThemeService';

interface CompanyThemeModalProps {
  isOpen: boolean;
  onClose: () => void;
  companyId: string;
  companyName: string;
}

export function CompanyThemeModal({ isOpen, onClose, companyId, companyName }: CompanyThemeModalProps) {
  const { reloadTheme } = useTheme();
  const { systemThemes, companyThemes, globalThemes, reload: reloadThemes } = useAvailableThemes();
  const { toast } = useToast();

  const [selectedThemeId, setSelectedThemeId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingCurrentTheme, setIsLoadingCurrentTheme] = useState(false);

  // Carregar tema atual da empresa
  useEffect(() => {
    if (isOpen && companyId) {
      loadCompanyCurrentTheme();
    }
  }, [isOpen, companyId]);

  const loadCompanyCurrentTheme = async () => {
    setIsLoadingCurrentTheme(true);
    try {
      const defaultTheme = await ThemeService.getCompanyDefaultTheme(companyId);
      if (defaultTheme) {
        setSelectedThemeId(defaultTheme.id);
      } else {
        // Se não tem tema padrão, selecionar o primeiro tema global
        const firstGlobalTheme = globalThemes.find(t => t.is_global);
        if (firstGlobalTheme) {
          setSelectedThemeId(firstGlobalTheme.id);
        }
      }
    } catch (error) {
      console.error('Erro ao carregar tema da empresa:', error);
    } finally {
      setIsLoadingCurrentTheme(false);
    }
  };

  const handlePreviewTheme = async (themeId: string) => {
    try {
      const computedTheme = await ThemeService.computeTheme(themeId);
      if (computedTheme) {
        ThemeService.applyThemeToDom(computedTheme);
        toast({
          title: 'Preview aplicado',
          description: 'Visualizando tema. Para manter, salve as alterações.',
        });
      }
    } catch (error) {
      console.error('Erro ao aplicar preview:', error);
      toast({
        title: 'Erro no preview',
        description: error instanceof Error ? error.message : 'Erro desconhecido',
        variant: 'destructive',
      });
    }
  };

  const handleSaveTheme = async () => {
    if (!selectedThemeId || !companyId) {
      toast({
        title: 'Erro',
        description: 'Selecione um tema',
        variant: 'destructive',
      });
      return;
    }

    setIsSaving(true);

    try {
      // 1. Desmarcar tema padrão anterior da empresa
      const currentDefaultTheme = await ThemeService.getCompanyDefaultTheme(companyId);
      if (currentDefaultTheme && currentDefaultTheme.id !== selectedThemeId) {
        await ThemeService.updateTheme(currentDefaultTheme.id, { is_default: false });
      }

      // 2. Definir novo tema como padrão
      const selectedTheme = await ThemeService.getTheme(selectedThemeId);
      
      // Se o tema é global, criar uma referência específica da empresa
      if (selectedTheme?.is_global) {
        // Criar um tema filho para a empresa que referencia o tema global
        const companySpecificTheme = await ThemeService.createTheme({
          name: `${selectedTheme.name} (${companyName})`,
          slug: `${selectedTheme.slug}-${companyName.toLowerCase().replace(/\s+/g, '-')}`,
          description: `Tema ${selectedTheme.name} aplicado para ${companyName}`,
          type: 'company',
          hub_company_id: companyId,
          parent_theme_id: selectedThemeId,
          is_global: false,
          effective_scope: 'per_company',
          is_default: true,
          is_active: true,
        });

        setSelectedThemeId(companySpecificTheme?.id || selectedThemeId);
      } else {
        // Tema já é da empresa, apenas marcar como padrão
        await ThemeService.updateTheme(selectedThemeId, { 
          is_default: true,
          hub_company_id: companyId 
        });
      }

      toast({
        title: 'Tema aplicado com sucesso',
        description: `O tema foi definido como padrão para ${companyName}`,
      });

      // Recarregar tema ativo
      await reloadTheme();
      await reloadThemes();
      
      onClose();
    } catch (error) {
      console.error('Erro ao salvar tema:', error);
      toast({
        title: 'Erro ao aplicar tema',
        description: error instanceof Error ? error.message : 'Erro desconhecido',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Paintbrush className="h-5 w-5 text-primary" />
            Tema da Empresa
          </DialogTitle>
          <DialogDescription>
            Configurar tema visual para <strong>{companyName}</strong>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Info */}
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              <strong>Multi-Tenancy:</strong> O tema selecionado será aplicado a <strong>todos os usuários</strong> desta empresa.
            </AlertDescription>
          </Alert>

          {/* Seletor de Tema */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Escolher Tema</label>
            {isLoadingCurrentTheme ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full" />
              </div>
            ) : (
              <Select value={selectedThemeId || ''} onValueChange={setSelectedThemeId}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Selecione um tema..." />
                </SelectTrigger>
                <SelectContent>
                  {/* Temas Globais */}
                  {globalThemes.length > 0 && (
                    <SelectGroup>
                      <SelectLabel className="flex items-center gap-2">
                        <Globe2 className="h-4 w-4" />
                        Temas Globais do Sistema
                      </SelectLabel>
                      {globalThemes.map(theme => (
                        <SelectItem key={theme.id} value={theme.id}>
                          <div className="flex items-center gap-2">
                            <span>{theme.name}</span>
                            {theme.is_default && (
                              <Badge variant="secondary" className="text-xs">Padrão</Badge>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  )}

                  {/* Temas da Empresa */}
                  {companyThemes.filter(t => t.hub_company_id === companyId).length > 0 && (
                    <SelectGroup>
                      <SelectLabel className="flex items-center gap-2">
                        <Building2 className="h-4 w-4" />
                        Temas de {companyName}
                      </SelectLabel>
                      {companyThemes
                        .filter(t => t.hub_company_id === companyId)
                        .map(theme => (
                          <SelectItem key={theme.id} value={theme.id}>
                            <div className="flex items-center gap-2">
                              <span>{theme.name}</span>
                              {theme.is_default && (
                                <Badge variant="default" className="text-xs">Ativo</Badge>
                              )}
                            </div>
                          </SelectItem>
                        ))}
                    </SelectGroup>
                  )}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Preview Button */}
          {selectedThemeId && !isLoadingCurrentTheme && (
            <Button
              variant="outline"
              onClick={() => handlePreviewTheme(selectedThemeId)}
              className="w-full gap-2"
            >
              <Eye className="h-4 w-4" />
              Visualizar Tema
            </Button>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSaving}>
            Cancelar
          </Button>
          <Button onClick={handleSaveTheme} disabled={!selectedThemeId || isSaving || isLoadingCurrentTheme}>
            {isSaving ? 'Salvando...' : 'Aplicar Tema'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

