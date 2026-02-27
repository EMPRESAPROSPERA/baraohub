import React from 'react';
import { BuilderNode } from '../../types';
import { useBuilderStore } from '../../store/useBuilderStore';
import { resolveDesignStyles, resolveStyle } from '../../utils/style-utils';

interface CircleCounterModuleRendererProps {
  node: BuilderNode;
  isActive?: boolean;
}

export const CircleCounterModuleRenderer: React.FC<CircleCounterModuleRendererProps> = ({ node, isActive }) => {
  const settings = node.settings || {};
  const activeViewport = useBuilderStore((state) => state.activeViewport);
  const resolve = (val: unknown, appendPx: boolean = false) => resolveStyle(val, activeViewport, appendPx);

  const percent = parseInt(settings.percent || '75', 10);
  const radius = 60;
  const stroke = 8;
  const normalizedRadius = radius - stroke * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (percent / 100) * circumference;

  const designStyles = resolveDesignStyles(settings, activeViewport);
  const color = resolve(settings.circleColor) || '#2ea3f2';

  return (
    <div className={`flex flex-col items-center justify-center ${isActive ? 'ring-2 ring-blue-500/50' : ''}`} style={designStyles}>
        <div className="relative flex items-center justify-center">
            <svg
                height={radius * 2}
                width={radius * 2}
                className="transform -rotate-90"
            >
                <circle
                    stroke="#e5e7eb"
                    strokeWidth={stroke}
                    fill="transparent"
                    r={normalizedRadius}
                    cx={radius}
                    cy={radius}
                />
                <circle
                    stroke={color}
                    strokeWidth={stroke}
                    strokeDasharray={circumference + ' ' + circumference}
                    style={{ strokeDashoffset }}
                    strokeLinecap="round"
                    fill="transparent"
                    r={normalizedRadius}
                    cx={radius}
                    cy={radius}
                />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-2xl font-bold text-[#333]">{percent}%</span>
            </div>
        </div>
        <h4 className="mt-4 text-lg font-bold text-[#333]">{settings.title || 'Circle Counter'}</h4>
    </div>
  );
};
