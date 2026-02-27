/**
 * SettingsCategory - Componente para agrupar settings por categoria
 * 
 * Renderiza um accordion colaps�vel com as configura��es de uma categoria/m�dulo
 */

import React from 'react';
import { SettingsPageConfig } from '@/core/systems/module-loader';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/core/ui/library/accordion";
import { Badge } from "@/core/ui/library/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Box, Loader2, Package } from 'lucide-react';
import { Suspense } from 'react';
import { getModuleColors, getSourceIcon } from './moduleHelpers';
import { SourceTooltip } from './SourceTooltip';

interface SettingsCategoryProps {
  category: string;
  settings: SettingsPageConfig[];
  defaultOpen?: boolean;
}

/**
 * Componente de categoria de settings
 * 
 * Usa cores e �cones definidos em cada m�dulo
 */
export function SettingsCategory({ category, settings, defaultOpen = false }: SettingsCategoryProps) {
  // Pegar informa��es do primeiro setting para cor da categoria
  const firstSetting = settings[0];
  const isCore = firstSetting?.source?.type === 'core';
  const colors = getModuleColors(firstSetting?.source, category.toLowerCase());
  const SourceIcon = getSourceIcon(firstSetting?.source);

  // Se s� tem uma configura��o, renderizar direto sem tabs
  if (settings.length === 1) {
    const setting = settings[0];
    const Icon = setting.icon;
    const Component = setting.component;
    const settingColors = getModuleColors(setting.source, category.toLowerCase());
    const settingIsCore = setting.source?.type === 'core';

    return (
      <Card className="mb-4">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* �cone de origem do m�dulo */}
              <div className={`p-2 rounded-lg ${settingColors.icon}`}>
                <SourceIcon className="h-5 w-5" />
              </div>
              
              <div>
                <CardTitle className="text-lg flex items-center gap-2">
                  {Icon && <Icon className="h-4 w-4" />}
                  {setting.label}
                  
                  {/* Badge de origem */}
                  {settingIsCore ? (
                    <Badge className={settingColors.badge}>
                      ?? Core
                    </Badge>
                  ) : (
                    <Badge className={settingColors.badge}>
                      ?? M�dulo
                    </Badge>
                  )}
                  
                  {/* Badge de vers�o/status */}
                  {setting.badge && (
                    <Badge variant="outline" className="text-xs">
                      {setting.badge}
                    </Badge>
                  )}
                  
                  {/* Tooltip com informa��es */}
                  <SourceTooltip source={setting.source} />
                </CardTitle>
                
                {setting.description && (
                  <CardDescription className="mt-1">
                    {setting.description}
                  </CardDescription>
                )}
              </div>
            </div>
            
            <Badge variant="outline">{category}</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <Suspense
            fallback={
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground dark:text-muted-foreground/70" />
              </div>
            }
          >
            <Component />
          </Suspense>
        </CardContent>
      </Card>
    );
  }

  // M�ltiplas configura��es - renderizar com tabs
  return (
    <Card className="mb-4">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* �cone de origem */}
            <div className={`p-2 rounded-lg ${colors.icon}`}>
              <SourceIcon className="h-5 w-5" />
            </div>
            
            <div>
              <CardTitle className="text-xl flex items-center gap-2">
                {category}
                
                {/* Badge de origem */}
                {isCore ? (
                  <Badge className={colors.badge}>
                    ?? Core
                  </Badge>
                ) : (
                  <Badge className={colors.badge}>
                    ?? M�dulo
                  </Badge>
                )}
                
                {/* Tooltip com info */}
                <SourceTooltip source={firstSetting?.source} />
              </CardTitle>
              
              <CardDescription>
                {isCore 
                  ? 'Infraestrutura gen�rica e port�vel' 
                  : `Configura��es espec�ficas do m�dulo ${category}`}
              </CardDescription>
            </div>
          </div>
          
          <Badge variant="outline">
            {settings.length} {settings.length === 1 ? 'config' : 'configs'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue={settings[0]?.id} className="w-full">
          <TabsList className="w-full justify-start flex-wrap h-auto">
            {settings.map((setting) => {
              const Icon = setting.icon;
              const settingIsCore = setting.source?.type === 'core';
              
              return (
                <TabsTrigger
                  key={setting.id}
                  value={setting.id}
                  className="flex items-center gap-2"
                >
                  {Icon && <Icon className="h-4 w-4" />}
                  {setting.label}
                  
                  {/* Badge de origem inline */}
                  {settingIsCore && (
                    <Badge variant="secondary" className="text-xs ml-1">
                      Core
                    </Badge>
                  )}
                  
                  {/* Badge de vers�o */}
                  {setting.badge && (
                    <Badge variant="outline" className="text-xs ml-1">
                      {setting.badge}
                    </Badge>
                  )}
                </TabsTrigger>
              );
            })}
          </TabsList>

          {settings.map((setting) => {
            const Component = setting.component;
            return (
              <TabsContent key={setting.id} value={setting.id} className="mt-4">
                {setting.description && (
                  <p className="text-sm text-muted-foreground mb-4">
                    {setting.description}
                  </p>
                )}
                <Suspense
                  fallback={
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground dark:text-muted-foreground/70" />
                    </div>
                  }
                >
                  <Component />
                </Suspense>
              </TabsContent>
            );
          })}
        </Tabs>
      </CardContent>
    </Card>
  );
}

