import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Building2 } from 'lucide-react';
import { AvailableFunnel } from '@/modules/comercial/crm/hooks/useAvailableFunnels';

interface FunnelTypeIndicatorProps {
  funnel: AvailableFunnel;
  className?: string;
}

export const FunnelTypeIndicator = ({ funnel, className = "" }: FunnelTypeIndicatorProps) => {
  return (
    <Badge variant="default" className={`text-xs bg-primary/10 text-primary ${className}`}>
      <Building2 className="h-3 w-3 mr-1" />
      Corporativo
    </Badge>
  );
};