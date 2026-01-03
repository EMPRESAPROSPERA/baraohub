import React, { useEffect, useState } from 'react';
import { BuilderCanvas } from '@/core/modules/visual-builder/components/canvas/BuilderCanvas';
import { useBuilderStore } from '@/core/modules/visual-builder/store/useBuilderStore';
import { PageService } from '@/core/modules/visual-builder/services/PageService';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

export default function VisualBuilderV1Page() {
  const tree = useBuilderStore((state) => state.tree);
  const setTree = useBuilderStore((state) => state.setTree);
  const activeViewport = useBuilderStore((state) => state.activeViewport);
  const setViewport = useBuilderStore((state) => state.setViewport);
  
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Load Initial Data
  useEffect(() => {
     const load = async () => {
        try {
           setIsLoading(true);
           const data = await PageService.getPage('demo-page');
           if (data && data.content) {
              setTree(data.content); // Restore tree from DB
              toast.success('Layout loaded from Database');
           } else {
              toast.info('Starting with fresh layout');
           }
        } catch (e) {
           console.error(e);
           toast.error('Failed to load layout');
        } finally {
           setIsLoading(false);
        }
     };
     load();
  }, []);

  const handleSave = async () => {
     try {
        setIsSaving(true);
        await PageService.savePage(null, 'Demo Page V1', tree);
        toast.success('Layout Saved Successfully!');
     } catch (e) {
        console.error(e);
        toast.error('Failed to save layout');
     } finally {
        setIsSaving(false);
     }
  };

  if (isLoading) {
     return <div className="h-screen w-screen flex items-center justify-center text-gray-500">Loading Builder...</div>;
  }

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-gray-100">
       {/* Header */}
       <header className="h-14 bg-white border-b flex items-center px-4 justify-between shrink-0 z-30">
           <div className="font-bold text-purple-600 flex items-center gap-2">
              <span>Divi Builder Clone</span>
              <span className="text-xs bg-purple-100 px-2 py-0.5 rounded text-purple-700">Phase 3</span>
           </div>

           {/* Viewport Switcher */}
           <div className="flex bg-gray-100 p-1 rounded-lg border">
              <button 
                  onClick={() => setViewport('desktop')}
                  className={`p-1.5 rounded transition ${activeViewport === 'desktop' ? 'bg-white shadow text-purple-600' : 'text-gray-400 hover:text-gray-600'}`}
                  title="Desktop View"
              >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/></svg>
              </button>
              <button 
                  onClick={() => setViewport('tablet')}
                  className={`p-1.5 rounded transition ${activeViewport === 'tablet' ? 'bg-white shadow text-purple-600' : 'text-gray-400 hover:text-gray-600'}`}
                  title="Tablet View"
              >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="16" height="20" x="4" y="2" rx="2"/><line x1="12" x2="12.01" y1="18" y2="18"/></svg>
              </button>
              <button 
                  onClick={() => setViewport('mobile')}
                  className={`p-1.5 rounded transition ${activeViewport === 'mobile' ? 'bg-white shadow text-purple-600' : 'text-gray-400 hover:text-gray-600'}`}
                  title="Mobile View"
              >
                 <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="14" height="20" x="5" y="2" rx="2"/><path d="M12 18h.01"/></svg>
              </button>
           </div>
          <div className="flex gap-2">
             <button 
                onClick={handleSave}
                disabled={isSaving}
                className={`flex items-center gap-2 px-5 py-2 rounded-full font-semibold text-sm transition-all shadow-md active:scale-95 ${isSaving ? 'bg-purple-400 cursor-not-allowed' : 'bg-purple-600 hover:bg-purple-700 hover:shadow-lg'} text-white`}
             >
                {isSaving ? (
                   <>
                      <Loader2 className="animate-spin w-4 h-4" />
                      <span>Saving...</span>
                   </>
                ) : (
                   <>
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
                      <span>Save Layout</span>
                   </>
                )}
             </button>
          </div>
       </header>
       
       {/* Main Workspace */}
       <div className="flex-1 flex overflow-hidden">
          <BuilderCanvas />
       </div>
    </div>
  );
}
