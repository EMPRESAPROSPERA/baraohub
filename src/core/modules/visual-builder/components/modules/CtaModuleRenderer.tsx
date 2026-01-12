import React from 'react';
import { ModuleProps } from '../../types';
import { RichTextEditor } from '../shared/RichTextEditor';

export const CtaModuleRenderer: React.FC<ModuleProps> = ({ node, isActive }) => {
  const content = node?.settings || {};
  const style = content.style || {};
  const {
      title = 'Your Title Here',
      body = 'Your content goes here. Edit this text.',
      buttonText = 'Click Me',
      buttonUrl = '#',
      useBackground = true,
      backgroundColor = '#7c3aed', // Primary purple
      textColor = '#ffffff'
  } = content;

  const containerStyle: React.CSSProperties = {
      ...style,
      backgroundColor: useBackground ? backgroundColor : 'transparent',
      color: textColor,
      padding: '40px',
      borderRadius: '8px',
      textAlign: 'center',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '20px'
  };

  const buttonStyle: React.CSSProperties = {
      display: 'inline-block',
      padding: '12px 24px',
      backgroundColor: useBackground ? '#ffffff' : backgroundColor,
      color: useBackground ? backgroundColor : '#ffffff',
      fontWeight: 'bold',
      borderRadius: '30px',
      textDecoration: 'none',
      transition: 'transform 0.2s',
      border: `2px solid ${useBackground ? '#ffffff' : backgroundColor}`
  };

  return (
    <div style={containerStyle} className="cta-module shadow-md">
        <h2 className="text-3xl font-bold mb-2">{title}</h2>
        <div className="prose max-w-none mb-4" style={{ color: textColor }}>
            {/* Simple render - In a real scenario we might render HTML */}
            {body}
        </div>
        <a 
            href={buttonUrl} 
            style={buttonStyle} 
            className="hover:scale-105 active:scale-95"
            onClick={(e) => isActive && e.preventDefault()} // Prevent nav in builder
        >
            {buttonText}
        </a>
    </div>
  );
};
