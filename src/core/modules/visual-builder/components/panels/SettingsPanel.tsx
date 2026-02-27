import React, { useState } from 'react';
import { useBuilderStore } from '../../store/useBuilderStore';
import { MediaLibraryModal } from '../shared/MediaLibraryModal';

// Metadata Accessor (Mock for now)
// const getMetadata = (type: string) => (type === 'divi/button' ? buttonMetadata : textMetadata) as any;

export const SettingsPanel: React.FC = () => {
  const activeModuleId = useBuilderStore((state) => state.activeModuleId);
  const tree = useBuilderStore((state) => state.tree);
  const updateModuleSettings = useBuilderStore((state) => state.updateModuleSettings);
  
  const [isMediaLibraryOpen, setIsMediaLibraryOpen] = useState(false);

  // Helper to find the active node in the tree
  const findNode = (nodes: unknown[], id: string): unknown => {
    for (const node of nodes) {
      if (node.id === id) return node;
      if (node.children) {
        const found = findNode(node.children, id);
        if (found) return found;
      }
    }
    return null;
  };

  const activeNode = activeModuleId ? findNode(tree, activeModuleId) : null;

  if (!activeNode || (activeNode.type !== 'module' && activeNode.type !== 'image')) {
    return (
      <div className="w-80 bg-white border-l p-8 text-center text-gray-400 text-sm">
         Select a module to edit settings
      </div>
    );
  }

  return (
    <div className="w-80 bg-white border-l shadow-xl flex flex-col h-full overflow-hidden">
        <div className="p-4 border-b bg-gray-50">
           <span className="text-xs font-bold uppercase text-gray-500">Editing</span>
           <h2 className="text-lg font-bold truncate">{activeNode.moduleType || 'Module'}</h2>
        </div>
        
        <div className="p-6 space-y-6 flex-1 overflow-y-auto">
             
             {/* Dynamic Content Fields based on Type */}
             {activeNode.moduleType === 'image' ? (
                 <div className="space-y-4">
                     <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Image Source</label>
                        <div className="flex gap-2">
                             <input 
                               type="text" 
                               value={activeNode.settings.src || ''}
                               readOnly
                               className="w-full p-2 bg-gray-100 border border-gray-300 rounded text-xs text-gray-500"
                             />
                             <button 
                                onClick={() => setIsMediaLibraryOpen(true)}
                                className="bg-purple-600 text-white p-2 rounded hover:bg-purple-700 transition"
                             >
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>
                             </button>
                        </div>
                        {activeNode.settings.src && (
                            <img src={activeNode.settings.src} className="mt-2 w-full h-32 object-cover rounded border" />
                        )}
                     </div>

                     <div>
                        <label className="block text-sm font-medium text-gray-700">Alt Text</label>
                        <input 
                          type="text" 
                          value={activeNode.settings.alt || ''}
                          onChange={(e) => updateModuleSettings(activeNode.id, { alt: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-purple-500 outline-none"
                        />
                     </div>
                 </div>
             ) : (
                 /* Generic Text Content Field */
                 <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">Text Content</label>
                    <input 
                      type="text" 
                      value={activeNode.settings.text || activeNode.settings.content || ''}
                      onChange={(e) => updateModuleSettings(activeNode.id, { content: e.target.value, text: e.target.value })}
                      className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-purple-500 outline-none"
                    />
                 </div>
             )}
             
             {/* Simple Design Fields */}
             <div className="space-y-4 pt-4 border-t">
                 <h3 className="font-bold text-gray-700">Design</h3>
                 
                 {activeNode.moduleType !== 'image' && (
                     <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Text Color</label>
                        <input 
                          type="color" 
                          value={activeNode.settings.textColor || '#000000'}
                          onChange={(e) => updateModuleSettings(activeNode.id, { textColor: e.target.value })}
                          className="h-8 w-full cursor-pointer border rounded"
                        />
                     </div>
                 )}
                 
                 <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Background</label>
                    <input 
                      type="color" 
                      value={activeNode.settings.backgroundColor || '#ffffff'}
                      onChange={(e) => updateModuleSettings(activeNode.id, { backgroundColor: e.target.value })}
                      className="h-8 w-full cursor-pointer border rounded"
                    />
                 </div>

                 {activeNode.moduleType === 'image' && (
                     <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Border Radius</label>
                        <input 
                          type="range" min="0" max="50"
                          value={activeNode.settings.borderRadius || 0}
                          onChange={(e) => updateModuleSettings(activeNode.id, { borderRadius: parseInt(e.target.value) })}
                          className="w-full"
                        />
                     </div>
                 )}
             </div>
        </div>

        {/* Media Library Modal */}
        <MediaLibraryModal 
            isOpen={isMediaLibraryOpen}
            onClose={() => setIsMediaLibraryOpen(false)}
            onSelect={(url) => {
                updateModuleSettings(activeNode.id, { src: url });
                setIsMediaLibraryOpen(false);
            }}
        />
    </div>
  );
};

