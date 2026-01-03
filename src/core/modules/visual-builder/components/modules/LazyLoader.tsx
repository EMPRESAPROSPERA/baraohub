import React from 'react';
import { Loader2 } from 'lucide-react';

interface LazyLoaderProps {
  children: React.ReactNode;
  height?: string | number;
}

export const LazyLoader: React.FC<LazyLoaderProps> = ({ children, height = '100px' }) => {
  return (
    <React.Suspense fallback={
      <div 
        className="w-full flex items-center justify-center bg-gray-50 border border-dashed border-gray-200 rounded animate-pulse"
        style={{ height }}
      >
         <div className="flex flex-col items-center gap-2 text-gray-400">
             <Loader2 size={24} className="animate-spin" />
             <span className="text-xs font-medium uppercase tracking-wider">Loading Module...</span>
         </div>
      </div>
    }>
      {children}
    </React.Suspense>
  );
};
