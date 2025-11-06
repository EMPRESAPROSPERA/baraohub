import React, { memo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Skeleton } from "@/core/ui/library/skeleton";

interface SkeletonCardProps {
  title?: string;
  showContent?: boolean;
  className?: string;
}

export const SkeletonCard = memo(({ 
  title, 
  showContent = true, 
  className = '' 
}: SkeletonCardProps) => {
  return (
    <Card className={`${className}`}>
      {title && (
        <CardHeader>
          <CardTitle>
            <Skeleton className="h-6 w-32" />
          </CardTitle>
        </CardHeader>
      )}
      {showContent && (
        <CardContent className="space-y-3">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </CardContent>
      )}
    </Card>
  );
});