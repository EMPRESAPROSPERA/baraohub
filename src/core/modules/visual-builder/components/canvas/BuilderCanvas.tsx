import React, { useState } from 'react';
import { 
  DndContext, 
  DragEndEvent, 
  DragOverlay, 
  DragStartEvent, 
  PointerSensor, 
  useSensor, 
  useSensors,
  closestCorners
} from '@dnd-kit/core';
import { useBuilderStore } from '../../store/useBuilderStore';
import { SectionComponent } from './SectionComponent';
import { createPortal } from 'react-dom';
import { FloatingActionMenu } from './FloatingActionMenu';
// Lazy load ModalManager (Heavy)
const ModalManager = React.lazy(() => import('../modals/ModalManager').then(m => ({ default: m.ModalManager })));
import { ContextMenu } from './ContextMenu';
import { generateNode } from '../../utils/node-factory';
import { Plus, Cloud, CloudOff, Loader2 } from 'lucide-react';
import { PageService } from '../../services/PageService';
import { PresetService } from '../../services/PresetService';
import { BuilderThemeProvider } from '../shared/BuilderThemeProvider';
import { BuilderNode } from '../../types';
import { GenericModuleRenderer } from '../GenericModuleRenderer';

export const BuilderCanvas: React.FC = () => {
  const tree = useBuilderStore((state) => state.tree);
  const moveNode = useBuilderStore((state) => state.moveNode); 
  const addNode = useBuilderStore((state) => state.addNode);
  const isModalDocked = useBuilderStore((state) => state.isModalDocked);
  const activeModal = useBuilderStore((state) => state.activeModal);
  const undo = useBuilderStore((state) => state.undo);
  const redo = useBuilderStore((state) => state.redo);
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [showSectionMenu, setShowSectionMenu] = useState(false);

  // ... sensors ...
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5, 
      },
    })
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveDragId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDragId(null);

    if (over && active.id !== over.id) {
       moveNode(active.id as string, over.id as string);
    }
  };
  
  const handleAddSection = () => {
     addNode('root', generateNode('section'));
     setShowSectionMenu(false);
  };

  const activeViewport = useBuilderStore((state) => state.activeViewport);
  const isSaving = useBuilderStore((state) => state.isSaving);
  const lastSaved = useBuilderStore((state) => state.lastSaved);
  const setSavingStatus = useBuilderStore((state) => state.setSavingStatus);
  const setTree = useBuilderStore((state) => state.setTree);

  // 1. Initial Load & Global Presets
  React.useEffect(() => {
    const loadData = async () => {
       try {
          // Load Page
          const pageData = await PageService.getPage('demo-page');
          if (pageData?.content && Array.isArray(pageData.content) && pageData.content.length > 0) {
             setTree(pageData.content);
          }

          // Load Presets
          const presets = await PresetService.getPresets();
          useBuilderStore.getState().setPresets(presets);

          // Hydrate Globals (Sync Tree with Presets)
          await useBuilderStore.getState().hydrateGlobals();
          
       } catch (error) {
          console.error('[BuilderCanvas] Initial load failed:', error);
       }
    };
    loadData();
  }, []);

  // 2. Auto-Save Logic (Debounced)
  React.useEffect(() => {
     if (tree.length === 0) return;

     const timeout = setTimeout(async () => {
        setSavingStatus(true);
        try {
           await PageService.savePage(null, 'Main Page', tree);
           console.log('[Auto-Save] Changes persisted');
        } catch (error) {
           console.error('[Auto-Save] Persistence failure:', error);
        } finally {
           // Small delay purely for UX so the "Saving" indicator is visible
           setTimeout(() => setSavingStatus(false), 800);
        }
     }, 3000); // 3 second debounce

     return () => clearTimeout(timeout);
  }, [tree]);

  // 3. Undo/Redo Shortcuts
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
            e.preventDefault();
            if (e.shiftKey) {
                redo();
            } else {
                undo();
            }
        }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo]);

  const getViewportStyle = () => {
     switch (activeViewport) {
         case 'tablet': return { maxWidth: '768px' };
         case 'mobile': return { maxWidth: '480px' };
         default: return { maxWidth: '100%' };
     }
  };

  const findDragNode = (nodes: BuilderNode[], id: string): BuilderNode | null => {
      for (const node of nodes) {
          if (node.id === id) return node;
          if (node.children) {
              const found = findDragNode(node.children, id);
              if (found) return found;
          }
      }
      return null;
  };

  const activeNode = activeDragId ? findDragNode(tree, activeDragId) : null;

  return (
    <DndContext
       sensors={sensors}
       collisionDetection={closestCorners}
       onDragStart={handleDragStart}
       onDragEnd={handleDragEnd}
    >
        <div className={`flex-1 bg-gray-100 p-8 overflow-y-auto h-full min-h-screen transition-all duration-300 ${
           isModalDocked && activeModal ? 'pl-[382px]' : ''
        }`}>
          <BuilderThemeProvider>
           <div
             className="mx-auto bg-white min-h-[500px] shadow-sm pb-20 relative transition-all duration-300 ease-in-out border-x border-t"
             style={getViewportStyle()}
           >
              {/* Sections */}
              {tree.map((node) => {
                 if (node.type === 'section') {
                   return <SectionComponent key={node.id} node={node} />;
                 }
                 return null; 
              })}
              
              {/* Drop Zone / Empty State */}
              {tree.length === 0 && (
                 <div 
                   onClick={() => setShowSectionMenu(true)}
                   className="p-10 text-center text-gray-400 border-2 border-dashed border-gray-300 m-4 rounded cursor-pointer hover:bg-gray-50 hover:border-blue-400 transition"
                 >
                   Drop a Section Here (or Click to Add)
                 </div>
              )}
              
              {/* Add Section Button (Bottom of Canvas) */}
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center">
                 <button 
                   onClick={() => setShowSectionMenu(true)}
                   className="bg-[#2ea3f2] text-white w-10 h-10 rounded-full shadow-lg hover:scale-110 hover:bg-blue-600 transition-all flex items-center justify-center border-2 border-white"
                   title="Add New Section"
                   style={{ backgroundColor: '#2ea3f2' }}
                 >
                    <Plus size={24} />
                 </button>
              </div>
           </div>
           
           {/* Section Menu */}
           {showSectionMenu && (
               <FloatingActionMenu 
                  title="Insert Section"
                  items={[{ label: "Regular Section", value: "section_regular", icon: "🟦" }]}
                  onSelect={handleAddSection}
                  onClose={() => setShowSectionMenu(false)}
               />
           )}
          </BuilderThemeProvider>
        </div>
        
        {/* Drag Overlay */}
        {createPortal(
           <DragOverlay dropAnimation={{
              duration: 250,
              easing: 'cubic-bezier(0.18, 0.67, 0.6, 1.22)',
           }}>
              {activeNode ? (
                 <div className={`shadow-2xl rounded opacity-90 cursor-grabbing border-2 overflow-hidden bg-white ${activeNode.type === 'module' ? 'w-[300px]' : 'w-[400px]'}`} style={{ borderColor: activeNode.type === 'section' ? '#2ea3f2' : activeNode.type === 'row' ? '#81d742' : '#4c5866' }}>
                    <div className={`px-4 py-2 text-white font-bold text-xs uppercase flex items-center justify-between`} style={{ backgroundColor: activeNode.type === 'section' ? '#2ea3f2' : activeNode.type === 'row' ? '#81d742' : '#4c5866' }}>
                        <span>Moving {activeNode.type}</span>
                    </div>
                    <div className="p-4 bg-white/50 backdrop-blur-sm pointer-events-none">
                        {activeNode.type === 'module' ? (
                            <div className="scale-75 origin-top-left transform">
                                <GenericModuleRenderer node={activeNode} />
                            </div>
                        ) : (
                            <div className="text-gray-500 font-medium text-sm flex items-center gap-2">
                                <span className="text-xl">
                                    {activeNode.type === 'section' ? '🟦' : '🟩'}
                                </span>
                                {activeNode.children.length} Elements inside
                            </div>
                        )}
                    </div>
                 </div>
              ) : null}
           </DragOverlay>,
           document.body
        )}
        <ModalManager />
        <ContextMenu />
    </DndContext>
  );
};

