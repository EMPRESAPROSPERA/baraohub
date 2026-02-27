import { useEffect, useState } from 'react';
import { BusinessType } from '../types';
import { featureFlagService } from '../FeatureFlagService';

export function useBusinessType() {
  const [businessType, setBusinessType] = useState<BusinessType>(
    featureFlagService.getCurrentBusinessType()
  );

  useEffect(() => {
    const handleChange = (e: CustomEvent) => {
      setBusinessType(e.detail.type);
    };

    window.addEventListener('businessTypeChanged', handleChange as EventListener);
    return () => window.removeEventListener('businessTypeChanged', handleChange as EventListener);
  }, []);

  const setType = (type: BusinessType) => {
    featureFlagService.setBusinessType(type);
  };

  return {
    businessType,
    setBusinessType: setType,
    isLumber: businessType === BusinessType.LUMBER || businessType === BusinessType.HYBRID,
    isBrokerage: businessType === BusinessType.BROKERAGE || businessType === BusinessType.HYBRID,
    isHybrid: businessType === BusinessType.HYBRID
  };
}
