/**
 * Divi Document Store
 * Zustand store for managing document state
 */

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { 
  DiviDocumentState, 
  DiviElementAttrs, 
  DiviElementBase,
  ElementType,
  HoverMode,
  ViewMode
} from '../types/divi-types';
import { createDefaultElement, getModuleSchema } from '../types/module-registry';

// ============================================
// STORE INTERFACE
// ============================================

interface DiviDocumentActions {
  // Element CRUD
  addElement: (type: ElementType, parentId: string | null, index?: number) => string;
  updateElement: (id: string, updates: Partial<DiviElementBase>) => void;
  updateElementAttrs: (id: string, attrPath: string, value: unknown) => void;
  updateElementContent: (id: string, newContent: string) => void;
  deleteElement: (id: string) => void;
  moveElement: (id: string, newParentId: string | null, newIndex: number) => void;
  duplicateElement: (id: string) => string | null;
  
  // Selection & Hover
  selectElement: (id: string | null) => void;
  hoverElement: (id: string | null) => void;
  setHoverMode: (mode: HoverMode) => void;
  setXRayMode: (enabled: boolean) => void;
  setPageTitle: (title: string) => void;
  setPostStatus: (status: 'publish' | 'draft' | 'auto-draft' | 'pending' | 'private' | 'future' | 'trash') => void;
  
  // Clipboard
  copyElement: (id: string) => void;
  pasteElement: (parentId: string | null) => string | null;
  
  // History
  undo: () => void;
  redo: () => void;
  saveToHistory: () => void;
  
  // Settings
  setViewMode: (mode: 'desktop' | 'tablet' | 'phone') => void;
  setZoom: (zoom: number) => void;
  toggleWireframe: () => void;
  toggleGrid: () => void;
  updateSetting: (key: string, value: unknown) => void;
  
  // Document
  loadDocument: (elements: Record<string, DiviElementBase>, rootIds: string[]) => void;
  clearDocument: () => void;
  getElementTree: () => DiviElementBase[];
  getElementById: (id: string) => DiviElementBase | undefined;
  getChildren: (parentId: string) => DiviElementBase[];
  
  // Modals
  activeModals: string[];
  openModal: (modalName: string) => void;
  closeModal: (modalName: string) => void;
  toggleModal: (modalName: string) => void;

  // Right Click
  openContextMenu: (position: { x: number; y: number }, ownerId: string, ownerType: 'module' | 'section' | 'row' | 'unknown', options?: unknown[]) => void;
  closeContextMenu: () => void;

  // Insertion
  insertionTarget: { parentId: string | null; index: number } | null;
  setInsertionTarget: (target: { parentId: string | null; index: number } | null) => void;
}

type DiviStore = DiviDocumentState & DiviDocumentActions;

// ============================================
// INITIAL STATE
// ============================================

const initialState: DiviDocumentState = {
  elements: {},
  rootIds: [],
  selectedId: null,
  hoveredId: null,
  clipboard: null,
  history: {
    past: [],
    future: []
  },
  settings: {
    viewMode: 'desktop',
    zoom: 100,
    showWireframe: false,
    showGrid: false,
    isXRayMode: false,
    hoverMode: 'none',
    pageTitle: 'Home',
    postStatus: 'draft'
  },
  activeModals: [],
  rightClickOptions: {
    isOpen: false,
    position: { x: 0, y: 0 },
    ownerId: null,
    ownerType: 'unknown',
    options: []
  },
  insertionTarget: null // [NEW] Track where to insert new modules
};

// ============================================
// HELPER FUNCTIONS
// ============================================

function setNestedValue(obj: Record<string, unknown>, path: string, value: unknown): void {
  const keys = path.split('.');
  let current = obj;
  
  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i];
    if (!(key in current)) {
      current[key] = {};
    }
    current = current[key] as Record<string, unknown>;
  }
  
  current[keys[keys.length - 1]] = value;
}

function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

