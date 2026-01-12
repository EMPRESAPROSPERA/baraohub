import React from 'react';
import { ModuleProps } from '../../types';

export const DividerModuleRenderer: React.FC<ModuleProps> = ({ node, isActive }) => {
  const content = node?.settings || {};
  const style = content.style || {};
  const {
      color = '#e5e7eb',
      dividerStyle = 'solid', // solid, dashed, dotted, double
      weight = '1px',
      width = '100%',
      position = 'top', // top, center, bottom for vertical alignment if we add height later
      alignment = 'center' // left, center, right
  } = content;

  // Wrapper for alignment
  const wrapperStyle: React.CSSProperties = {
      ...style,
      display: 'flex',
      justifyContent: alignment === 'left' ? 'flex-start' : alignment === 'right' ? 'flex-end' : 'center',
      width: '100%',
      padding: '20px 0', // Default padding
  };

  const lineStyle: React.CSSProperties = {
      width: width,
      borderTopWidth: weight,
      borderTopStyle: dividerStyle,
      borderTopColor: color,
      height: 0,
  };

  return (
    <div style={wrapperStyle} className="divider-module">
       <div style={lineStyle} />
    </div>
  );
};
