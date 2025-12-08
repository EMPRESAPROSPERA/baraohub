
import React from 'react';
import { Badge } from "@/core/ui/library/badge";
import { getWorkflowStatusConfig, WorkflowStatus } from '../../utils/workflowStatusUtils';

interface WorkflowStatusBadgeProps {
  status: WorkflowStatus;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
}

export function WorkflowStatusBadge({ 
  status, 
  size = 'md', 
  showIcon = true 
}: WorkflowStatusBadgeProps) {
  const config = getWorkflowStatusConfig(status);
  const Icon = config.icon;
  
  const sizeClasses = {
    sm: 'text-xs gap-1',
    md: 'text-sm gap-1.5',
    lg: 'text-base gap-2'
  };
  
  const iconSizes = {
    sm: 'h-3 w-3',
    md: 'h-4 w-4',
    lg: 'h-5 w-5'
  };

  return (
    <Badge 
      variant={config.variant} 
      className={`${sizeClasses[size]} ${config.color} ${config.bgColor} border-0`}
    >
      {showIcon && <Icon className={iconSizes[size]} />}
      {config.label}
    </Badge>
  );
}
