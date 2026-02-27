import React from 'react';
import { Image as ImageIcon, Minus, Square, Type } from 'lucide-react';

interface FloatingActionMenuProps {
  title: string;
  items: { icon?: React.ReactNode; label: string; value: string }[];
  onSelect: (value: string) => void;
  onClose: () => void;
  type?: 'section' | 'row' | 'column' | 'module';
  setOpen?: (open: boolean) => void;
}

export const FloatingActionMenu: React.FC<FloatingActionMenuProps> = ({ title, items, onSelect, onClose, type, setOpen }) => {
  const themes = {
    section: { border: 'border-[#2ea3f2]', hover: 'hover:bg-blue-50', iconBg: 'bg-blue-100', iconColor: 'text-blue-800' },
    row: { border: 'border-[#81d742]', hover: 'hover:bg-green-50', iconBg: 'bg-green-100', iconColor: 'text-green-800' },
    module: { border: 'border-[#a355ed]', hover: 'hover:bg-purple-50', iconBg: 'bg-purple-100', iconColor: 'text-purple-800' },
    column: { border: 'border-[#4c5866]', hover: 'hover:bg-gray-50', iconBg: 'bg-gray-100', iconColor: 'text-gray-800' }
  };

  const theme = themes[type || 'module'];

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className={`bg-white rounded-lg shadow-2xl border-4 ${theme.border} p-0 w-80 animate-in fade-in zoom-in duration-200 overflow-hidden`} onClick={e => e.stopPropagation()} style={{ backgroundColor: 'white', color: 'black' }}>
         <div className={`flex justify-between items-center p-4 border-b ${theme.iconBg}`}>
             <h3 className={`font-bold text-sm uppercase tracking-wider ${theme.iconColor}`} style={{ color: 'inherit' }}>{title}</h3>
             <button onClick={onClose} className="text-gray-500 hover:text-black font-black text-xl">✕</button>
         </div>
         <div className="space-y-0 max-h-[300px] overflow-y-auto">
             {items.map(item => (
                <button 
                  key={item.value}
                  onClick={() => { onSelect(item.value); setOpen && setOpen(false); }}
                  className={`w-full text-left px-5 py-3 ${theme.hover} transition flex items-center gap-4 border-b last:border-0 pointer-events-auto`}
                  style={{ color: 'black' }}
                >
                   <div className={`w-8 h-8 ${theme.iconBg} rounded-full flex items-center justify-center font-bold ${theme.iconColor} border border-purple-200/50`}>
                      {typeof item.icon === 'string' ? <span className="text-lg">{item.icon}</span> : item.icon}
                   </div>
                   <span className="font-semibold text-md">{item.label}</span>
                </button>
             ))}
         </div>
      </div>
    </div>
  );
};
