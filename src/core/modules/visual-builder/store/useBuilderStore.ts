import { create } from 'zustand';
import { BuilderNode, NodeType } from '../types';

interface BuilderState {
  tree: BuilderNode[];
  activeModuleId: string | null;
  
  // Viewport
  activeViewport: 'desktop' | 'tablet' | 'mobile';
  setViewport: (viewport: 'desktop' | 'tablet' | 'mobile') => void;

  // Persistence State
  isSaving: boolean;
  lastSaved: Date | null;
  setSavingStatus: (isSaving: boolean) => void;

  // Modal State
  activeModal: { type: 'section' | 'row' | 'module', id: string } | null;
  isModalDocked: boolean;
  openModal: (type: 'section' | 'row' | 'module', id: string) => void;
  closeModal: () => void;
  toggleModalDock: () => void;

  // Context Menu State
  contextMenu: {
    isOpen: boolean;
    position: { x: number; y: number };
    nodeId: string | null;
    nodeType: NodeType | null;
  };
  openContextMenu: (e: React.MouseEvent, id: string, type: NodeType) => void;
  closeContextMenu: () => void;

  // Clipboard Actions
  clipboardStyle: Record<string, unknown> | null;
  copyStyle: (nodeId: string) => void;
  pasteStyle: (nodeId: string) => void;

  // History Actions
  history: {
    past: BuilderNode[][];
    future: BuilderNode[][];
  };
  undo: () => void;
  redo: () => void;
  snapshot: () => void;

  // Global Presets
  presets: unknown[];
  setPresets: (presets: unknown[]) => void;

  // Global Theme
  theme: {
    colors: Record<string, string>;
    fonts: { heading: string; body: string };
    spacing: { unit: string };
  };
  setTheme: (theme: unknown) => void;

  // Actions
  setTree: (tree: BuilderNode[]) => void;
  selectModule: (id: string | null) => void;
  updateModuleSettings: (id: string, newSettings: Record<string, unknown>) => void;
  
  // Global Actions
  makeGlobal: (nodeId: string, name: string) => Promise<void>;
  detachGlobal: (nodeId: string) => void;
  hydrateGlobals: () => Promise<void>;
  
  // Layout Actions
  moveNode: (activeId: string, overId: string) => void;
  addNode: (parentId: string, newNode: BuilderNode) => void;
  deleteNode: (nodeId: string) => void;
  duplicateNode: (nodeId: string) => void;
  updateRowStructure: (rowId: string, layout: string) => void;
}

const INITIAL_TREE_MOCK: BuilderNode[] = [
  {
    id: 'section_1',
    type: 'section',
    settings: {},
    children: [
      {
        id: 'row_1',
        type: 'row',
        settings: {},
        children: [
          {
            id: 'col_1',
            type: 'column',
            settings: {},
            children: [
               { id: 'mod_1', type: 'module', moduleType: 'divi/text', settings: { text: 'Welcome to the Real Engine' }, children: [] },
               { id: 'mod_2', type: 'module', moduleType: 'divi/button', settings: { text: 'Click Me' }, children: [] },
            ]
          }
        ]
      }
    ]
  }
];

