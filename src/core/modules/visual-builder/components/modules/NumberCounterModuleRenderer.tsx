import React from 'react';
import { BuilderNode } from '../../types';
import { useBuilderStore } from '../../store/useBuilderStore';
import { resolveDesignStyles, resolveStyle } from '../../utils/style-utils';

interface NumberCounterModuleRendererProps {
  node: BuilderNode;
  isActive?: boolean;
}

export const NumberCounterModuleRenderer: React.FC<NumberCounterModuleRendererProps> = ({ node, isActive }) => {
  const settings = node.settings || {};
  const activeViewport = useBuilderStore((state) => state.activeViewport);
  const resolve = (val: unknown, appendPx: boolean = false) => resolveStyle(val, activeViewport, appendPx);

  const designStyles = resolveDesignStyles(settings, activeViewport);
  const number = settings.number || '100';
  const color = resolve(settings.textColor) || '#2ea3f2';

  return (
    <div className={`flex flex-col items-center justify-center p-4 ${isActive ? 'ring-2 ring-blue-500/50' : ''}`} style={designStyles}>
        <span 
            className="text-5xl font-bold leading-tight"
            style={{ color }}
        >
            {number}
        </span>
        <span className="text-sm uppercase tracking-wider font-bold text-gray-500 mt-2">
            {settings.title || 'Counting'}
        </span>
    </div>
  );
};
