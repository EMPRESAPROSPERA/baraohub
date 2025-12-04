/**
 * Página de Configuração de Tema por Empresa
 * 
 * Permite personalizar o tema visual para cada empresa (multi-tenant)
 * 
 * @module sistema/configuracoes
 * @category Pages
 */

import React, { useState } from 'react';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { useTheme, useAvailableThemes } from '@/core/ui/design-tokens/hooks';
import { ThemeService } from '@/core/ui/design-tokens/services/ThemeService';
import type { DesignTheme } from '@/core/ui/design-tokens/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/core/ui/library/card';
import { Button } from '@/core/ui/library/button';
import { Badge } from '@/core/ui/library/badge';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem, SelectGroup, SelectLabel } from '@/core/ui/library/select';
import { useToast } from '@/core/ui/hooks/useToast';
import { Paintbrush, Building2, Globe2, Check, Info, Sparkles } from 'lucide-react';
import { Alert, AlertDescription } from '@/core/ui/library/alert';

/**
 * Página de configuração de tema por empresa
 */
export default function CompanyThemeSettings() {
  const { data: companyScopeData, isLoading: scopeLoading } = useCompanyScope();
  const { theme: activeTheme, reloadTheme, isLoading: themeLoading } = useTheme();
  const { systemThemes, companyThemes, globalThemes, isLoading: themesLoading, reload: reloadThemes } = useAvailableThemes();
  const { toast } = useToast();

  const [selectedThemeId, setSelectedThemeId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const hubCompanyId = companyScopeData?.companyId;
  const companyName = companyScopeData?.companyName || 'Empresa';

  // Carregar tema padrão da empresa
  React.useEffect(() => {
    if (hubCompanyId) {
      loadCompanyDefaultTheme();
    }
  }, [hubCompanyId]);

  const loadCompanyDefaultTheme = async () => {
    if (!hubCompanyId) return;
    
    try {
      const defaultTheme = await ThemeService.getCompanyDefaultTheme(hubCompanyId);
      if (defaultTheme) {
        setSelectedThemeId(defaultTheme.id);
      }
    } catch (error) {
      console.error('Erro ao carregar tema padrão da empresa:', error);
    }
  };

  const handleSetCompanyTheme = async () => {
    if (!selectedThemeId || !hubCompanyId) {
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
      const currentDefaultTheme = await ThemeService.getCompanyDefaultTheme(hubCompanyId);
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
          hub_company_id: hubCompanyId,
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
          hub_company_id: hubCompanyId 
        });
      }

      toast({
        title: 'Tema aplicado com sucesso',
        description: `O tema foi definido como padrão para ${companyName}`,
      });

      // Recarregar tema ativo
      await reloadTheme();
      await reloadThemes();
    } catch (error) {
      console.error('Erro ao definir tema da empresa:', error);
      toast({
        title: 'Erro ao aplicar tema',
        description: error instanceof Error ? error.message : 'Erro desconhecido',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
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

  if (scopeLoading || themeLoading || themesLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center space-y-4">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto" />
          <p className="text-sm text-muted-foreground">Carregando configurações...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container max-w-5xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Paintbrush className="h-8 w-8 text-primary" />
            Tema da Empresa
          </h1>
          <p className="text-muted-foreground">
            Personalize o visual do sistema para <strong>{companyName}</strong>
          </p>
        </div>
        <Badge variant="outline" className="flex items-center gap-1">
          <Building2 className="h-3 w-3" />
          {companyName}
        </Badge>
      </div>

      {/* Info */}
      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          <strong>Multi-Tenancy:</strong> O tema selecionado será aplicado a <strong>todos os usuários</strong> desta empresa.
          Temas globais do sistema continuam disponíveis para todos.
        </AlertDescription>
      </Alert>

      {/* Seletor de Tema */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5" />
            Selecionar Tema
          </CardTitle>
          <CardDescription>
            Escolha o tema padrão que será aplicado para toda a empresa
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Tema Ativo */}
          {activeTheme && (
            <div className="p-4 bg-muted/50 rounded-lg border">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Tema Ativo Atualmente</p>
                  <p className="text-lg font-semibold">{activeTheme.name}</p>
                </div>
                <Badge variant="default" className="gap-1">
                  <Check className="h-3 w-3" />
                  Ativo
                </Badge>
              </div>
            </div>
          )}

          {/* Seletor */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Escolher Tema</label>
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
                {companyThemes.length > 0 && (
                  <SelectGroup>
                    <SelectLabel className="flex items-center gap-2">
                      <Building2 className="h-4 w-4" />
                      Temas da {companyName}
                    </SelectLabel>
                    {companyThemes.map(theme => (
                      <SelectItem key={theme.id} value={theme.id}>
                        <div className="flex items-center gap-2">
                          <span>{theme.name}</span>
                          {theme.is_default && (
                            <Badge variant="default" className="text-xs">Padrão</Badge>
                          )}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectGroup>
                )}
              </SelectContent>
            </Select>
          </div>

          {/* Preview */}
          {selectedThemeId && (
            <Button
              variant="outline"
              onClick={() => handlePreviewTheme(selectedThemeId)}
              className="w-full"
            >
              Visualizar Tema
            </Button>
          )}
        </CardContent>
        <CardFooter className="flex justify-between">
          <Button
            variant="outline"
            onClick={async () => {
              await reloadTheme();
              toast({
                title: 'Tema restaurado',
                description: 'Tema ativo foi restaurado',
              });
            }}
          >
            Cancelar
          </Button>
          <Button
            onClick={handleSetCompanyTheme}
            disabled={!selectedThemeId || isSaving}
          >
            {isSaving ? 'Salvando...' : 'Aplicar Tema'}
          </Button>
        </CardFooter>
      </Card>

      {/* Info Adicional */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Como funciona?</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>
            <strong>Temas Globais:</strong> São temas criados pelo sistema e disponíveis para todas as empresas.
            Ao selecionar um tema global, uma cópia personalizada será criada para sua empresa.
          </p>
          <p>
            <strong>Temas da Empresa:</strong> São temas exclusivos da {companyName}, visíveis apenas para 
            usuários desta empresa.
          </p>
          <p>
            <strong>Preferências de Usuário:</strong> Usuários individuais podem substituir o tema da empresa 
            nas suas configurações pessoais.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

