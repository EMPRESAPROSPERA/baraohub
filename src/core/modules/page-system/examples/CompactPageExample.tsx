/**
 * CompactPage Example
 * Demonstra o uso do CompactPage e variant="compact"
 */

import React from 'react';
import { CompactPage, StandardPage } from '@/core/modules/page-system';
import { Button } from "@/core/ui/library/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Plus, RefreshCw, Save } from 'lucide-react';
import { COMPACT_STYLES } from '@/core/ui/design-tokens';

/**
 * Exemplo 1: Usando CompactPage diretamente
 */
export const CompactPageDirectExample = () => {
  return (
    <CompactPage
      header={{
        title: "Configurações do Sistema",
        subtitle: "Gerencie todas as configurações em um só lugar",
        actions: (
          <div className="flex gap-2">
            <Button className={COMPACT_STYLES.button.modern}>
              <Save className={COMPACT_STYLES.button.icon} />
              Salvar
            </Button>
            <Button variant="outline" size="sm">
              <RefreshCw className="h-3 w-3 mr-1.5" />
              Atualizar
            </Button>
          </div>
        ),
        badge: <Badge variant="secondary">12 itens</Badge>
      }}
    >
      <div className="space-y-4">
        <Card className={COMPACT_STYLES.card.container}>
          <CardHeader className={COMPACT_STYLES.card.header}>
            <CardTitle className={COMPACT_STYLES.card.title}>
              Configuração 1
            </CardTitle>
            <Badge className={COMPACT_STYLES.card.badge}>Ativo</Badge>
          </CardHeader>
          <CardContent className={COMPACT_STYLES.card.content}>
            <p className="text-sm text-muted-foreground">
              Conteúdo do card otimizado
            </p>
          </CardContent>
        </Card>
        
        <Card className={COMPACT_STYLES.card.container}>
          <CardHeader className={COMPACT_STYLES.card.header}>
            <CardTitle className={COMPACT_STYLES.card.title}>
              Configuração 2
            </CardTitle>
          </CardHeader>
          <CardContent className={COMPACT_STYLES.card.content}>
            <p className="text-sm text-muted-foreground">
              Mais conteúdo compacto
            </p>
          </CardContent>
        </Card>
      </div>
    </CompactPage>
  );
};

/**
 * Exemplo 2: Usando StandardPage com variant="compact"
 */
export const StandardPageCompactExample = () => {
  return (
    <StandardPage
      variant="compact"
      header={{
        title: "Dashboard Compacto",
        description: "Visualize todos seus dados de forma otimizada",
        actions: (
          <Button>
            <Plus className="h-3.5 w-3.5 mr-2" />
            Novo Item
          </Button>
        )
      }}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <Card key={i} className={COMPACT_STYLES.card.container}>
            <CardHeader className={COMPACT_STYLES.card.header}>
              <CardTitle className={COMPACT_STYLES.card.title}>
                Card {i}
              </CardTitle>
              <Badge className={COMPACT_STYLES.card.badge}>{i * 10}</Badge>
            </CardHeader>
            <CardContent className={COMPACT_STYLES.card.content}>
              <p className="text-xs text-muted-foreground">
                Conteúdo do card {i}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </StandardPage>
  );
};

/**
 * Exemplo 3: Comparação Compact vs Default
 */
export const ComparisonExample = () => {
  const [isCompact, setIsCompact] = React.useState(true);
  
  return (
    <div className="space-y-4">
      <div className="flex justify-center">
        <Button onClick={() => setIsCompact(!isCompact)}>
          Alternar: {isCompact ? 'Compact' : 'Default'}
        </Button>
      </div>
      
      {isCompact ? (
        <StandardPageCompactExample />
      ) : (
        <StandardPage
          variant="default"
          header={{
            title: "Dashboard Default",
            description: "Mesmos dados, layout padrão"
          }}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardHeader>
                  <CardTitle>Card {i}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p>Conteúdo do card {i}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </StandardPage>
      )}
    </div>
  );
};

export default CompactPageDirectExample;

