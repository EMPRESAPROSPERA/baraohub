import React, { useState } from 'react';
import { Monitor, Smartphone, Tablet } from 'lucide-react';

export type ResponsiveValue<T> = T | {
  desktop?: T;
  tablet?: T;
  mobile?: T;
};

interface ResponsiveFieldProps<T> {
  label: string;
  value: ResponsiveValue<T>;
  onChange: (value: ResponsiveValue<T>) => void;
  children: (value: T, onChange: (val: T) => void) => React.ReactNode;
  onReset?: () => void;
}

export const ResponsiveField = <T extends unknown>({ 
  label, 
  value, 
  onChange, 
  children 
}: ResponsiveFieldProps<T>) => {
  const [activeTab, setActiveTab] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [isResponsive, setIsResponsive] = useState(typeof value === 'object' && value !== null && ('desktop' in value || 'tablet' in value || 'mobile' in value));

  // Determine current value for the active tab
  const getCurrentValue = (): T => {
    if (!isResponsive) return value as T;
    
    // Cast to object for safe access
    const obj = value as { desktop?: T, tablet?: T, mobile?: T };
    
    // Fallback logic for display (Cascading)
    if (activeTab === 'mobile') {
        return obj.mobile ?? obj.tablet ?? obj.desktop ?? ('' as unknown as T);
    }
    if (activeTab === 'tablet') {
        return obj.tablet ?? obj.desktop ?? ('' as unknown as T);
    }
    return obj.desktop ?? ('' as unknown as T);
  };

  const handleUpdate = (newValue: T) => {
    if (!isResponsive) {
        // If not responsive mode, just update directly
        onChange(newValue);
    } else {
        // Update specific key
        const currentObj = (typeof value === 'object' && value !== null) 
            ? { ...(value as object) } 
            : { desktop: value };
            
        const updated = { ...currentObj, [activeTab]: newValue };
        onChange(updated as ResponsiveValue<T>);
    }
  };

  const toggleResponsive = () => {
      if (isResponsive) {
          // Confirm turning off? For now just switch to desktop value
           const current = getCurrentValue();
           setIsResponsive(false);
           onChange(current);
      } else {
          // Turn on: Convert simple value to object
          setIsResponsive(true);
          onChange({ desktop: value as T });
      }
  };

  return (
    <div className="mb-4">
      <div className="flex justify-between items-center mb-2 group">
        <div className="flex items-center gap-2">
            <label className="text-[11px] font-bold text-[#8f969c] uppercase tracking-[1px] leading-none font-sans">
                {label}
            </label>
            
            {/* Toggle Button (Hidden unless hovered or active) */}
            <button 
                onClick={toggleResponsive}
                className={`opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-full hover:bg-gray-100 ${isResponsive ? 'opacity-100 text-blue-500' : 'text-gray-400'}`}
                title="Enable Responsive Settings"
            >
                <Smartphone size={12} />
            </button>
        </div>

        {isResponsive && (
            <div className="flex bg-[#f1f5f9] rounded p-0.5">
                <button 
                    onClick={() => setActiveTab('desktop')}
                    className={`p-1.5 rounded text-gray-400 hover:text-gray-600 ${activeTab === 'desktop' ? 'bg-white text-blue-500 shadow-sm' : ''}`}
                    title="Desktop"
                >
                    <Monitor size={14} />
                </button>
                <button 
                    onClick={() => setActiveTab('tablet')}
                    className={`p-1.5 rounded text-gray-400 hover:text-gray-600 ${activeTab === 'tablet' ? 'bg-white text-blue-500 shadow-sm' : ''}`}
                    title="Tablet"
                >
                    <Tablet size={14} />
                </button>
                <button 
                    onClick={() => setActiveTab('mobile')}
                    className={`p-1.5 rounded text-gray-400 hover:text-gray-600 ${activeTab === 'mobile' ? 'bg-white text-blue-500 shadow-sm' : ''}`}
                    title="Mobile"
                >
                    <Smartphone size={14} />
                </button>
            </div>
        )}
      </div>

      <div className={`relative transition-all duration-300 ${activeTab !== 'desktop' && isResponsive ? 'border-l-2 border-blue-500 pl-3' : ''}`}>
        {children(getCurrentValue(), handleUpdate)}
      </div>
    </div>
  );
};