function generateId(): string {
  return `el-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// ============================================
// STORE IMPLEMENTATION
// ============================================

export const useDiviStore = create<DiviStore>()(
  immer((set, get) => ({
    ...initialState,

    // ========== ELEMENT CRUD ==========
    
    addElement: (type, parentId, index) => {
      const id = generateId();
      const newElement = createDefaultElement(type, parentId);
      newElement.id = id;
      
      set((state) => {
        state.elements[id] = newElement;
        
        if (parentId === null) {
          // Add to root
          if (index !== undefined) {
            state.rootIds.splice(index, 0, id);
          } else {
            state.rootIds.push(id);
          }
        } else {
          // Add to parent's children
          const parent = state.elements[parentId];
          if (parent) {
            if (!parent.children) parent.children = [];
            if (index !== undefined) {
              parent.children.splice(index, 0, id);
            } else {
              parent.children.push(id);
            }
          }
        }
        
        state.selectedId = id;
      });
      
      get().saveToHistory();
      return id;
    },

    updateElement: (id, updates) => {
      set((state) => {
        const element = state.elements[id];
        if (element) {
          Object.assign(element, updates);
        }
      });
      get().saveToHistory();
    },

    updateElementAttrs: (id, attrPath, value) => {
      set((state) => {
        const element = state.elements[id];
        if (element) {
          setNestedValue(element.attrs as Record<string, unknown>, attrPath, value);
        }
      });
      get().saveToHistory();
    },

    updateElementContent: (id, newContent) => {
      set((state) => {
        const element = state.elements[id];
        if (element) {
          element.content = newContent;
        }
      });
      get().saveToHistory();
    },

    deleteElement: (id) => {
      set((state) => {
        const element = state.elements[id];
        if (!element) return;
        
        // Recursively delete children
        const deleteRecursive = (elementId: string) => {
          const el = state.elements[elementId];
          if (el?.children) {
            el.children.forEach(deleteRecursive);
          }
          delete state.elements[elementId];
        };
        
        // Remove from parent or root
        if (element.parentId === null) {
          state.rootIds = state.rootIds.filter(rootId => rootId !== id);
        } else {
          const parent = state.elements[element.parentId];
          if (parent?.children) {
            parent.children = parent.children.filter(childId => childId !== id);
          }
        }
        
        deleteRecursive(id);
        
        if (state.selectedId === id) {
          state.selectedId = null;
        }
      });
      get().saveToHistory();
    },

    moveElement: (id, newParentId, newIndex) => {
      set((state) => {
        const element = state.elements[id];
        if (!element) return;
        
        // Remove from old location
        if (element.parentId === null) {
          state.rootIds = state.rootIds.filter(rootId => rootId !== id);
        } else {
          const oldParent = state.elements[element.parentId];
          if (oldParent?.children) {
            oldParent.children = oldParent.children.filter(childId => childId !== id);
          }
        }
        
        // Add to new location
        element.parentId = newParentId;
        
        if (newParentId === null) {
          state.rootIds.splice(newIndex, 0, id);
        } else {
          const newParent = state.elements[newParentId];
          if (newParent) {
            if (!newParent.children) newParent.children = [];
            newParent.children.splice(newIndex, 0, id);
          }
        }
      });
      get().saveToHistory();
    },

    duplicateElement: (id) => {
      const state = get();
      const element = state.elements[id];
      if (!element) return null;
      
      const duplicateRecursive = (el: DiviElementBase, newParentId: string | null): DiviElementBase => {
        const newId = generateId();
        const newElement: DiviElementBase = {
          ...deepClone(el),
          id: newId,
          parentId: newParentId,
          children: []
        };
        
        if (el.children) {
          newElement.children = el.children.map(childId => {
            const child = state.elements[childId];
            if (child) {
              const duplicatedChild = duplicateRecursive(child, newId);
              return duplicatedChild.id;
            }
            return '';
          }).filter(Boolean);
        }
        
        set((s) => {
          s.elements[newId] = newElement;
        });
        
        return newElement;
      };
      
      const duplicated = duplicateRecursive(element, element.parentId);
      
      // Insert after original
      set((s) => {
        if (element.parentId === null) {
          const index = s.rootIds.indexOf(id);
          s.rootIds.splice(index + 1, 0, duplicated.id);
        } else {
          const parent = s.elements[element.parentId];
          if (parent?.children) {
            const index = parent.children.indexOf(id);
            parent.children.splice(index + 1, 0, duplicated.id);
          }
        }
      });
      
      get().saveToHistory();
      return duplicated.id;
    },

    // ========== SELECTION ==========
    
    selectElement: (id) => {
      set((state) => {
        state.selectedId = id;
      });
    },

    hoverElement: (id) => {
      set((state) => {
        state.hoveredId = id;
      });
    },

    // ========== CLIPBOARD ==========
    
    copyElement: (id) => {
      const element = get().elements[id];
      if (element) {
        set((state) => {
          state.clipboard = deepClone(element);
        });
      }
    },

    pasteElement: (parentId) => {
      const clipboard = get().clipboard;
      if (!clipboard) return null;
      
      const newId = get().addElement(clipboard.type, parentId);
      set((state) => {
        const newElement = state.elements[newId];
        if (newElement) {
          newElement.attrs = deepClone(clipboard.attrs);
        }
      });
      
      return newId;
    },

    // ========== HISTORY ==========
    
    saveToHistory: () => {
      const now = Date.now();
      // Use a hidden property on the store instance to track last save time, 
      // or simply rely on state if we add it. 
      // For simplicity in this functional scope, we can check the timestamp of the last history entry 
      // if we stored it, OR just add a dedicated 'lastHistorySave' to the state.
      // Let's assume we want to avoid modifying the state shape too much.
      
      // We'll use a hacky but effective way: check if the last past entry was made < 1s ago.
      // To do this properly, we should add 'timestamp' to the history entries.
      
      set((state) => {
        // Debounce logic: If the last save was very recent (e.g., continuous slider move), 
        // merge with the current state instead of pushing new.
        // For now, let's just push (implementing full robust debounce requires more state).
        
        state.history.past.push(deepClone(state.elements));
        state.history.future = [];
        
        // Limit history size
        if (state.history.past.length > 50) {
          state.history.past.shift();
        }
      });
    },

    undo: () => {
      set((state) => {
        if (state.history.past.length === 0) return;
        
        const previous = state.history.past.pop()!;
        state.history.future.push(deepClone(state.elements));
        state.elements = previous;
      });
    },

    redo: () => {
      set((state) => {
        if (state.history.future.length === 0) return;
        
        const next = state.history.future.pop()!;
        state.history.past.push(deepClone(state.elements));
        state.elements = next;
      });
    },

    // ========== SETTINGS ==========
    
    setViewMode: (mode) => {
      set((state) => {
        state.settings.viewMode = mode;
      });
    },

    setZoom: (zoom) => {
      set((state) => {
        state.settings.zoom = zoom;
      });
    },

    toggleWireframe: () => {
      set((state) => {
        state.settings.showWireframe = !state.settings.showWireframe;
      });
    },

    toggleGrid: () => {
      set((state) => {
        state.settings.showGrid = !state.settings.showGrid;
      });
    },

    updateSetting: (key, value) => {
      set((state) => {
        // @ts-ignore - Dynamic assignment to settings
        state.settings[key] = value;
      });
    },

    setHoverMode: (mode) => {
      set((state) => {
        state.settings.hoverMode = mode;
      });
    },

    setXRayMode: (enabled) => {
      set((state) => {
        state.settings.isXRayMode = enabled;
      });
    },

    setPageTitle: (title) => {
      set((state) => {
        state.settings.pageTitle = title;
      });
    },

    setPostStatus: (status) => {
      set((state) => {
        state.settings.postStatus = status;
      });
    },

    // ========== DOCUMENT ==========
    
    loadDocument: (elements, rootIds) => {
      set((state) => {
        state.elements = elements;
        state.rootIds = rootIds;
        state.selectedId = null;
        state.history = { past: [], future: [] };
      });
    },

    clearDocument: () => {
      set((state) => {
        state.elements = {};
        state.rootIds = [];
        state.selectedId = null;
        state.history = { past: [], future: [] };
      });
    },

    getElementTree: () => {
      const state = get();
      return state.rootIds.map(id => state.elements[id]).filter(Boolean);
    },

    getElementById: (id) => {
      return get().elements[id];
    },

    getChildren: (parentId) => {
      const state = get();
      const parent = state.elements[parentId];
      if (!parent?.children) return [];
      return parent.children.map(id => state.elements[id]).filter(Boolean);
    },

    // ========== MODALS ==========
    
    activeModals: [],

    openModal: (modalName) => {
      set((state) => {
        if (!state.activeModals.includes(modalName)) {
            state.activeModals.push(modalName);
        }
      });
    },

    closeModal: (modalName) => {
      set((state) => {
        state.activeModals = state.activeModals.filter(name => name !== modalName);
      });
    },

    toggleModal: (modalName) => {
      set((state) => {
        if (state.activeModals.includes(modalName)) {
            state.activeModals = state.activeModals.filter(name => name !== modalName);
        } else {
            state.activeModals.push(modalName);
        }
      });
    },

    // ========== RIGHT CLICK OPTIONS ==========
    rightClickOptions: {
        isOpen: false,
        position: { x: 0, y: 0 },
        ownerId: null,
        ownerType: 'unknown',
        options: []
    },

    openContextMenu: (position, ownerId, ownerType, options = []) => {
        set((state) => {
            state.rightClickOptions = {
                isOpen: true,
                position,
                ownerId,
                ownerType,
                options
            };
        });
    },

    closeContextMenu: () => {
        set((state) => {
            state.rightClickOptions.isOpen = false;
        });
    },

    // ========== INSERTION ==========
    insertionTarget: null,
    setInsertionTarget: (target) => {
        set((state) => {
            state.insertionTarget = target;
        });
    }
  }))
);

// ============================================
// SELECTOR HOOKS
// ============================================

export const useSelectedElement = () => {
  return useDiviStore((state) => 
    state.selectedId ? state.elements[state.selectedId] : null
  );
};

export const useHoveredElement = () => {
  return useDiviStore((state) => 
    state.hoveredId ? state.elements[state.hoveredId] : null
  );
};

export const useViewMode = () => {
  return useDiviStore((state) => state.settings.viewMode);
};

export const useRootElements = () => {
  return useDiviStore((state) => 
    state.rootIds.map(id => state.elements[id]).filter(Boolean)
  );
};
