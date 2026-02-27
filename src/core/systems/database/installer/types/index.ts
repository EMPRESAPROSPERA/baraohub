/**
 * Database Installer Types
 */

export interface VerificationResult {
  success?: boolean;
  message?: string;
  details?: unknown;
  // Campos detalhados opcionais para o painel
  isInstalled?: boolean;
  tablesFound?: string[];
  tablesMissing?: string[];
  rlsStatus?: { rlsEnabled: string[]; rlsDisabled: string[] };
  functionsStatus?: { functionsFound: string[]; functionsMissing: string[] };
  typesStatus?: { typesFound: string[]; typesMissing: string[] };
  indexesStatus?: { indexesFound: Array<string | { table: string; name: string }>; indexesMissing: Array<string | { table: string; name: string }>; };
  triggersStatus?: { triggersFound: Array<string | { table: string; name: string }>; triggersMissing: Array<string | { table: string; name: string }> };
  policiesStatus?: { policiesFound: Array<string | { table: string; policy: string }>; policiesMissing: Array<string | { table: string; expected: string }> };
}

export interface TableVerification {
  tableName: string;
  exists: boolean;
  error?: string;
}

export interface InstallationStep {
  id: string;
  name: string;
  status: 'pending' | 'running' | 'success' | 'error';
  message?: string;
}
