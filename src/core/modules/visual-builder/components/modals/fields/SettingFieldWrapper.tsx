import React from 'react';

interface SettingFieldWrapperProps {
  label: string;
  children: React.ReactNode;
  className?: string; // Additional classes for the wrapper
}

export const SettingFieldWrapper: React.FC<SettingFieldWrapperProps> = ({ label, children, className = '' }) => {
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <label className="text-[11px] font-bold text-[#8f969c] uppercase tracking-[1px] leading-none font-sans">
        {label}
      </label>
      <div className="w-full">
        {children}
      </div>
    </div>
  );
};
