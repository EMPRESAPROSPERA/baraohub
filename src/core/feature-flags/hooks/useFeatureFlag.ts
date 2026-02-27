import { useEffect, useState } from 'react';
import { featureFlagService } from '../FeatureFlagService';

export function useFeatureFlag(featureId: string): boolean {
  const [enabled, setEnabled] = useState(
    featureFlagService.isFeatureEnabled(featureId)
  );

  useEffect(() => {
    const handleChange = () => {
      setEnabled(featureFlagService.isFeatureEnabled(featureId));
    };

    window.addEventListener('businessTypeChanged', handleChange);
    return () => window.removeEventListener('businessTypeChanged', handleChange);
  }, [featureId]);

  return enabled;
}
