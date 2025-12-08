// Re-export all from the current financeiro module (base implementation)
export * from '../financeiro';

// Add broker-specific exports
export { CommissionRulesManager } from './components/CommissionRulesManager';
export { FinancialModule } from './FinancialModule';
