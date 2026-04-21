/**
 * useModulesReady
 *
 * Sinaliza quando o sistema de módulos terminou seu primeiro ciclo de
 * registro/inicialização. Usado para gatear o <Routes> dinâmico e evitar
 * o "flash 404" em rotas que ainda não foram registradas no momento do
 * primeiro render (race condition entre bootstrap assíncrono e router).
 *
 * Estratégia:
 *  - Se já existem módulos no registry no momento do mount -> ready imediato.
 *  - Caso contrário, escuta os eventos `modulesRegistered` / `modulesInitialized`.
 *  - Fallback de segurança: marca ready após `MAX_WAIT_MS` para nunca travar
 *    a UI caso nenhum evento seja disparado (ex.: nicho sem módulos dinâmicos).
 */
import { useEffect, useState } from 'react';
import { getModules } from '../moduleLoader';

const MAX_WAIT_MS = 1500;

export function useModulesReady(): boolean {
  const [ready, setReady] = useState<boolean>(() => getModules().length > 0);

  useEffect(() => {
    if (ready) return;

    const markReady = () => setReady(true);

    window.addEventListener('modulesRegistered', markReady);
    window.addEventListener('modulesInitialized', markReady);

    const timeoutId = window.setTimeout(markReady, MAX_WAIT_MS);

    return () => {
      window.removeEventListener('modulesRegistered', markReady);
      window.removeEventListener('modulesInitialized', markReady);
      window.clearTimeout(timeoutId);
    };
  }, [ready]);

  return ready;
}
