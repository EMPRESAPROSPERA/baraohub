import React from 'react';
import { BuilderNode } from '../../types';
import { useBuilderStore } from '../../store/useBuilderStore';
import { resolveDesignStyles, resolveStyle } from '../../utils/style-utils';
import { Search } from 'lucide-react';

interface SearchModuleRendererProps {
  node: BuilderNode;
  isActive?: boolean;
}

export const SearchModuleRenderer: React.FC<SearchModuleRendererProps> = ({ node, isActive }) => {
  const settings = node.settings || {};
  const activeViewport = useBuilderStore((state) => state.activeViewport);
  const resolve = (val: unknown, appendPx: boolean = false) => resolveStyle(val, activeViewport, appendPx);

  const designStyles = resolveDesignStyles(settings, activeViewport);

  return (
    <div className={`w-full ${isActive ? 'ring-2 ring-blue-500/50' : ''}`} style={designStyles}>
        <div className="relative">
            <input 
                type="text" 
                placeholder={settings.placeholder || 'Search...'}
                className="w-full p-4 pr-12 bg-white border border-gray-200 rounded-sm focus:border-[#2ea3f2] outline-none transition-colors"
                readOnly // Read only in builder
            />
            <button className="absolute right-0 top-0 bottom-0 px-4 text-white bg-[#2ea3f2] hover:bg-[#258bcf] transition-colors rounded-r-sm">
                <Search size={20} />
            </button>
        </div>
    </div>
  );
};
