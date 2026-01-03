import React from 'react';
import { BuilderNode } from '../../types';
import { useBuilderStore } from '../../store/useBuilderStore';
import { resolveStyle, resolveDesignStyles } from '../../utils/style-utils';

interface BarCountersModuleRendererProps {
  node: BuilderNode;
  isActive?: boolean;
}

export const BarCountersModuleRenderer: React.FC<BarCountersModuleRendererProps> = ({ node, isActive }) => {
  const settings = node.settings || {};
  const activeViewport = useBuilderStore((state) => state.activeViewport);
  const resolve = (val: any, appendPx: boolean = false) => resolveStyle(val, activeViewport, appendPx);

  const items = settings.items || [
      { id: '1', title: 'Design', percent: 90 },
      { id: '2', title: 'Development', percent: 80 },
      { id: '3', title: 'Marketing', percent: 70 },
  ];

  const designStyles = resolveDesignStyles(settings, activeViewport);

  return (
    <div className={`w-full ${isActive ? 'ring-2 ring-blue-500/50' : ''}`} style={designStyles}>
        <div className="flex flex-col gap-4">
            {items.map((item: any) => (
                <div key={item.id} className="w-full">
                    <div className="flex justify-between mb-1">
                        <span className="text-sm font-bold text-[#666]">{item.title}</span>
                        <span className="text-sm font-bold text-[#666]">{item.percent}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2.5">
                        <div 
                           className="h-2.5 rounded-full" 
                           style={{ 
                               width: `${item.percent}%`,
                               backgroundColor: resolve(settings.barColor) || '#2ea3f2'
                           }}
                        ></div>
                    </div>
                </div>
            ))}
        </div>
    </div>
  );
};
