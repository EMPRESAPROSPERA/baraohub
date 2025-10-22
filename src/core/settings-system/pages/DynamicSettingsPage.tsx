/**
 * Página de Configurações Dinâmica
 * 
 * Carrega e renderiza páginas de configuração automaticamente dos módulos registrados
 */

import React, { Suspense, useState, useMemo } from 'react';
import { useModuleSettings } from '@/core/module-loader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Loader2, 
  Settings as SettingsIcon, 
  Search,
  Sparkles,
  Info
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription } from '@/components/ui/alert';

export function DynamicSettingsPage() {
  // Os módulos já foram inicializados pelo App.tsx
  const { settingsPages, settingsByCategory, categories, isLoading } = useModuleSettings();
  const [searchTerm, setSearchTerm] = useState('');

  // Filtrar settings por busca
  const filteredSettings = useMemo(() => {
    if (!searchTerm) return settingsPages;
    
    const search = searchTerm.toLowerCase();
    return settingsPages.filter(page => 
      page.label?.toLowerCase().includes(search) ||
      page.description?.toLowerCase().includes(search) ||
      page.category?.toLowerCase().includes(search)
    );
  }, [settingsPages, searchTerm]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen gap-4">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Carregando configurações...</p>
      </div>
    );
  }

  if (settingsPages.length === 0) {
    return (
      <div className="container mx-auto py-8 max-w-4xl">
        <Card className="border-2 border-dashed">
          <CardHeader className="text-center py-12">
            <div className="mx-auto w-12 h-12 bg-muted rounded-full flex items-center justify-center mb-4">
              <SettingsIcon className="h-6 w-6 text-muted-foreground" />
            </div>
            <CardTitle className="text-xl">Nenhuma Configuração Disponível</CardTitle>
            <CardDescription className="mt-2">
              Não há módulos com configurações registradas no momento
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      <div className="container mx-auto py-8 space-y-8 max-w-7xl">
        {/* Header com gradiente */}
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-1 h-12 bg-gradient-to-b from-primary to-primary/50 rounded-full" />
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
                  Configurações
                </h1>
                <Sparkles className="h-6 w-6 text-primary animate-pulse" />
              </div>
              <p className="text-muted-foreground mt-1">
                Gerencie as configurações e integrações dos módulos do sistema
              </p>
            </div>
          </div>

          {/* Estatísticas */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="border-l-4 border-l-primary bg-gradient-to-br from-primary/5 to-transparent">
              <CardContent className="py-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Total de Configurações</p>
                    <p className="text-3xl font-bold text-primary">{settingsPages.length}</p>
                  </div>
                  <SettingsIcon className="h-8 w-8 text-primary/30" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-blue-500 bg-gradient-to-br from-blue-500/5 to-transparent">
              <CardContent className="py-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Categorias</p>
                    <p className="text-3xl font-bold text-blue-600">{categories.length}</p>
                  </div>
                  <Sparkles className="h-8 w-8 text-blue-500/30" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-green-500 bg-gradient-to-br from-green-500/5 to-transparent">
              <CardContent className="py-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Módulos Ativos</p>
                    <p className="text-3xl font-bold text-green-600">
                      {Object.keys(settingsByCategory).length}
                    </p>
                  </div>
                  <Info className="h-8 w-8 text-green-500/30" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Barra de busca */}
          <Card className="shadow-lg border-primary/20">
            <CardContent className="py-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Buscar configurações... (ex: WhatsApp, Supabase, Permissões)"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 h-12 text-base"
                />
              </div>
              {searchTerm && (
                <p className="text-sm text-muted-foreground mt-2">
                  {filteredSettings.length} resultado(s) encontrado(s)
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Alerta informativo */}
        {!searchTerm && (
          <Alert className="border-primary/20 bg-primary/5">
            <Info className="h-4 w-4 text-primary" />
            <AlertDescription className="text-sm">
              Use as abas abaixo para navegar entre as diferentes configurações. 
              Cada aba representa um módulo ou categoria de configuração do sistema.
            </AlertDescription>
          </Alert>
        )}

        {/* Tabs de configurações */}
        <Card className="shadow-xl border-2">
          <Tabs defaultValue={filteredSettings[0]?.id} className="w-full">
            {/* Tab List com scroll horizontal em mobile */}
            <CardHeader className="border-b bg-muted/30">
              <div className="overflow-x-auto pb-2 -mb-2">
                <TabsList className="inline-flex w-auto min-w-full justify-start bg-transparent gap-2 p-1">
                  {filteredSettings.map((page) => {
                    const Icon = page.icon;
                    return (
                      <TabsTrigger 
                        key={page.id} 
                        value={page.id}
                        className="
                          flex items-center gap-2 px-6 py-3 
                          data-[state=active]:bg-primary 
                          data-[state=active]:text-primary-foreground
                          data-[state=active]:shadow-lg
                          data-[state=inactive]:hover:bg-muted
                          transition-all duration-200
                          rounded-lg font-medium
                          whitespace-nowrap
                        "
                      >
                        {Icon && <Icon className="h-4 w-4" />}
                        <span>{page.label}</span>
                        {page.badge && (
                          <Badge variant="secondary" className="ml-2 text-xs">
                            {page.badge}
                          </Badge>
                        )}
                      </TabsTrigger>
                    );
                  })}
                </TabsList>
              </div>
            </CardHeader>

            {/* Tab Content */}
            {filteredSettings.map((page) => {
              const Component = page.component;
              const Icon = page.icon;
              
              return (
                <TabsContent key={page.id} value={page.id} className="m-0">
                  <div className="p-6 space-y-6">
                    {/* Header da aba com informações */}
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-4">
                          {Icon && (
                            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-lg">
                              <Icon className="h-6 w-6 text-primary-foreground" />
                            </div>
                          )}
                          <div>
                            <h2 className="text-2xl font-bold flex items-center gap-2">
                              {page.label}
                              {page.badge && (
                                <Badge variant="outline" className="font-normal">
                                  {page.badge}
                                </Badge>
                              )}
                            </h2>
                            {page.description && (
                              <p className="text-muted-foreground mt-1">{page.description}</p>
                            )}
                            {page.category && (
                              <div className="flex items-center gap-2 mt-2">
                                <Badge variant="secondary" className="text-xs">
                                  {page.category}
                                </Badge>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <Separator />
                    </div>

                    {/* Conteúdo da configuração */}
                    <Suspense
                      fallback={
                        <div className="flex flex-col items-center justify-center py-24 gap-4">
                          <Loader2 className="h-12 w-12 animate-spin text-primary" />
                          <div className="text-center">
                            <p className="text-sm font-medium">Carregando configuração...</p>
                            <p className="text-xs text-muted-foreground mt-1">{page.label}</p>
                          </div>
                        </div>
                      }
                    >
                      <Component />
                    </Suspense>
                  </div>
                </TabsContent>
              );
            })}
          </Tabs>
        </Card>

        {/* Footer informativo */}
        {!searchTerm && (
          <Card className="border-dashed bg-muted/30">
            <CardContent className="py-6">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Info className="h-5 w-5 text-primary" />
                </div>
                <div className="space-y-2">
                  <h3 className="font-semibold text-sm">Dica de Uso</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    As configurações são organizadas por módulos e categorias. Use a barra de busca acima 
                    para encontrar rapidamente uma configuração específica. Algumas configurações podem 
                    exigir permissões especiais de administrador para serem visualizadas ou editadas.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

export default DynamicSettingsPage;



