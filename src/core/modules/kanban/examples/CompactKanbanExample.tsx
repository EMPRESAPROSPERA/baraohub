/**
 * CompactKanban Example
 * Demonstra o uso do KANBAN_COMPACT_CONFIG e COMPACT_KANBAN_CLASSES
 */

import React from 'react';
import { KanbanBoard } from '../components/KanbanBoard';
import { COMPACT_KANBAN_CLASSES, KANBAN_COMPACT_CONFIG } from '../config/compact-preset';
import { createKanbanConfig } from '../utils/config';
import type { KanbanColumn, KanbanItem } from '../types';
import { Button } from "@/core/ui/library/button";

/**
 * Exemplo 1: Kanban Compacto com Preset
 */
export const CompactKanbanPresetExample = () => {
  const columns: KanbanColumn[] = [
    { id: 'todo', name: 'To Do', color: '#3B82F6', position: 0 },
    { id: 'in-progress', name: 'In Progress', color: '#F59E0B', position: 1 },
    { id: 'review', name: 'Review', color: '#8B5CF6', position: 2 },
    { id: 'done', name: 'Done', color: '#10B981', position: 3 }
  ];

  const items: KanbanItem[] = [
    {
      id: '1',
      title: 'Implementar feature X',
      description: 'Descri��o detalhada',
      stage: 'todo',
      value: 1500,
      priority: 'high',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: '2',
      title: 'Corrigir bug Y',
      description: 'Bug cr�tico no sistema',
      stage: 'in-progress',
      value: 800,
      priority: 'high', // Alterado de 'urgent' para 'high'
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: '3',
      title: 'Review PR #123',
      description: 'Code review pendente',
      stage: 'review',
      value: 500,
      priority: 'medium',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  ];

  const config = createKanbanConfig({
    ...KANBAN_COMPACT_CONFIG,
    onItemClick: (item) => console.log('Item clicado:', item),
    onItemCreate: (columnId, columnName) => console.log('Criar item em:', columnName),
    onItemDelete: (itemId) => console.log('Deletar item:', itemId),
    onColumnReorder: (columns) => console.log('Colunas reordenadas:', columns),
  });

  return (
    <div className="h-[calc(100vh-6rem)] bg-gradient-to-br from-muted/30 dark:from-muted/20 via-background dark:via-background to-muted/30 dark:to-muted/20 mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-border/60 dark:border-border/40">
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-border/60 dark:border-border/40 bg-gradient-to-r from-accent/20 dark:from-accent/10 via-background dark:via-background to-accent/20 dark:to-accent/10">
        <h1 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
          Kanban Compacto - Exemplo
        </h1>
        <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
          Demonstra��o do preset compacto com design moderno
        </p>
      </div>
      
      {/* Content */}
      <div className="flex-1 min-h-0 bg-card/50 dark:bg-card/30 p-4">
        <KanbanBoard
          columns={columns}
          items={items}
          config={config}
          className="h-full"
        />
      </div>
    </div>
  );
};

/**
 * Exemplo 2: Usando COMPACT_KANBAN_CLASSES diretamente
 */
export const CompactKanbanClassesExample = () => {
  return (
    <div className="space-y-4">
      {/* Header customizado com classes compactas */}
      <div className={COMPACT_KANBAN_CLASSES.header}>
        <div className={COMPACT_KANBAN_CLASSES.headerInner}>
          <div className={COMPACT_KANBAN_CLASSES.label}>
            <div className={COMPACT_KANBAN_CLASSES.labelDot} />
            <span className={COMPACT_KANBAN_CLASSES.labelText}>
              Funil Ativo
            </span>
          </div>
        </div>
      </div>
      
      {/* Demonstra��o de outras classes */}
      <div className="grid grid-cols-3 gap-3">
        {['Column 1', 'Column 2', 'Column 3'].map((title, i) => (
          <div key={i} className={COMPACT_KANBAN_CLASSES.columnCard}>
            <div className={COMPACT_KANBAN_CLASSES.columnHeader}>
              <h3 className={COMPACT_KANBAN_CLASSES.columnTitle}>
                {title}
              </h3>
              <span className={COMPACT_KANBAN_CLASSES.columnBadge}>
                5
              </span>
            </div>
            <div className={COMPACT_KANBAN_CLASSES.columnContent}>
              <p className="text-xs text-muted-foreground">
                Cards aqui...
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/**
 * Exemplo 3: Compara��o Compact vs Default
 */
export const KanbanComparisonExample = () => {
  const [preset, setPreset] = React.useState<'compact' | 'default'>('compact');
  
  const columns: KanbanColumn[] = [
    { id: 'col1', name: 'Column 1', color: '#3B82F6', position: 0 },
    { id: 'col2', name: 'Column 2', color: '#10B981', position: 1 }
  ];

  const items: KanbanItem[] = [
    {
      id: '1',
      title: 'Task 1',
      stage: 'col1',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  ];

  const compactConfig = createKanbanConfig(KANBAN_COMPACT_CONFIG);
  const defaultConfig = createKanbanConfig({ height: '600px' });

  return (
    <div className="space-y-4">
      <div className="flex justify-center gap-2">
        <Button 
          variant={preset === 'compact' ? 'default' : 'outline'}
          onClick={() => setPreset('compact')}
        >
          Compact (~160px economizados)
        </Button>
        <Button 
          variant={preset === 'default' ? 'default' : 'outline'}
          onClick={() => setPreset('default')}
        >
          Default (padr�o)
        </Button>
      </div>
      
      <KanbanBoard
        columns={columns}
        items={items}
        config={preset === 'compact' ? compactConfig : defaultConfig}
      />
    </div>
  );
};

export default CompactKanbanPresetExample;

