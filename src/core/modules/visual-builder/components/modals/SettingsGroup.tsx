import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

interface SettingsGroupProps {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}

export const SettingsGroup: React.FC<SettingsGroupProps> = ({ title, children, defaultOpen = false }) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-[#ebebeb] last:border-b-0 overflow-hidden">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex justify-between items-center py-[15px] px-[12px] bg-white hover:bg-[#f9f9f9] transition-colors text-left group"
      >
        <span className="font-bold text-[11px] uppercase tracking-[1px] text-[#8f969c] group-hover:text-gray-800 transition-colors">
          {title}
        </span>
        <div className="text-[#8f969c] group-hover:text-gray-800 transition-colors">
          {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        </div>
      </button>
      
      {isOpen && (
        <div className="px-[12px] pb-[30px] pt-[10px] bg-white animate-in slide-in-from-top-1 duration-200">
          <div className="space-y-[20px]">
            {children}
          </div>
        </div>
      )}
    </div>
  );
};
