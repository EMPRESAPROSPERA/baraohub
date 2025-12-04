export enum BusinessType {
  LUMBER = 'lumber',
  BROKERAGE = 'brokerage',
  HYBRID = 'hybrid'
}

export interface FeatureFlag {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  businessTypes: BusinessType[];
  category: 'core' | 'lumber' | 'brokerage';
  requiredModules?: string[];
}

export interface FeatureFlagConfig {
  [key: string]: FeatureFlag;
}
