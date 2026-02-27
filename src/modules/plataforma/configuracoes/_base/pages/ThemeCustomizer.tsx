/**
 * Página de Customização de Temas
 * 
 * Interface administrativa para gerenciar temas do sistema de design.
 * Permite criar, editar e aplicar temas customizados por empresa.
 * 
 * @module sistema/configuracoes
 * @category Pages
 */

import React, { useState } from 'react';
import { useAvailableThemes, useSemanticColor, useTheme } from '@/core/ui/design-tokens/hooks';
import { ThemeService } from '@/core/ui/design-tokens/services/ThemeService';
import type { CreateThemeData, DesignTheme } from '@/core/ui/design-tokens/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/core/ui/library/tabs';
import { Button } from '@/core/ui/library/button';
import { Badge } from '@/core/ui/library/badge';
import { Input } from '@/core/ui/library/input';
import { Label } from '@/core/ui/library/label';
import { Textarea } from '@/core/ui/library/textarea';
import { Switch } from '@/core/ui/library/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/core/ui/library/select';
import { useToast } from '@/core/ui/hooks/useToast';
import { Eye, Moon, Paintbrush, Plus, Save, ShieldAlert, Sparkles, Sun } from 'lucide-react';
import { useIsSuperAdmin } from '@/core/modules/users/hooks/useUserPermissions';

/**
 * Página principal de customização de temas
 */
