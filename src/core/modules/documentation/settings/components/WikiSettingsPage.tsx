/**
 * WikiSettingsPage - Configurações da Wiki
 * Versão simplificada para debug
 */

import React from 'react';

function WikiSettingsPage() {
  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold mb-4">Configurações da Documentação</h2>
      <p className="text-sm text-muted-foreground mb-6">
        Gerencie a indexação e configurações da Wiki
      </p>
      
      <div className="p-4 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg">
        <p className="text-sm">
          ✅ Módulo de Documentação carregado com sucesso!
        </p>
        <p className="text-xs text-muted-foreground mt-2">
          Esta é uma versão simplificada temporária para debug.
        </p>
      </div>
    </div>
  );
}

export { WikiSettingsPage };
export default WikiSettingsPage;

