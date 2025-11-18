/**
 * Notification Badge
 * 
 * Badge de notificações não lidas
 */

import React from 'react';
import { Badge } from "@/core/ui/library/badge";

interface NotificationBadgeProps {
  count: number;
}

export function NotificationBadge({ count }: NotificationBadgeProps) {
  if (count === 0) return null;

  return (
    <Badge className="absolute -top-2 -right-2 min-w-[20px] h-[20px] px-1.5 flex items-center justify-center bg-red-500 dark:bg-red-600 text-white dark:text-white border-2 border-background animate-pulse text-[11px] font-bold leading-none rounded-full">
      {count > 9 ? '9+' : count}
    </Badge>
  );
}




















