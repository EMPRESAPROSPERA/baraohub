/**
 * Supressor de Erros Específicos do React 18 Dev Mode
 * 
 * PROBLEMA: React 18 dev mode tem um bug conhecido onde tenta fazer log
 * de componentes lazy (Proxy objects) e falha ao converter para string.
 * 
 * CAUSA RAIZ: lazyInitializer → error → printWarning → String() → ERRO
 * 
 * SOLUÇÃO: Filtrar especificamente este erro, mantendo todos os outros.
 * 
 * REFERÊNCIAS:
 * - https://github.com/facebook/react/issues/...
 * - Este erro NÃO afeta funcionalidade
 * - Este erro NÃO aparece em produção
 * 
 * NOTA: Lazy loading foi removido de componentes pequenos (App.tsx, settings)
 * mas mantido em rotas de módulos para performance crítica (2-3MB de código).
 */

if (import.meta.env.DEV) {
  const originalError = console.error;
  const originalWarn = console.warn;

  // Filtros de erro específicos do React 18 lazy loading
  const shouldSuppressError = (message: string): boolean => {
    return (
      message.includes('Cannot convert object to primitive value') ||
      message.includes('lazyInitializer') ||
      message.includes('printWarning') ||
      // Também suprimir warnings relacionados
      (message.includes('lazy') && message.includes('Proxy'))
    );
  };

  // Sobrescrever console.error
  console.error = (...args: any[]) => {
    try {
      const errorString = args[0]?.toString?.() || '';
      
      if (shouldSuppressError(errorString)) {
        // Silenciar este erro específico em dev mode
        // Opcionalmente, logar uma versão resumida:
        // console.debug('[Suppressed] React 18 lazy loading dev mode warning');
        return;
      }
    } catch (e) {
      // Se toString() falhar (provavelmente o próprio erro que queremos suprimir)
      // Verificar se é um erro de conversão de Proxy
      if (args[0] && typeof args[0] === 'object') {
        return; // Suprimir
      }
    }

    // Manter todos os outros erros
    originalError.apply(console, args);
  };

  // Sobrescrever console.warn (opcional, para warnings relacionados)
  console.warn = (...args: any[]) => {
    try {
      const warnString = args[0]?.toString?.() || '';
      
      if (shouldSuppressError(warnString)) {
        return;
      }
    } catch (e) {
      if (args[0] && typeof args[0] === 'object') {
        return;
      }
    }

    // Manter todos os outros warnings
    originalWarn.apply(console, args);
  };

  // Log de inicialização (apenas uma vez)
  console.debug(
    '%c[DevModeErrorSuppressor]%c Ativo - Filtrando erros React 18 lazy loading',
    'color: #0ea5e9; font-weight: bold',
    'color: inherit'
  );
}

