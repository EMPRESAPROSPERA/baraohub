/**
 * Marketing Module - Components
 * Exporta todos os components do módulo de marketing
 */

// Componentes da subpasta marketing
export { MarketingCampaignsManager } from './marketing/MarketingCampaignsManager';
export { CampaignSyncPanel } from './marketing/CampaignSyncPanel';
export { AdvancedAnalytics } from './marketing/AdvancedAnalytics';
export { CreativeManager } from './marketing/CreativeManager';
export { ApiCredentialsDialog } from './marketing/ApiCredentialsDialog';
export { MarketingPermissionGuard } from './marketing/MarketingPermissionGuard';
export { CampaignList } from './marketing/CampaignList';
export { CampaignMetrics } from './marketing/CampaignMetrics';
export { CampaignAnalytics } from './marketing/CampaignAnalytics';

// Componentes movidos de src/components/marketing/
export { default as MarketingDashboard } from './MarketingDashboard';
export { default as AICopywriter } from './AICopywriter';
export { default as AICreatives } from './AICreatives';
export { default as ContentMiningAI } from './ContentMiningAI';
export { default as CreativeEditor } from './CreativeEditor';
export { default as LeadsManager } from './LeadsManager';
export { default as LiveCampaigns } from './LiveCampaigns';
export { MarketingLoadingSkeleton, FormLoadingSkeleton, ListLoadingSkeleton } from './LoadingFallback';
export { default as MarketingKPIs } from './MarketingKPIs';
export { default as MktPlanner } from './MktPlanner';
export { default as PostCalendar } from './PostCalendar';
export { default as TrackingDashboard } from './TrackingDashboard';
export { default as TrackingSettings } from './TrackingSettings';
export { default as AdsIntegrationManager } from './AdsIntegrationManager';

// Re-exportar componentes compartilhados
export * from './shared';

