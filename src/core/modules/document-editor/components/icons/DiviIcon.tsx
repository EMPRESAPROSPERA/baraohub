import React from 'react';
import { LucideIcon } from 'lucide-react';

interface DiviIconProps {
  icon: LucideIcon;
  size?: number;
  color?: string;
  className?: string;
}

/**
 * DiviIcon - Wrapper component for icons with Divi 5 styling
 * 
 * Applies consistent Divi icon styling:
 * - Default size: 20px (Divi standard)
 * - Default color: #6C7781 (Divi tertiary text)
 * - Hover color: #1D2327 (Divi primary text)
 */
export const DiviIcon: React.FC<DiviIconProps> = ({ 
  icon: Icon, 
  size = 20, 
  color,
  className = '' 
}) => {
  const defaultColor = color || '#6C7781';
  
  return (
    <Icon 
      size={size} 
      color={defaultColor}
      className={`transition-colors hover:text-[#1D2327] ${className}`}
      strokeWidth={1.5}
    />
  );
};

// Re-export commonly used icons with Divi styling
export { DiviIcon as default };
