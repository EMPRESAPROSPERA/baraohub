import React from 'react';
import { BuilderNode } from '../../types';
import { useBuilderStore } from '../../store/useBuilderStore';
import { resolveStyle, resolveDesignStyles } from '../../utils/style-utils';

interface MapModuleRendererProps {
  node: BuilderNode;
  isActive?: boolean;
}

export const MapModuleRenderer: React.FC<MapModuleRendererProps> = ({ node, isActive }) => {
  const settings = node.settings || {};
  const activeViewport = useBuilderStore((state) => state.activeViewport);
  
  const designStyles = resolveDesignStyles(settings, activeViewport);

  return (
    <div 
        className={`w-full relative overflow-hidden bg-gray-100 ${isActive ? 'ring-2 ring-blue-500/50' : ''}`}
        style={{
            minHeight: '300px',
            ...designStyles
        }}
    >
        <div className="absolute inset-0 flex items-center justify-center text-gray-400">
            <div className="text-center">
                <p className="font-bold text-lg mb-2">Google Map</p>
                <p className="text-xs">
                    (API Key Required to Render Actual Map)<br/>
                    Center: {settings.center_address || 'New York, USA'}
                </p>
            </div>
        </div>
        {/* Placeholder Grid */}
        <div className="absolute inset-0 opacity-10 pointer-events-none" style={{
            backgroundImage: 'linear-gradient(#000 1px, transparent 1px), linear-gradient(90deg, #000 1px, transparent 1px)',
            backgroundSize: '20px 20px'
        }}></div>
    </div>
  );
};
