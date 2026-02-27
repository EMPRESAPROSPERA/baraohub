import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Download, FileText, Save } from 'lucide-react';
import { BuilderPreset, PresetService } from '../../services/PresetService';

interface PresetsDropdownProps {
  moduleType: string;
  currentSettings: unknown;
  onApplyPreset: (settings: unknown) => void;
}

export const PresetsDropdown: React.FC<PresetsDropdownProps> = ({ moduleType, currentSettings, onApplyPreset }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [presets, setPresets] = useState<BuilderPreset[]>([]);
  const [newPresetName, setNewPresetName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
        loadPresets();
    }
  }, [isOpen]);

  // Click outside listener
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loadPresets = async () => {
      const data = await PresetService.getPresets(moduleType);
      setPresets(data);
  };

  const handleSavePreset = async () => {
      if (!newPresetName.trim()) return;
      setIsSaving(true);
      await PresetService.savePreset(newPresetName, moduleType, currentSettings);
      setNewPresetName('');
      setIsSaving(false);
      loadPresets(); // Refresh list
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button 
         onClick={() => setIsOpen(!isOpen)}
         className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-[11px] font-bold uppercase tracking-wider transition-all ${isOpen ? 'bg-white text-blue-500' : 'text-white/80 hover:bg-white/10 hover:text-white'}`}
      >
         Presets <ChevronDown size={12} />
      </button>

      {isOpen && (
         <div className="absolute top-full right-0 mt-2 w-72 bg-white rounded-lg shadow-xl border border-gray-100 overflow-hidden z-[10005] animate-in slide-in-from-top-2 fade-in duration-200">
             
             {/* Header */}
             <div className="bg-[#f8f9fa] px-4 py-3 border-b border-gray-100">
                 <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Save New Preset</h3>
                 <div className="flex gap-2">
                     <input 
                        type="text" 
                        placeholder="Preset Name..." 
                        className="flex-1 text-sm border border-gray-200 rounded px-2 py-1 focus:outline-blue-500"
                        value={newPresetName}
                        onChange={(e) => setNewPresetName(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSavePreset()}
                     />
                     <button 
                        onClick={handleSavePreset}
                        disabled={!newPresetName.trim() || isSaving}
                        className="bg-blue-500 text-white p-1.5 rounded hover:bg-blue-600 disabled:opacity-50"
                     >
                        {isSaving ? <Check size={16} /> : <Save size={16} />}
                     </button>
                 </div>
             </div>

             {/* List */}
             <div className="max-h-60 overflow-y-auto">
                 <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-4 py-2 bg-gray-50">Your Saved Presets</h3>
                 
                 {presets.length === 0 ? (
                    <div className="px-4 py-6 text-center text-gray-400 text-xs italic">
                        No presets found for this module.
                    </div>
                 ) : (
                    <div className="flex flex-col">
                        {presets.map(preset => (
                            <button
                               key={preset.id}
                               onClick={() => {
                                   if (confirm(`Apply preset "${preset.name}"? This will overwrite current styles.`)) {
                                       onApplyPreset(preset.settings);
                                       setIsOpen(false);
                                   }
                               }}
                               className="px-4 py-3 text-left hover:bg-blue-50 flex items-center gap-3 group transition-colors border-b border-gray-50 last:border-0"
                            >
                                <div className="w-8 h-8 rounded bg-gray-100 flex items-center justify-center text-gray-400 group-hover:bg-blue-100 group-hover:text-blue-500 transition-colors">
                                    <FileText size={16} />
                                </div>
                                <div className="flex-1">
                                    <div className="text-sm font-semibold text-gray-700 group-hover:text-blue-600">{preset.name}</div>
                                    <div className="text-[10px] text-gray-400">{new Date(preset.created_at || '').toLocaleDateString()}</div>
                                </div>
                                <div className="opacity-0 group-hover:opacity-100 text-blue-500">
                                    <Download size={14} />
                                </div>
                            </button>
                        ))}
                    </div>
                 )}
             </div>
         </div>
      )}
    </div>
  );
};
