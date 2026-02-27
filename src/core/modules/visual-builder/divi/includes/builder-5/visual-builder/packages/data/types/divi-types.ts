export type ElementType = 'section' | 'row' | 'row-inner' | 'column' | 'column-inner' | 'module' | 'text' | 'image' | 'button' | 'blurb' | 'divider' | 'code';

export interface DiviElementAttrs {
  [key: string]: unknown;
}

export interface DiviElementBase {
  id: string;
  type: ElementType;
  attrs: DiviElementAttrs;
  children?: string[];
  parentId: string | null;
}

export interface DiviSection extends DiviElementBase {
  type: 'section';
}

export interface DiviRow extends DiviElementBase {
  type: 'row' | 'row-inner';
}

export interface DiviColumn extends DiviElementBase {
  type: 'column';
}

export interface DiviDocumentState {
  elements: Record<string, DiviElementBase>;
  rootIds: string[];
  selectedId: string | null;
  hoveredId: string | null;
  clipboard: DiviElementBase | null;
  history: {
    past: Record<string, DiviElementBase>[];
    future: Record<string, DiviElementBase>[];
  };
  settings: {
    viewMode: 'desktop' | 'tablet' | 'phone';
    zoom: number;
    showWireframe: boolean;
    showGrid: boolean;
  }
}

// Type Guards
export function isSection(element: DiviElementBase): boolean {
  return element.type === 'section';
}

export function isRow(element: DiviElementBase): boolean {
  return element.type === 'row';
}

export function isColumn(element: DiviElementBase): boolean {
  return element.type === 'column';
}
