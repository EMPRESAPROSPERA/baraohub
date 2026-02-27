import React, { useState } from 'react';
import { GenericModuleRenderer } from '@/core/modules/visual-builder/components/GenericModuleRenderer';
import buttonMetadata from '@/core/modules/visual-builder/modules/button/module.json';
import textMetadata from '@/core/modules/visual-builder/modules/text/module.json';

// Simple Metadata Accessor
const getMetadata = (type: string) => (type === 'button' ? buttonMetadata : textMetadata) as unknown;

// Mock Page Structure (JSON Tree)
const INITIAL_TREE = {
  id: 'section_1',
  type: 'section',
  children: [
    {
      id: 'row_1',
      type: 'row',
      children: [
        {
          id: 'col_1',
          type: 'column',
          children: [
            { id: 'mod_1', type: 'text', settings: { text: 'Welcome to Divi Builder Clone (POC)' } },
            { id: 'mod_2', type: 'text', settings: { text: 'This text is rendered based on Divi Metadata.' } },
            { id: 'mod_3', type: 'button', settings: { text: 'Click Me (I have 50+ settings defined in JSON)' } },
          ]
        }
      ]
    }
  ]
};

export default function VisualBuilderPOCPage() {
  const [tree, setTree] = useState(INITIAL_TREE);
  const [activeModuleId, setActiveModuleId] = useState<string | null>(null);

  // Helper to update a specific module's settings in the tree
  const updateModuleSettings = (id: string, key: string, value: unknown) => {
    const newTree = JSON.parse(JSON.stringify(tree)); // Deep clone suitable for POC
    
    // Recursive finder/updater
    const findAndUpdate = (nodes: unknown[]) => {
      for (const node of nodes) {
        if (node.id === id) {
          node.settings = { ...node.settings, [key]: value };
          return true;
        }
        if (node.children) findAndUpdate(node.children);
      }
    };
    
    findAndUpdate(newTree.children);
    setTree(newTree);
  };

  // Find active module data for the panel
  let activeModule: unknown = null;
  const findActive = (nodes: unknown[]) => {
    for (const node of nodes) {
      if (node.id === activeModuleId) activeModule = node;
      if (node.children) findActive(node.children);
    }
  };
  findActive(tree.children);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
      <header className="bg-white border-b p-4 flex justify-between items-center shadow-sm">
        <h1 className="font-bold text-xl text-purple-600">Visual Builder Engine <span className="text-xs bg-purple-100 text-purple-600 px-2 py-1 rounded ml-2">Live Editing Demo</span></h1>
        <div className="text-sm text-gray-500">Click a module to edit its properties based on JSON schema</div>
      </header>

      <main className="flex-1 p-8 flex gap-8">
        
        {/* Editor Canvas (Left) */}
        <div className="flex-1 bg-white shadow-lg rounded-lg overflow-hidden border border-gray-200">
          <div className="bg-gray-100 p-2 border-b text-xs font-semibold text-gray-500 uppercase tracking-wider">Canvas Preview</div>
          <div className="p-8">
            {tree.children.map(row => (
              <div key={row.id} className="border-2 border-green-400 p-4 mb-4 relative hover:bg-green-50 transition-colors">
                <span className="absolute top-0 right-0 bg-green-400 text-white text-[10px] px-1">ROW</span>
                <div className="flex gap-4">
                  {row.children.map(col => (
                    <div key={col.id} className="flex-1 border border-dashed border-gray-300 p-2 min-h-[100px]">
                       {col.children.map((module: unknown) => (
                         <div key={module.id} onClick={(e) => { e.stopPropagation(); setActiveModuleId(module.id); }}>
                           <GenericModuleRenderer 
                              type={module.type} 
                              settings={module.settings} 
                              isActive={activeModuleId === module.id}
                           />
                         </div>
                       ))}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Dynamic Settings Panel (Right) - THE "FIELD FACTORY" */}
        <div className="w-1/3 bg-white border-l border-gray-200 p-0 flex flex-col shadow-xl">
            {activeModule ? (
              <>
                <div className="p-4 border-b bg-gray-50">
                  <span className="text-xs font-bold uppercase text-gray-500">Editing:</span>
                  <h2 className="text-lg font-bold capitalize text-gray-800">{activeModule.type} Module</h2>
                  <div className="text-xs text-purple-600 mt-1">Schema Version: {getMetadata(activeModule.type).version || '1.0'}</div>
                </div>
                
                <div className="p-6 space-y-6 overflow-y-auto">
                   {/* 
                      In a real implementation, we loop through metadata.groups 
                      Here we manually show the fields that Divi's JSON defines as core content 
                   */}
                   
                   <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700 flex justify-between">
                        Text Content
                        <span className="text-xs text-purple-600 bg-purple-50 px-1 rounded border border-purple-200 cursor-help" title="Dynamic Content Available">⚡ Dynamic</span>
                      </label>
                      <div className="flex gap-2">
                        <input 
                          type="text" 
                          value={activeModule.settings.text || ''}
                          onChange={(e) => updateModuleSettings(activeModule.id, 'text', e.target.value)}
                          className="flex-1 p-2 border border-gray-300 rounded focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition"
                        />
                        {/* Dynamic Field Selector Mock */}
                        <select 
                             className="text-xs border rounded bg-gray-50 text-gray-600 w-20"
                             onChange={(e) => {
                               if(e.target.value) {
                                  const currentVal = activeModule.settings.text || '';
                                  updateModuleSettings(activeModule.id, 'text', currentVal + ' ' + e.target.value);
                                  e.target.value = ''; // reset
                               }
                             }}
                        >
                           <option value="">+ Var</option>
                           <option value="{{user.name}}">User Name</option>
                           <option value="{{user.role}}">User Role</option>
                           <option value="{{date.today}}">Today's Date</option>
                        </select>
                      </div>
                      <p className="text-xs text-gray-400">Try inserting a variable like <code>{`{{user.name}}`}</code></p>
                   </div>
                   
                   <div className="border-t pt-4 mt-4">
                     <h3 className="font-bold text-gray-700 mb-2">Design Settings</h3>
                     
                     <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="block text-xs font-medium text-gray-600">Text Color</label>
                          <div className="flex items-center gap-2">
                            <input 
                              type="color" 
                              value={activeModule.settings.textColor || '#000000'}
                              onChange={(e) => updateModuleSettings(activeModule.id, 'textColor', e.target.value)}
                              className="h-8 w-8 cursor-pointer border rounded"
                            />
                            <span className="text-xs text-gray-500">{activeModule.settings.textColor || 'Default'}</span>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="block text-xs font-medium text-gray-600">Background</label>
                          <div className="flex items-center gap-2">
                            <input 
                              type="color" 
                              value={activeModule.settings.backgroundColor || '#ffffff'}
                              onChange={(e) => updateModuleSettings(activeModule.id, 'backgroundColor', e.target.value)}
                              className="h-8 w-8 cursor-pointer border rounded"
                            />
                             <span className="text-xs text-gray-500">{activeModule.settings.backgroundColor || 'None'}</span>
                          </div>
                        </div>
                     </div>

                      <div className="space-y-1 mt-4">
                        <label className="block text-xs font-medium text-gray-600">Padding</label>
                        <select 
                          value={activeModule.settings.padding || ''}
                          onChange={(e) => updateModuleSettings(activeModule.id, 'padding', e.target.value)}
                          className="w-full p-2 border border-gray-300 rounded text-sm"
                        >
                          <option value="">Default</option>
                          <option value="10px">Small (10px)</option>
                          <option value="20px">Medium (20px)</option>
                          <option value="40px">Large (40px)</option>
                        </select>
                      </div>

                      <div className="space-y-1 mt-4">
                        <label className="block text-xs font-medium text-gray-600">Border Radius</label>
                         <input 
                            type="range" 
                            min="0" max="50"
                            value={parseInt(activeModule.settings.borderRadius) || 0}
                            onChange={(e) => updateModuleSettings(activeModule.id, 'borderRadius', `${e.target.value}px`)}
                            className="w-full"
                          />
                          <div className="text-right text-xs text-gray-500">{activeModule.settings.borderRadius || '0px'}</div>
                      </div>
                   </div>

                   {activeModule.type === 'button' && (
                     <div className="p-4 bg-yellow-50 rounded border border-yellow-200 text-xs text-yellow-800">
                        <strong>JSON Schema Detected:</strong><br/>
                        Button options found in `divi/button-options`. 
                        <br/>(Future: This panel will auto-generate toggle switches for alignment, icon pickers, etc.)
                     </div>
                   )}
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-gray-400 p-8 text-center bg-gray-50">
                Click an element on the canvas to inspect its Metadata and edit values.
              </div>
            )}
            
            {/* Debug JSON */}
            <div className="mt-auto bg-gray-900 text-green-400 p-4 font-mono text-xs max-h-48 overflow-auto border-t">
              <div className="font-bold text-white mb-2 pb-1 border-b border-gray-700">Live JSON Tree</div>
              <pre>{JSON.stringify(tree, null, 2)}</pre>
            </div>
        </div>

      </main>
    </div>
  );
}
