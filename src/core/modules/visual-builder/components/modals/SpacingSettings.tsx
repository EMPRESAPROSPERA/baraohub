import React, { useState } from 'react';
import { Lock, Monitor, Smartphone, Tablet, Unlock } from 'lucide-react';
import { resolveStyle } from '../../utils/style-utils';

interface SpacingSettingsProps {
  settings: unknown;
  onChange: (key: string, value: unknown) => void;
}

export const SpacingSettings: React.FC<SpacingSettingsProps> = ({ settings, onChange }) => {
  const [locked, setLocked] = useState({ margin: true, padding: true });
  // Unified responsive state for simplicity (or separate for margin/padding? Unified is better UX here)
  const [activeTab, setActiveTab] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [isResponsive, setIsResponsive] = useState(false);

  // Helper to ensure we have an object structure if in responsive mode
  const updateResponsiveValue = (currentSettings: unknown, key: string, newValue: string) => {
      if (!isResponsive) {
          return newValue;
      }
      const existing = currentSettings[key];
      const obj = (typeof existing === 'object' && existing !== null) ? { ...existing } : { desktop: existing };
      
      // If we are setting mobile, safeguard that desktop has a value (fallback)
      if (!obj.desktop && activeTab !== 'desktop') {
         obj.desktop = existing; // assume existing string was desktop
      }
      
      return { ...obj, [activeTab]: newValue };
  };

  const handleSpacingChange = (type: 'margin' | 'padding', side: 'top' | 'right' | 'bottom' | 'left' | 'all', value: string) => {
    const key = `${type}_${side}`;
    const newVal = updateResponsiveValue(settings, key, value);
    
    onChange(key, newVal);

    if (locked[type] && (side === 'top' || side === 'bottom')) {
        const otherSide = side === 'top' ? 'bottom' : 'top';
        onChange(`${type}_${otherSide}`, updateResponsiveValue(settings, `${type}_${otherSide}`, value));
    }
    if (locked[type] && (side === 'left' || side === 'right')) {
        const otherSide = side === 'left' ? 'right' : 'left';
        onChange(`${type}_${otherSide}`, updateResponsiveValue(settings, `${type}_${otherSide}`, value));
    }
  };

  const getValue = (key: string) => {
      // Use existing resolveStyle but force specific viewport if responsive mode is on
      // If NOT responsive mode, we show the raw value (or desktop resolved)
      if (!isResponsive) {
          const val = settings[key];
          return (typeof val === 'object') ? val.desktop : val;
      }
      // In responsive mode, show value for active tab
      // But we shouldn't use fallback logic for INPUT VALUE (users want to see empty if empty)
      // Actually, standard behavior is to show inherited value as placeholder?
      // For editing, let's show the explicit value for that key if exists, else empty
      const val = settings[key];
      if (typeof val === 'object' && val !== null) {
          return val[activeTab] || '';
      }
      // If value is a string, it belongs to desktop. 
      if (activeTab === 'desktop') return val;
      return '';
  };

  const renderInput = (type: 'margin' | 'padding', side: string, label: string) => (
      <div className="flex flex-col gap-1 w-full relative">
         <input 
           type="text" 
           value={getValue(`${type}_${side}`) || ''}
           onChange={(e) => handleSpacingChange(type, side as unknown, e.target.value)}
           placeholder={isResponsive && activeTab !== 'desktop' ? (resolveStyle(settings[`${type}_${side}`], activeTab === 'mobile' ? 'tablet' : 'desktop', true) || '0px') : '0px'}
           className={`border p-2 text-xs rounded text-center focus:outline-blue-400 bg-gray-50 transition-colors ${isResponsive && activeTab !== 'desktop' ? 'border-blue-300 bg-blue-50' : ''}`}
         />
         <span className="text-[9px] text-gray-400 text-center uppercase tracking-wider font-semibold">{label}</span>
      </div>
  );

  const renderHeader = (type: 'margin' | 'padding', label: string) => (
      <div className="flex justify-between items-center text-xs font-bold text-gray-600 uppercase tracking-widest h-6">
         <div className="flex items-center gap-2">
            {label}
            <button 
                onClick={() => setIsResponsive(!isResponsive)}
                className={`transition-colors p-1 rounded-full ${isResponsive ? 'text-blue-500 bg-blue-100' : 'text-gray-300 hover:text-gray-500'}`}
                title="Toggle Responsive"
            >
                <Smartphone size={12} />
            </button>
         </div>

         <div className="flex items-center gap-3">
             {isResponsive && (
                <div className="flex bg-[#f1f5f9] rounded p-0.5 scale-90 origin-right">
                    <button onClick={() => setActiveTab('desktop')} className={`p-1.5 rounded ${activeTab === 'desktop' ? 'bg-white text-blue-500 shadow-sm' : 'text-gray-400'}`}><Monitor size={14}/></button>
                    <button onClick={() => setActiveTab('tablet')} className={`p-1.5 rounded ${activeTab === 'tablet' ? 'bg-white text-blue-500 shadow-sm' : 'text-gray-400'}`}><Tablet size={14}/></button>
                    <button onClick={() => setActiveTab('mobile')} className={`p-1.5 rounded ${activeTab === 'mobile' ? 'bg-white text-blue-500 shadow-sm' : 'text-gray-400'}`}><Smartphone size={14}/></button>
                </div>
             )}
             <button onClick={() => setLocked(prev => ({...prev, [type]: !prev[type]}))} className="text-gray-400 hover:text-blue-500">
                {locked[type] ? <Lock size={12} /> : <Unlock size={12} />}
             </button>
         </div>
      </div>
  );

  return (
    <div className={`space-y-6 transition-all duration-300 ${isResponsive && activeTab !== 'desktop' ? 'pl-2 border-l-2 border-blue-500' : ''}`}>
       {/* Margin Section */}
       <div className="space-y-2">
          {renderHeader('margin', 'Margin')}
          <div className="grid grid-cols-5 gap-2 items-start bg-gray-50/50 p-2 border rounded">
             {renderInput('margin', 'top', 'Top')}
             {renderInput('margin', 'bottom', 'Btm')}
             <div className="w-[1px] h-10 bg-gray-200 mx-auto" />
             {renderInput('margin', 'left', 'Left')}
             {renderInput('margin', 'right', 'Rgt')}
          </div>
       </div>

       {/* Padding Section */}
       <div className="space-y-2">
          {renderHeader('padding', 'Padding')}
          <div className="grid grid-cols-5 gap-2 items-start bg-gray-50/50 p-2 border rounded">
             {renderInput('padding', 'top', 'Top')}
             {renderInput('padding', 'bottom', 'Btm')}
             <div className="w-[1px] h-10 bg-gray-200 mx-auto" />
             {renderInput('padding', 'left', 'Left')}
             {renderInput('padding', 'right', 'Rgt')}
          </div>
       </div>
    </div>
  );
};