export default function ThemeCustomizer() {
  const { theme: activeTheme, setMode, isLoading: themeLoading } = useTheme();
  const { systemThemes, companyThemes, isLoading: themesLoading } = useAvailableThemes();
  const { assignedColor, freeColor, pendingColor } = useSemanticColor();
  const { toast } = useToast();
  const isSuperAdmin = useIsSuperAdmin();

  if (!isSuperAdmin) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-6">
        <ShieldAlert className="w-16 h-16 text-red-500 mb-4" />
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Acesso Restrito</h2>
        <p className="text-gray-600 max-w-md">
          Esta área é exclusiva para Super Administradores.
          <br/>
          O gerenciamento de temas globais afeta toda a plataforma.
        </p>
      </div>
    );
  }

  const [selectedTheme, setSelectedTheme] = useState<DesignTheme | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);

  // Form state para novo tema
  const [newThemeName, setNewThemeName] = useState('');
  const [newThemeDescription, setNewThemeDescription] = useState('');
  const [newThemeType, setNewThemeType] = useState<'custom' | 'company' | 'module'>('company');

  const handleCreateTheme = async () => {
    if (!newThemeName.trim()) {
      toast({
        title: 'Erro',
        description: 'Nome do tema é obrigatório',
        variant: 'destructive',
      });
      return;
    }

    try {
      const slug = newThemeName.toLowerCase().replace(/\s+/g, '-');
      
      const themeData: CreateThemeData = {
        name: newThemeName,
        slug,
        description: newThemeDescription,
        type: newThemeType,
        is_global: false,
        effective_scope: 'per_company',
      };

      const newTheme = await ThemeService.createTheme(themeData);

      toast({
        title: 'Tema criado com sucesso',
        description: `Tema "${newThemeName}" foi criado.`,
      });

      // Resetar form
      setNewThemeName('');
      setNewThemeDescription('');
      setIsCreatingNew(false);
      setSelectedTheme(newTheme);
    } catch (error) {
      console.error('Erro ao criar tema:', error);
      toast({
        title: 'Erro ao criar tema',
        description: error instanceof Error ? error.message : 'Erro desconhecido',
        variant: 'destructive',
      });
    }
  };

  const handleApplyTheme = async (themeId: string) => {
    try {
      const computedTheme = await ThemeService.computeTheme(themeId);
      ThemeService.applyThemeToDom(computedTheme);
      
      toast({
        title: 'Tema aplicado',
        description: 'O tema foi aplicado com sucesso.',
      });
    } catch (error) {
      console.error('Erro ao aplicar tema:', error);
      toast({
        title: 'Erro ao aplicar tema',
        description: error instanceof Error ? error.message : 'Erro desconhecido',
        variant: 'destructive',
      });
    }
  };

  const isLoading = themeLoading || themesLoading;

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Paintbrush className="w-8 h-8" />
            Customização de Temas
          </h1>
          <p className="text-muted-foreground mt-1">
            Gerencie temas de design customizados para sua empresa
          </p>
        </div>
        
        {/* Controles rápidos */}
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setMode(activeTheme?.mode === 'dark' ? 'light' : 'dark')}
          >
            {activeTheme?.mode === 'dark' ? <Sun className="w-4 h-4 mr-2" /> : <Moon className="w-4 h-4 mr-2" />}
            {activeTheme?.mode === 'dark' ? 'Modo Claro' : 'Modo Escuro'}
          </Button>
          
          <Button onClick={() => setIsCreatingNew(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Novo Tema
          </Button>
        </div>
      </div>

      {/* Preview de Cores Semânticas */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5" />
            Cores Semânticas (Atendimento Live)
          </CardTitle>
          <CardDescription>
            Cores aplicadas automaticamente em todo o sistema
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4">
            {/* Atribuído */}
            <div className="flex flex-col items-center gap-2 p-4 rounded-lg border" style={{ borderColor: assignedColor }}>
              <div className="w-16 h-16 rounded-full" style={{ backgroundColor: assignedColor }} />
              <span className="font-semibold">Atribuído</span>
              <code className="text-xs text-muted-foreground">{assignedColor}</code>
            </div>

            {/* Livre */}
            <div className="flex flex-col items-center gap-2 p-4 rounded-lg border" style={{ borderColor: freeColor }}>
              <div className="w-16 h-16 rounded-full" style={{ backgroundColor: freeColor }} />
              <span className="font-semibold">Livre</span>
              <code className="text-xs text-muted-foreground">{freeColor}</code>
            </div>

            {/* Pendente */}
            <div className="flex flex-col items-center gap-2 p-4 rounded-lg border" style={{ borderColor: pendingColor }}>
              <div className="w-16 h-16 rounded-full" style={{ backgroundColor: pendingColor }} />
              <span className="font-semibold">Pendente</span>
              <code className="text-xs text-muted-foreground">{pendingColor}</code>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="list" className="w-full">
        <TabsList>
          <TabsTrigger value="list">Temas Disponíveis</TabsTrigger>
          <TabsTrigger value="create">Criar Tema</TabsTrigger>
          <TabsTrigger value="preview">Preview</TabsTrigger>
        </TabsList>

        {/* Lista de Temas */}
        <TabsContent value="list" className="space-y-4">
          {isLoading ? (
            <Card>
              <CardContent className="p-6">
                <p className="text-center text-muted-foreground">Carregando temas...</p>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Temas do Sistema */}
              {systemThemes && systemThemes.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-lg font-semibold">Temas do Sistema</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {systemThemes.map((theme) => (
                      <Card key={theme.id} className={activeTheme?.id === theme.id ? 'border-primary' : ''}>
                        <CardHeader>
                          <CardTitle className="flex items-center justify-between">
                            {theme.name}
                            {activeTheme?.id === theme.id && (
                              <Badge variant="default">Ativo</Badge>
                            )}
                            {theme.is_default && (
                              <Badge variant="secondary">Padrão</Badge>
                            )}
                          </CardTitle>
                          <CardDescription>{theme.description}</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleApplyTheme(theme.id)}
                            >
                              <Eye className="w-4 h-4 mr-2" />
                              Aplicar
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {/* Temas da Empresa */}
              {companyThemes && companyThemes.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-lg font-semibold">Temas da Empresa</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {companyThemes.map((theme) => (
                      <Card key={theme.id}>
                        <CardHeader>
                          <CardTitle>{theme.name}</CardTitle>
                          <CardDescription>{theme.description}</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleApplyTheme(theme.id)}
                            >
                              <Eye className="w-4 h-4 mr-2" />
                              Aplicar
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setSelectedTheme(theme)}
                            >
                              Editar
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {/* Sem temas customizados */}
              {(!companyThemes || companyThemes.length === 0) && (
                <Card>
                  <CardContent className="p-6 text-center">
                    <p className="text-muted-foreground mb-4">
                      Nenhum tema customizado criado ainda.
                    </p>
                    <Button onClick={() => setIsCreatingNew(true)}>
                      <Plus className="w-4 h-4 mr-2" />
                      Criar Primeiro Tema
                    </Button>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </TabsContent>

        {/* Criar Tema */}
        <TabsContent value="create">
          <Card>
            <CardHeader>
              <CardTitle>Criar Novo Tema</CardTitle>
              <CardDescription>
                Configure um tema customizado para sua empresa
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="theme-name">Nome do Tema</Label>
                <Input
                  id="theme-name"
                  placeholder="Ex: Tema Corporativo"
                  value={newThemeName}
                  onChange={(e) => setNewThemeName(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="theme-description">Descrição</Label>
                <Textarea
                  id="theme-description"
                  placeholder="Descreva o propósito deste tema..."
                  value={newThemeDescription}
                  onChange={(e) => setNewThemeDescription(e.target.value)}
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="theme-type">Tipo de Tema</Label>
                <Select value={newThemeType} onValueChange={(value: unknown) => setNewThemeType(value)}>
                  <SelectTrigger id="theme-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="custom">Customizado</SelectItem>
                    <SelectItem value="company">Empresa</SelectItem>
                    <SelectItem value="module">Módulo</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex gap-3 pt-4">
                <Button onClick={handleCreateTheme} className="flex-1">
                  <Save className="w-4 h-4 mr-2" />
                  Criar Tema
                </Button>
                <Button variant="outline" onClick={() => setIsCreatingNew(false)}>
                  Cancelar
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Card de ajuda */}
          <Card className="mt-4">
            <CardHeader>
              <CardTitle className="text-base">💡 Próximos Passos</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground space-y-2">
              <p>Após criar o tema, você poderá:</p>
              <ul className="list-disc list-inside space-y-1 ml-2">
                <li>Adicionar tokens de cores customizadas</li>
                <li>Configurar estilos de componentes</li>
                <li>Definir como tema padrão da empresa</li>
                <li>Aplicar o tema em módulos específicos</li>
              </ul>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Preview */}
        <TabsContent value="preview">
          <Card>
            <CardHeader>
              <CardTitle>Preview do Tema Ativo</CardTitle>
              <CardDescription>
                {activeTheme?.name || 'Nenhum tema ativo'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Informações do tema */}
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <Label>Tipo</Label>
                  <p className="text-muted-foreground">{activeTheme?.type}</p>
                </div>
                <div>
                  <Label>Escopo</Label>
                  <p className="text-muted-foreground">{activeTheme?.effective_scope}</p>
                </div>
                <div>
                  <Label>Global</Label>
                  <p className="text-muted-foreground">{activeTheme?.is_global ? 'Sim' : 'Não'}</p>
                </div>
                <div>
                  <Label>Modo</Label>
                  <p className="text-muted-foreground">{activeTheme?.mode}</p>
                </div>
              </div>

              {/* Preview visual */}
              <div className="space-y-3">
                <Label>Preview de Componentes</Label>
                
                <div className="grid grid-cols-2 gap-3">
                  <Button>Botão Primário</Button>
                  <Button variant="outline">Botão Outline</Button>
                  <Button variant="secondary">Botão Secondary</Button>
                  <Button variant="destructive">Botão Destructive</Button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <Badge>Badge Padrão</Badge>
                  <Badge variant="secondary">Badge Secondary</Badge>
                  <Badge variant="destructive">Badge Error</Badge>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle>Card de Exemplo</CardTitle>
                    <CardDescription>
                      Este é um card usando o tema ativo
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      Conteúdo do card...
                    </p>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Card de Estatísticas */}
      <Card>
        <CardHeader>
          <CardTitle>Estatísticas do Sistema de Temas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div>
              <div className="text-3xl font-bold">{systemThemes?.length || 0}</div>
              <div className="text-sm text-muted-foreground">Temas Globais</div>
            </div>
            <div>
              <div className="text-3xl font-bold">{companyThemes?.length || 0}</div>
              <div className="text-sm text-muted-foreground">Temas da Empresa</div>
            </div>
            <div>
              <div className="text-3xl font-bold">{activeTheme ? '1' : '0'}</div>
              <div className="text-sm text-muted-foreground">Tema Ativo</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-primary">✅</div>
              <div className="text-sm text-muted-foreground">Sistema OK</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Nota de Desenvolvimento */}
      <Card className="border-dashed">
        <CardContent className="p-4">
          <p className="text-sm text-muted-foreground">
            <strong>Nota:</strong> Esta é uma interface base de gerenciamento de temas. 
            Funcionalidades avançadas (editor de tokens, importação/exportação, preview em tempo real) 
            serão implementadas nas próximas versões.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

