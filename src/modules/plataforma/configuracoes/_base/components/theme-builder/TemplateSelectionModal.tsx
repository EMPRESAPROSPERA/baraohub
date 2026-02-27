import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/core/ui/library/dialog';
import { Button } from '@/core/ui/library/button';
import { BuilderPreset, PresetService } from '@/core/modules/visual-builder/services/PresetService';
import { LayoutTemplate, Loader2, Search } from 'lucide-react';
import { Input } from '@/core/ui/library/input';

interface TemplateSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (preset: BuilderPreset) => void;
  type: 'header' | 'body' | 'footer';
}

export const TemplateSelectionModal: React.FC<TemplateSelectionModalProps> = ({
  isOpen,
  onClose,
  onSelect,
  type
}) => {
  const [presets, setPresets] = useState<BuilderPreset[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
      if (isOpen) {
          fetchPresets();
      }
  }, [isOpen]);

  const fetchPresets = async () => {
      setLoading(true);
      try {
          // Headers/Footers are usually Sections. Body can be Section or Layout.
          // For now fetch all sections/rows. Global Modules are typically saved as 'section'
          const all = await PresetService.getPresets();
          setPresets(all);
      } catch (err) {
          console.error(err);
      } finally {
          setLoading(false);
      }
  };

  const filteredPresets = presets.filter(p => 
      p.name.toLowerCase().includes(search.toLowerCase()) &&
      // Filter logic: Headers/Footers usually Sections. 
      (type === 'body' ? true : p.module_type === 'section')
  );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Select {type === 'header' ? 'Header' : type === 'footer' ? 'Footer' : 'Body'} Template</DialogTitle>
          <DialogDescription>
            Choose a saved layout from your library to apply globally.
          </DialogDescription>
        </DialogHeader>

        <div className="relative mb-4">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <Input 
                placeholder="Search templates..." 
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
            />
        </div>

        <div className="flex-1 overflow-y-auto pr-2 grid grid-cols-2 gap-4 min-h-[300px]">
            {loading ? (
                <div className="col-span-2 flex items-center justify-center text-gray-400">
                    <Loader2 className="w-8 h-8 animate-spin" />
                </div>
            ) : filteredPresets.length === 0 ? (
                <div className="col-span-2 flex flex-col items-center justify-center text-gray-400 py-10">
                    <LayoutTemplate className="w-12 h-12 mb-2 opacity-20" />
                    <p>No presets found.</p>
                </div>
            ) : (
                filteredPresets.map(preset => (
                    <div 
                        key={preset.id}
                        className="p-4 border rounded-lg hover:border-blue-500 hover:bg-blue-50 cursor-pointer transition-all flex flex-col gap-2 group"
                        onClick={() => onSelect(preset)}
                    >
                        <div className="flex items-center justify-between">
                            <span className="font-semibold text-sm">{preset.name}</span>
                            <span className="text-[10px] uppercase bg-gray-100 px-2 py-0.5 rounded text-gray-500">
                                {preset.module_type}
                            </span>
                        </div>
                        <p className="text-xs text-gray-500 line-clamp-2">
                           {new Date(preset.created_at || '').toLocaleDateString()}
                        </p>
                    </div>
                ))
            )}
        </div>

        <DialogFooter>
             <Button variant="outline" onClick={onClose}>Cancel</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
