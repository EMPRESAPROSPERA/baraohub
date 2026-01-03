import React from 'react';
import { BuilderNode } from '../../types';
import { useBuilderStore } from '../../store/useBuilderStore';
import { resolveStyle, resolveDesignStyles } from '../../utils/style-utils';

interface CountdownTimerModuleRendererProps {
  node: BuilderNode;
  isActive?: boolean;
}

export const CountdownTimerModuleRenderer: React.FC<CountdownTimerModuleRendererProps> = ({ node, isActive }) => {
  const settings = node.settings || {};
  const activeViewport = useBuilderStore((state) => state.activeViewport);
  
  const designStyles = resolveDesignStyles(settings, activeViewport);

  // Mock static time for visual builder to avoid ticking interval complexity in editor
  // In real app, would allow setting a target date.
  const days = '00';
  const hours = '00';
  const minutes = '00';
  const seconds = '00';

  const Box = ({ value, label }: { value: string, label: string }) => (
      <div className="flex flex-col items-center justify-center p-4 min-w-[80px] md:min-w-[100px] border-r last:border-r-0 border-white/20">
          <span className="text-3xl font-bold leading-none">{value}</span>
          <span className="text-xs uppercase tracking-wider mt-1 opacity-80">{label}</span>
      </div>
  );

  return (
    <div 
        className={`w-full overflow-hidden ${isActive ? 'ring-2 ring-blue-500/50' : ''}`}
        style={{
            backgroundColor: settings.backgroundColor || '#2ea3f2',
            color: settings.textColor || '#ffffff',
            borderRadius: '4px',
            ...designStyles
        }}
    >
        <div className="flex flex-col md:flex-row items-center justify-between">
            {settings.title && (
                <div className="p-6 md:pr-0 text-center md:text-left">
                    <h3 className="text-xl font-bold mb-0">{settings.title}</h3>
                </div>
            )}
            <div className="flex bg-black/10 rounded-r">
                <Box value={days} label="Days" />
                <Box value={hours} label="Hrs" />
                <Box value={minutes} label="Min" />
                <Box value={seconds} label="Sec" />
            </div>
        </div>
    </div>
  );
};
