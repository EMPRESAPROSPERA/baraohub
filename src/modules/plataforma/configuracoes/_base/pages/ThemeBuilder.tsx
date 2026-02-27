import React, { useEffect, useState } from 'react';
import { Button } from '@/core/ui/library/button';
import { Separator } from '@/core/ui/library/separator';
import { Plus } from 'lucide-react';
import { ThemeContextCard } from '../components/theme-builder/ThemeContextCard';
import { TemplateSelectionModal } from '../components/theme-builder/TemplateSelectionModal';
import { BuilderPreset, PresetService } from '@/core/modules/visual-builder/services/PresetService';
import { useToast } from '@/core/ui/hooks/useToast';

interface Assignment {
    id: string;
    name: string;
}

interface Assignments {
    header?: Assignment;
    body?: Assignment;
    footer?: Assignment;
}

interface ThemeMap {
    [key: string]: {
        title: string;
        description: string;
        isDeletable: boolean;
        assignments: Assignments;
    }
}

const DEFAULT_MAP: ThemeMap = {
    'global': {
        title: 'Global Default',
        description: 'Applies to all pages unless overridden.',
        isDeletable: false,
        assignments: {}
    },
    'home': {
        title: 'Homepage',
        description: 'Applies specifically to the homepage.',
        isDeletable: true,
        assignments: {}
    },
    '404': {
        title: '404 Page',
        description: 'Displayed when a page is not found.',
        isDeletable: true,
        assignments: {}
    }
};

export const ThemeBuilder: React.FC = () => {
  const [themeMap, setThemeMap] = useState<ThemeMap>(DEFAULT_MAP);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [activeContext, setActiveContext] = useState<string | null>(null);
  const [activeSlot, setActiveSlot] = useState<'header' | 'body' | 'footer' | null>(null);

  useEffect(() => {
      loadThemeMap();
  }, []);

  const loadThemeMap = async () => {
      try {
          const map = await PresetService.getThemeAssignments();
          if (Object.keys(map).length > 0) {
              setThemeMap(map);
          }
      } catch (err) {
          console.error(err);
      } finally {
          setLoading(false);
      }
  };

  const handleSave = async (newMap: ThemeMap) => {
      setThemeMap(newMap);
      await PresetService.saveThemeAssignments(newMap);
      toast({ title: 'Theme Assignments Saved', description: 'Your changes have been applied.' });
  };

  const openSelection = (contextId: string, slot: 'header' | 'body' | 'footer') => {
      setActiveContext(contextId);
      setActiveSlot(slot);
      setModalOpen(true);
  };

  const handleSelectPreset = (preset: BuilderPreset) => {
      if (!activeContext || !activeSlot) return;

      const newMap = { ...themeMap };
      newMap[activeContext].assignments[activeSlot] = {
          id: preset.id,
          name: preset.name
      };

      handleSave(newMap);
      setModalOpen(false);
  };

  const handleClear = (contextId: string, slot: 'header' | 'body' | 'footer') => {
      const newMap = { ...themeMap };
      delete newMap[contextId].assignments[slot];
      handleSave(newMap);
  };

  const handleAddContext = () => {
      const id = prompt("Enter Context ID (e.g., 'products', 'blog'):");
      if (!id) return;
      if (themeMap[id]) return alert('Context already exists');

      const newMap = { ...themeMap };
      newMap[id] = {
          title: id.charAt(0).toUpperCase() + id.slice(1),
          description: 'Custom context',
          isDeletable: true,
          assignments: {}
      };
      handleSave(newMap);
  };

  const handleDeleteContext = (id: string) => {
      if (confirm('Delete this template assignment?')) {
          const newMap = { ...themeMap };
          delete newMap[id];
          handleSave(newMap);
      }
  };

  if (loading) return <div>Loading Builder...</div>;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="flex items-center justify-between">
            <div>
                <h3 className="text-lg font-medium">Theme Templates</h3>
                <p className="text-sm text-gray-500">Assign global layouts to different parts of your website.</p>
            </div>
            <Button onClick={handleAddContext}>
                <Plus className="w-4 h-4 mr-2" /> Add Assignment
            </Button>
        </div>
        
        <Separator />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Object.entries(themeMap).map(([id, data]) => (
                <ThemeContextCard 
                    key={id}
                    id={id}
                    title={data.title}
                    description={data.description}
                    assignments={data.assignments}
                    isDeletable={data.isDeletable}
                    onAssign={(slot) => openSelection(id, slot)}
                    onClear={(slot) => handleClear(id, slot)}
                    onDelete={() => handleDeleteContext(id)}
                />
            ))}
        </div>

        <TemplateSelectionModal 
            isOpen={modalOpen}
            onClose={() => setModalOpen(false)}
            onSelect={handleSelectPreset}
            type={activeSlot || 'header'}
        />
    </div>
  );
};
