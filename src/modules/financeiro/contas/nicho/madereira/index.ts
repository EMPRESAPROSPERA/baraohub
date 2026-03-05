// Re-export all from the current financeiro module (Lumber implementation)
// This maintains backward compatibility while we refactor
export * from '../financeiro';

// Export lumber-specific FinancialModule
export { FinancialModule } from './FinancialModule';
