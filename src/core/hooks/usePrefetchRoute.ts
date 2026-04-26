/**
 * usePrefetchRoute
 *
 * Dispara prefetch leve do chunk JS de rotas ao passar o mouse / focar no link
 * da sidebar. Não toca em dados (cada módulo gerencia seu próprio cache via
 * React Query); apenas garante que o bundle da rota destino esteja carregado
 * antes do clique, eliminando o "skeleton flash" entre telas.
 *
 * Uso:
 *   const prefetch = usePrefetchRoute();
 *   <Link to="/financeiro" onMouseEnter={() => prefetch('/financeiro')} onFocus={() => prefetch('/financeiro')} />
 */

import { useCallback, useRef } from 'react';

type PrefetchFn = () => Promise<unknown>;

/**
 * Mapa rota → import() dinâmico do módulo.
 * Mantemos apenas as rotas mais pesadas / mais visitadas — adicionar
 * novas é seguro e tem custo zero quando nunca acionadas.
 */
const ROUTE_PREFETCH_MAP: Record<string, PrefetchFn> = {
  '/financeiro': () => import('@/modules/financeiro/contas/config'),
  '/comercial': () => import('@/modules/comercial/crm/nicho/madereira/config'),
  '/comercial/orcamentos': () => import('@/modules/comercial/crm/nicho/madereira/config'),
  '/comercial/indicadores': () => import('@/modules/comercial/crm/nicho/madereira/config'),
  '/marketing': () => import('@/modules/marketing/nicho/madereira/config'),
  '/gestao': () => import('@/modules/gestao/direcionamento/nicho/madereira/config'),
  '/parceiros': () => import('@/modules/gestao/parceiros/nicho/madereira/config'),
  '/integracoes': () => import('@/modules/plataforma/integracoes/nicho/madereira/config'),
  '/sistema': () => import('@/modules/plataforma/sistema/_base/config'),
  '/configuracoes': () => import('@/modules/plataforma/configuracoes/_base/config'),
  '/home': () => import('@/modules/plataforma/home/_base/config'),
};

/**
 * Match por prefixo: /financeiro/extrato → usa /financeiro
 */
function findPrefetch(path: string): PrefetchFn | undefined {
  if (ROUTE_PREFETCH_MAP[path]) return ROUTE_PREFETCH_MAP[path];
  const segments = path.split('/').filter(Boolean);
  while (segments.length > 0) {
    const key = '/' + segments.join('/');
    if (ROUTE_PREFETCH_MAP[key]) return ROUTE_PREFETCH_MAP[key];
    segments.pop();
  }
  return undefined;
}

export function usePrefetchRoute() {
  // Memoiza rotas já carregadas para evitar re-imports
  const loadedRef = useRef<Set<string>>(new Set());

  return useCallback((path: string) => {
    if (!path || loadedRef.current.has(path)) return;
    const fn = findPrefetch(path);
    if (!fn) return;
    loadedRef.current.add(path);
    // Execução fire-and-forget; erros silenciosos (não bloqueia UX)
    fn().catch(() => {
      loadedRef.current.delete(path);
    });
  }, []);
}
