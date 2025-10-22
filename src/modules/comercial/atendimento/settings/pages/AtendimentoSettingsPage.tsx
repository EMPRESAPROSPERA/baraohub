/**
 * Página de Configurações do Módulo de Atendimento
 */

import React from 'react';
import { EvolutionAPISettings } from '../components';

export function AtendimentoSettingsPage() {
  return (
    <div className="container mx-auto py-6 space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Configurações de Atendimento</h2>
        <p className="text-muted-foreground">
          Gerencie as configurações e integrações do módulo de atendimento
        </p>
      </div>

      <EvolutionAPISettings />
    </div>
  );
}


