/**
 * Database Installer Types
 */

export interface VerificationResult {
  success: boolean;
  message: string;
  details?: any;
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