export const useBuilderStore = create<BuilderState>((set, get) => ({
  tree: INITIAL_TREE_MOCK,
  activeModuleId: null,
  activeViewport: 'desktop',
  isSaving: false,
  lastSaved: null,
  activeModal: null,
  isModalDocked: false,
  contextMenu: {
    isOpen: false,
    position: { x: 0, y: 0 },
    nodeId: null,
    nodeType: null,
  },
  clipboardStyle: null,
  history: {
    past: [],
    future: []
  },
  presets: [],
  theme: {
    colors: {
      primary: '#3b82f6',
      secondary: '#10b981',
      accent: '#f59e0b',
      background: '#ffffff',
      text: '#1f2937'
    },
    fonts: { heading: 'Inter', body: 'Inter' },
    spacing: { unit: '1rem' }
  },

  setViewport: (viewport) => set({ activeViewport: viewport }),
  setSavingStatus: (isSaving) => set((state) => ({ 
    isSaving, 
    lastSaved: !isSaving ? new Date() : state.lastSaved 
  })),

  openModal: (type, id) => set({ activeModal: { type, id } }),
  closeModal: () => set({ activeModal: null }),
  toggleModalDock: () => set((state) => ({ isModalDocked: !state.isModalDocked })),

  openContextMenu: (e, id, type) => {
    e.preventDefault();
    e.stopPropagation();
    set({
      contextMenu: {
        isOpen: true,
        position: { x: e.clientX, y: e.clientY },
        nodeId: id,
        nodeType: type,
      }
    });
  },
  
  closeContextMenu: () => set((state) => ({
    contextMenu: { ...state.contextMenu, isOpen: false }
  })),

  copyStyle: (nodeId) => set((state) => {
      const findNode = (nodes: BuilderNode[]): BuilderNode | null => {
          for (const node of nodes) {
              if (node.id === nodeId) return node;
              if (node.children) {
                  const found = findNode(node.children);
                  if (found) return found;
              }
          }
          return null;
      };
      
      const node = findNode(state.tree);
      if (!node) return {};

      const contentKeys = ['text', 'content', 'src', 'alt', 'url', 'link', 'admin_label', 'module_id', 'module_class', 'author', 'job_title', 'company', 'portrait_url', 'body', 'quote_icon'];
      const styleSettings: Record<string, unknown> = {};
      
      Object.keys(node.settings || {}).forEach(key => {
          if (!contentKeys.includes(key)) {
              styleSettings[key] = node.settings[key];
          }
      });

      return { clipboardStyle: styleSettings };
  }),

  pasteStyle: (nodeId) => set((state) => {
      if (!state.clipboardStyle) return {};
      state.snapshot();

      const newTree = JSON.parse(JSON.stringify(state.tree));
      const updateRecursive = (nodes: BuilderNode[]) => {
        for (const node of nodes) {
          if (node.id === nodeId) {
            node.settings = { ...node.settings, ...state.clipboardStyle };
            return true;
          }
          if (node.children?.length > 0) {
             if (updateRecursive(node.children)) return true;
          }
        }
        return false;
      };
      
      updateRecursive(newTree);
      return { tree: newTree };
  }),

  snapshot: () => set((state) => {
      const newPast = [...state.history.past, JSON.parse(JSON.stringify(state.tree))].slice(-50);
      return {
          history: {
              past: newPast,
              future: []
          }
      };
  }),

  undo: () => set((state) => {
      if (state.history.past.length === 0) return {};
      const previous = state.history.past[state.history.past.length - 1];
      const newPast = state.history.past.slice(0, -1);
      
      return {
          tree: previous,
          history: {
              past: newPast,
              future: [JSON.parse(JSON.stringify(state.tree)), ...state.history.future]
          }
      };
  }),

  redo: () => set((state) => {
      if (state.history.future.length === 0) return {};
      const next = state.history.future[0];
      const newFuture = state.history.future.slice(1);
      
      return {
          tree: next,
          history: {
              past: [...state.history.past, JSON.parse(JSON.stringify(state.tree))],
              future: newFuture
          }
      };
  }),

  setPresets: (presets) => set({ presets }),
  setTheme: (theme) => set({ theme }),
  setTree: (tree) => set({ tree }),
  selectModule: (id) => set({ activeModuleId: id }),
  
  updateModuleSettings: (id, newSettings) => {
    const state = get();
    let globalIdToSync: string | undefined;

    // Helper to find node
    const findNode = (nodes: BuilderNode[]): BuilderNode | null => {
        for (const node of nodes) {
            if (node.id === id) return node;
            if (node.children) {
                const found = findNode(node.children);
                if (found) return found;
            }
        }
        return null;
    };
    
    const node = findNode(state.tree);
    if (node) globalIdToSync = node.globalPresetId;

    set((currentState) => {
        currentState.snapshot();
        const newTree = JSON.parse(JSON.stringify(currentState.tree));
        
        const updateRecursive = (nodes: BuilderNode[]) => {
            for (const n of nodes) {
                if (n.id === id) {
                    n.settings = { ...n.settings, ...newSettings };
                    return true;
                }
                if (n.children && updateRecursive(n.children)) return true;
            }
            return false;
        };
        updateRecursive(newTree);

        let newPresets = currentState.presets;

        if (globalIdToSync) {
            const syncGlobals = (nodes: BuilderNode[]) => {
                nodes.forEach(n => {
                    if (n.globalPresetId === globalIdToSync && n.id !== id) {
                        n.settings = { ...n.settings, ...newSettings };
                    }
                    if (n.children) syncGlobals(n.children);
                });
            };
            syncGlobals(newTree);

             newPresets = currentState.presets.map(p => 
                p.id === globalIdToSync ? { ...p, settings: { ...p.settings, ...newSettings } } : p
            );
        }

        return { tree: newTree, presets: newPresets };
    });

    if (globalIdToSync) {
        import('../services/PresetService').then(({ PresetService }) => {
            PresetService.updatePreset(globalIdToSync!, newSettings);
        });
    }
  },

  makeGlobal: async (nodeId, name) => {
    const state = get();
    const findNode = (nodes: BuilderNode[]): BuilderNode | null => {
        for (const node of nodes) {
            if (node.id === nodeId) return node;
            if (node.children) {
                const found = findNode(node.children);
                if (found) return found;
            }
        }
        return null;
    };

    const node = findNode(state.tree);
    if (!node) return;

    try {
        const { PresetService } = await import('../services/PresetService');
        const preset = await PresetService.savePreset(name, node.moduleType || node.type, node.settings);
        
        const newTree = JSON.parse(JSON.stringify(state.tree));
        const updateNode = (nodes: BuilderNode[]) => {
            for (const n of nodes) {
                if (n.id === nodeId) {
                    n.globalPresetId = preset.id;
                    return true;
                }
                if (n.children && updateNode(n.children)) return true;
            }
            return false;
        };
        updateNode(newTree);
        
        // Add to local presets state
        const newPresets = [...state.presets, preset];
        
        set({ tree: newTree, presets: newPresets });
    } catch (err) {
        console.error('Failed to make node global:', err);
    }
  },

  detachGlobal: (nodeId) => set((state) => {
      const newTree = JSON.parse(JSON.stringify(state.tree));
      const updateNode = (nodes: BuilderNode[]) => {
          for (const n of nodes) {
              if (n.id === nodeId) {
                  delete n.globalPresetId;
                  return true;
              }
              if (n.children && updateNode(n.children)) return true;
          }
          return false;
      };
      updateNode(newTree);
      return { tree: newTree };
  }),

  hydrateGlobals: async () => {
      const state = get();
      const globalIds: string[] = [];
      const collectIds = (nodes: BuilderNode[]) => {
          nodes.forEach(n => {
              if (n.globalPresetId) globalIds.push(n.globalPresetId);
              if (n.children) collectIds(n.children);
          });
      };
      collectIds(state.tree);

      if (globalIds.length === 0) return;

      try {
          const { PresetService } = await import('../services/PresetService');
          const presets = await PresetService.getBatchPresets(globalIds);
          
          if (presets.length === 0) return;

          const newTree = JSON.parse(JSON.stringify(state.tree));
          const syncRecursive = (nodes: BuilderNode[]) => {
              nodes.forEach(n => {
                  if (n.globalPresetId) {
                      const preset = presets.find(p => p.id === n.globalPresetId);
                      if (preset) {
                          n.settings = { ...n.settings, ...preset.settings };
                      }
                  }
                  if (n.children) syncRecursive(n.children);
              });
          };
          syncRecursive(newTree);
          set({ tree: newTree });
      } catch (err) {
          console.error('Failed to hydrate globals:', err);
      }
  },

  moveNode: (activeId, overId) => set((state) => {
      state.snapshot();
      const newTree = JSON.parse(JSON.stringify(state.tree));
      
      const findParent = (nodes: BuilderNode[], childId: string): { parent: BuilderNode | null, index: number, list: BuilderNode[] } => {
          for (const node of nodes) {
              const index = node.children ? node.children.findIndex(c => c.id === childId) : -1;
              if (index !== -1) {
                  return { parent: node, index, list: node.children };
              }
              if (node.children && node.children.length > 0) {
                  const result = findParent(node.children, childId);
                  if (result.parent) return result;
              }
          }
          return { parent: null, index: -1, list: [] };
      };

      const source = findParent(newTree, activeId);
      const target = findParent(newTree, overId);

      if (source.parent && target.parent && source.parent.id === target.parent.id) {
          const items = source.list;
          const [movedItem] = items.splice(source.index, 1);
          items.splice(target.index, 0, movedItem);
          return { tree: newTree };
      }
      
      return { tree: newTree };
  }),

  addNode: (parentId, newNode) => set((state) => {
    state.snapshot();
    const updateNodes = (nodes: BuilderNode[]): BuilderNode[] => {
      return nodes.map((node) => {
        if (node.id === parentId) {
          return {
            ...node,
            children: [...(node.children || []), newNode]
          };
        }
        if (node.children && node.children.length > 0) {
          return {
            ...node,
            children: updateNodes(node.children)
          };
        }
        return node;
      });
    };

    if (parentId === 'root') {
      return { tree: [...state.tree, newNode] };
    }

    return { tree: updateNodes(state.tree) };
  }),

  deleteNode: (nodeId) => set((state) => {
    state.snapshot();
    const newTree = JSON.parse(JSON.stringify(state.tree));

    const deleteFn = (nodes: BuilderNode[]) => {
       const index = nodes.findIndex(n => n.id === nodeId);
       if (index !== -1) {
          nodes.splice(index, 1);
          return true;
       }
       for (const node of nodes) {
          if (node.children?.length > 0) {
             if (deleteFn(node.children)) return true;
          }
       }
       return false;
    };

    deleteFn(newTree);
    return { tree: newTree, activeModuleId: state.activeModuleId === nodeId ? null : state.activeModuleId };
  }),

  duplicateNode: (nodeId) => set((state) => {
     state.snapshot();
     const newTree = JSON.parse(JSON.stringify(state.tree));
     const seed = crypto.randomUUID().split('-')[0];

     const regenerateIds = (node: BuilderNode) => {
        node.id = `${node.id}_copy_${seed}`;
        if (node.children) {
           node.children.forEach(regenerateIds);
        }
     };

     const duplicateFn = (nodes: BuilderNode[]) => {
        const index = nodes.findIndex(n => n.id === nodeId);
        if (index !== -1) {
           const cloned = JSON.parse(JSON.stringify(nodes[index]));
           regenerateIds(cloned);
           nodes.splice(index + 1, 0, cloned);
           return true;
        }
        for (const node of nodes) {
           if (node.children?.length > 0) {
              if (duplicateFn(node.children)) return true;
           }
        }
        return false;
     };

     duplicateFn(newTree);
     return { tree: newTree };
  }),

  updateRowStructure: (rowId, layout) => set((state) => {
    state.snapshot();
    const newTree = JSON.parse(JSON.stringify(state.tree));
    const startId = crypto.randomUUID().split('-')[0];

    const updateFn = (nodes: BuilderNode[]) => {
       for (const node of nodes) {
          if (node.id === rowId && node.type === 'row') {
             let allModules: BuilderNode[] = [];
             node.children.forEach(col => {
                if (col.type === 'column') {
                   allModules = [...allModules, ...col.children];
                }
             });

             let newColumns: BuilderNode[] = [];
             const generateCol = (idSuffix: string) => ({
                id: `col_${startId}_${idSuffix}`,
                type: 'column' as const,
                settings: {},
                children: [] 
             });

             switch (layout) {
                case '1_col': 
                   newColumns = [generateCol('1')]; 
                   break;
                case '2_col': 
                   newColumns = [generateCol('1'), generateCol('2')]; 
                   break;
                case '3_col': 
                   newColumns = [generateCol('1'), generateCol('2'), generateCol('3')]; 
                   break;
                case '4_col': 
                    newColumns = [generateCol('1'), generateCol('2'), generateCol('3'), generateCol('4')]; 
                    break;
                default:
                   newColumns = [generateCol('1')];
             }

             if (newColumns.length > 0) {
                 newColumns[0].children = allModules;
             }
             
             node.children = newColumns;
             return true;
          }
          
          if (node.children?.length > 0) {
             if (updateFn(node.children)) return true;
          }
       }
       return false;
    };

    updateFn(newTree);
    return { tree: newTree };
  })
}));
