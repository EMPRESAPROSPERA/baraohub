import React from 'react';
import { ModuleProps } from '../../types';
import * as Icons from 'lucide-react';
import { LucideIcon } from 'lucide-react';

export const IconModuleRenderer: React.FC<ModuleProps> = ({ node, isActive }) => {
  const content = node?.settings || {};
  const style = content.style || {};
  const {
      icon = 'Star',
      color = '#7c3aed', // Purple as default
      size = '48px',
      url,
      circle = false,
      circleColor = '#e5e7eb',
      alignment = 'center'
  } = content;

  // Dinamically load icon from Lucide
  const IconComponent = (Icons as any)[icon] as LucideIcon;

  if (!IconComponent) {
      return <div className="text-red-500 text-sm">Icon not found: {icon}</div>;
  }

  const containerStyle: React.CSSProperties = {
      ...style,
      display: 'flex',
      justifyContent: alignment === 'left' ? 'flex-start' : alignment === 'right' ? 'flex-end' : 'center',
      width: '100%'
  };

  const iconWrapperStyle: React.CSSProperties = {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      width: circle ? `calc(${size} * 2)` : 'auto',
      height: circle ? `calc(${size} * 2)` : 'auto',
      borderRadius: circle ? '50%' : '0',
      backgroundColor: circle ? circleColor : 'transparent',
      transition: 'all 0.3s ease',
      cursor: url ? 'pointer' : 'default',
  };

  return (
    <div style={containerStyle} className="icon-module">
        <div style={iconWrapperStyle} className="hover:opacity-80">
            <IconComponent 
                size={typeof size === 'string' ? parseFloat(size) : size} 
                color={color} 
            />
        </div>
    </div>
  );
};
