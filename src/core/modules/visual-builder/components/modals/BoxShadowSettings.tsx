import React from 'react';
import { RangeSlider } from './fields/RangeSlider';
import { ColorPicker } from './fields/ColorPicker';
import { ButtonGroup } from './fields/ButtonGroup';

interface BoxShadowSettingsProps {
  settings: unknown;
  onChange: (key: string, value: unknown) => void;
}

const SHADOW_PRESETS = [
  { id: 'none', label: 'None', shadow: 'none' },
  { id: 'sm', label: 'Small', shadow: '0px 2px 18px 0px rgba(0,0,0,0.1)' },
  { id: 'md', label: 'Medium', shadow: '0px 10px 30px 0px rgba(0,0,0,0.15)' },
  { id: 'lg', label: 'Large', shadow: '0px 20px 50px 0px rgba(0,0,0,0.2)' },
  { id: 'bottom', label: 'Bottom', shadow: '0px 12px 18px -6px rgba(0,0,0,0.3)' },
  { id: 'inner', label: 'Inner', shadow: 'inset 0px 5px 15px rgba(0,0,0,0.1)' },
];

export const BoxShadowSettings: React.FC<BoxShadowSettingsProps> = ({ settings, onChange }) => {
  const currentShadow = settings.boxShadow || 'none';
  
  const handlePresetSelect = (presetShadow: string) => {
    onChange('boxShadow', presetShadow);
  };

  return (
    <div className="space-y-6">
      {/* Presets Grid */}
      <div className="grid grid-cols-4 gap-3">
        {SHADOW_PRESETS.map((preset) => (
          <button
            key={preset.id}
            onClick={() => handlePresetSelect(preset.shadow)}
            className={`h-12 rounded border-2 transition-all flex items-center justify-center text-[10px] font-bold uppercase tracking-wider ${currentShadow === preset.shadow ? 'border-[#2ea3f2] bg-white text-[#2ea3f2]' : 'border-gray-100 bg-[#f9f9f9] text-[#8f969c] hover:border-gray-200'}`}
            style={{ boxShadow: preset.shadow !== 'none' ? preset.shadow.replace('0.1', '0.05').replace('0.15', '0.07').replace('0.2', '0.1').replace('0.3', '0.15') : 'none' }}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {currentShadow !== 'none' && (
        <div className="space-y-4 pt-4 border-t border-[#f1f5f9] animate-in fade-in duration-300">
           <RangeSlider 
              label="Horizontal Position"
              value={parseInt(settings.shadowHorizontal || '0')}
              min={-50} max={50}
              onChange={(val) => onChange('shadowHorizontal', val)}
           />
           <RangeSlider 
              label="Vertical Position"
              value={parseInt(settings.shadowVertical || '0')}
              min={-50} max={50}
              onChange={(val) => onChange('shadowVertical', val)}
           />
           <RangeSlider 
              label="Blur Strength"
              value={parseInt(settings.shadowBlur || '10')}
              min={0} max={100}
              onChange={(val) => onChange('shadowBlur', val)}
           />
           <RangeSlider 
              label="Spread Strength"
              value={parseInt(settings.shadowSpread || '0')}
              min={-50} max={50}
              onChange={(val) => onChange('shadowSpread', val)}
           />
           <ColorPicker 
              label="Shadow Color"
              value={settings.shadowColor || 'rgba(0,0,0,0.1)'}
              onChange={(val) => onChange('shadowColor', val)}
           />
           <ButtonGroup 
              label="Position"
              value={settings.shadowInset === 'inset' ? 'inset' : 'outer'}
              options={[
                { label: 'Outer', value: 'outer' },
                { label: 'Inner', value: 'inset' }
              ]}
              onChange={(val) => onChange('shadowInset', val)}
           />
        </div>
      )}
    </div>
  );
};
