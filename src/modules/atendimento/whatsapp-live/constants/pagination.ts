/**
 * Constantes para paginação de mensagens
 */

/**
 * Número de mensagens carregadas por página
 * @default 50
 */
export const MESSAGES_PAGE_SIZE = 50;

/**
 * Número de itens extras para virtualização
 * (renderizados fora da viewport)
 * @default 4
 */
export const VIRTUALIZER_OVERSCAN = 4;

/**
 * Altura estimada do separador de dia (em pixels)
 * @default 60
 */
export const DAY_SEPARATOR_HEIGHT = 60;

/**
 * Intervalo de polling para novas mensagens (em ms)
 * quando realtime falha
 * @default 5000 (5 segundos)
 */
export const POLLING_INTERVAL = 5000;

/**
 * Tempo máximo sem mensagens antes de iniciar polling (em ms)
 * @default 10000 (10 segundos)
 */
export const POLLING_THRESHOLD = 10000;

/**
 * TTL do cache de configuração de instância (em ms)
 * @default 300000 (5 minutos)
 */
export const INSTANCE_CONFIG_TTL = 300000;

/**
 * Timeout para auto-scroll após nova mensagem (em ms)
 * @default 100
 */
export const AUTO_SCROLL_DELAY = 100;

/**
 * Diferença de tempo máxima para considerar mensagens duplicadas (em ms)
 * @default 2000 (2 segundos)
 */
export const DUPLICATE_MESSAGE_THRESHOLD = 2000;

/**
 * Intervalo de sincronização automática (em ms)
 * @default 30000 (30 segundos)
 */
export const AUTO_SYNC_INTERVAL = 30000;

