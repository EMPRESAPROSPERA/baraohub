import React from 'react';
import { BuilderNode } from '../../types';
import { useBuilderStore } from '../../store/useBuilderStore';
import { resolveDesignStyles, resolveStyle } from '../../utils/style-utils';

interface PortfolioModuleRendererProps {
  node: BuilderNode;
  isActive?: boolean;
}

export const PortfolioModuleRenderer: React.FC<PortfolioModuleRendererProps> = ({ node, isActive }) => {
  const settings = node.settings || {};
  const activeViewport = useBuilderStore((state) => state.activeViewport);
  const resolve = (val: unknown, appendPx: boolean = false) => resolveStyle(val, activeViewport, appendPx);

  const designStyles = resolveDesignStyles(settings, activeViewport);
  
  // Mock Portfolio items
  const projects = [1, 2, 3, 4, 5, 6];

  return (
    <div className={`w-full ${isActive ? 'ring-2 ring-blue-500/50' : ''}`} style={designStyles}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {projects.map(id => (
                <div key={id} className="group relative aspect-square bg-gray-200 overflow-hidden cursor-pointer">
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 bg-black/60">
                        <div className="text-center transform translate-y-4 group-hover:translate-y-0 transition-transform duration-300">
                            <h4 className="text-white font-bold text-lg">Project Title</h4>
                            <span className="text-gray-300 text-sm">Category</span>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    </div>
  );
};
