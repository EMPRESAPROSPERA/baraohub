/**
 * Página de Configurações do CRM
 * 
 * Gerencia funis de vendas e configurações do módulo CRM
 */

import React from 'react';
import { FunnelManagementTabs } from '../components/settings/FunnelManagementTabs';

export default function CRMSettings() {
  return (
    <div className="h-[calc(100vh-6rem)] bg-gradient-to-br from-muted/30 dark:from-muted/20 via-background dark:via-background to-muted/30 dark:to-muted/20 mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-border/60 dark:border-border/40">
      {/* Header com design moderno */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-border/60 dark:border-border/40 bg-gradient-to-r from-accent/20 dark:from-accent/10 via-background dark:via-background to-accent/20 dark:to-accent/10">
        <div>
          <h1 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            CRM Settings
          </h1>
          <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
            Gerencie seus funis de vendas e configurações do CRM
          </p>
        </div>
      </div>
      
      {/* Content */}
      <div className="flex-1 min-h-0 bg-card/50 dark:bg-card/30">
        <FunnelManagementTabs />
      </div>
    </div>
  );
}

