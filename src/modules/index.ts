/**
 * Exportações de Módulos
 * 
 * NOTA: Este arquivo é mantido para compatibilidade.
 * Os módulos são registrados automaticamente via auto-discovery
 * usando busca recursiva de module.config.ts em src/modules/**/
 * 
 * Estrutura hierárquica: Sistema → Área → Módulo
 * - CRM: crm/comercial/, crm/pos-venda/
 * - ERP: erp/financeiro/, erp/producao/, erp/estoque/, erp/logistica/, erp/fornecedores/
 * - HR: hr/rh/
 * - Marketing: marketing/
 * - Gestão: gestao/, gestao/gestao-interna/, gestao/planejamento/
 * - Precificação: precificacao/precificacao-madeiras/, precificacao/precificacao-moveis/
 * - Parcerias: parcerias/parceiros/, parcerias/indicacoes/
 * - Sistema: sistema/dashboard/, sistema/configuracoes/, sistema/, sistema/integracoes/, sistema/relatorios/
 */

// Export do módulo Comercial (supermódulo CRM)
export * as Comercial from './crm/comercial';

// Metadata de tenancy
export * as ModuleTenancyMeta from './_meta/module-tenancy';

// NOTA: WhatsApp Live agora é submódulo de comercial/atendimento/whatsapp-live/
// Não deve ser exportado aqui como módulo raiz
