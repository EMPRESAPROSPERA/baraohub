export type DiviViewMode = 'desktop' | 'tablet' | 'phone';
export type DiviNodeType = 'section' | 'row' | 'column' | 'module' | 'text' | 'image' | 'button' | 'blurb' | 'divider' | 'code';

export interface DiviNodeAttrs {
  [key: string]: unknown;
}

export interface DiviNode {
  id: string;
  type: DiviNodeType; // simplified for now
  attrs: DiviNodeAttrs;
  children?: string[]; // IDs of children
  parentId?: string | null;
}

export interface DiviStore {
  nodes: Record<string, DiviNode>;
  rootIds: string[];
  selectedId: string | null;
  hoveredId: string | null;
  viewMode: DiviViewMode;
  
  // Actions
  selectElement: (id: string | null) => void;
  hoverElement: (id: string | null) => void;
  updateElement: (id: string, attrs: Partial<DiviNodeAttrs>) => void;
  addElement: (type: DiviNodeType, parentId: string | null) => string;
  moveElement: (id: string, fromParentId: string, toParentId: string, index: number) => void;
  deleteElement: (id: string) => void;
  setViewMode: (mode: DiviViewMode) => void;
  undo: () => void;
  redo: () => void;
}
