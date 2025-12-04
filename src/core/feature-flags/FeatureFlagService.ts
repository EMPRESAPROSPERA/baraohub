import { BusinessType, FeatureFlag } from './types';
import { FEATURE_FLAGS } from './flags.config';

class FeatureFlagService {
  private static instance: FeatureFlagService;
  private currentBusinessType: BusinessType = BusinessType.HYBRID;
  private enabledFlags = new Set<string>();

  private constructor() {
    this.loadFromStorage();
  }

  static getInstance(): FeatureFlagService {
    if (!this.instance) {
      this.instance = new FeatureFlagService();
    }
    return this.instance;
  }

  private loadFromStorage() {
    const stored = localStorage.getItem('businessType');
    if (stored && Object.values(BusinessType).includes(stored as BusinessType)) {
      this.currentBusinessType = stored as BusinessType;
    }
    
    // Load enabled flags for current business type
    this.updateEnabledFlags();
  }

  private updateEnabledFlags() {
    this.enabledFlags.clear();
    
    Object.values(FEATURE_FLAGS).forEach(flag => {
      if (flag.businessTypes.includes(this.currentBusinessType) && flag.enabled) {
        this.enabledFlags.add(flag.id);
      }
    });
  }

  getCurrentBusinessType(): BusinessType {
    return this.currentBusinessType;
  }

  setBusinessType(type: BusinessType): void {
    this.currentBusinessType = type;
    localStorage.setItem('businessType', type);
    this.updateEnabledFlags();
    
    // Emit event for components to react
    window.dispatchEvent(new CustomEvent('businessTypeChanged', {
      detail: { type }
    }));
  }

  isFeatureEnabled(featureId: string): boolean {
    return this.enabledFlags.has(featureId);
  }

  getAvailableFeatures(): FeatureFlag[] {
    return Object.values(FEATURE_FLAGS).filter(f =>
      f.businessTypes.includes(this.currentBusinessType)
    );
  }

  getAllFeatures(): FeatureFlag[] {
    return Object.values(FEATURE_FLAGS);
  }
}

export const featureFlagService = FeatureFlagService.getInstance();
