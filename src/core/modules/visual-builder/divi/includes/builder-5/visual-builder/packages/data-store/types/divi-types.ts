export type ElementType = 'section' | 'row' | 'row-inner' | 'column' | 'column-inner' | 'module' | 'text' | 'image' | 'button' | 'blurb' | 'divider' | 'code';

export type ViewMode = 'desktop' | 'tablet' | 'phone';
export type HoverMode = 'active' | 'parent' | 'none';

export interface DiviElementAttrs {
  [key: string]: unknown;
}

export interface DiviElementBase {
  id: string;
  type: ElementType;
  attrs: DiviElementAttrs;
  children?: string[];
  parentId: string | null;
  content?: string; // For inner content (text modules)
}

export interface DragItem {
  id: string;
  index: number;
  type: string;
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


// Right Click Options
export interface RightClickOption {
    name: string;
    label: string;
    icon?: string;
    shortcut?: string[]; // e.g. ['Cmd', 'C']
    onClick?: () => void;
    children?: RightClickOption[];
    type?: 'separator' | 'option'; // simplified
    checked?: boolean;
    disabled?: boolean;
}

export interface RightClickState {
    isOpen: boolean;
    position: { x: number; y: number };
    ownerId: string | null;
    ownerType: 'module' | 'section' | 'row' | 'unknown';
    options: RightClickOption[];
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
    viewMode: ViewMode;
    zoom: number;
    showWireframe: boolean;
    showGrid: boolean;
    isXRayMode: boolean;
    hoverMode: HoverMode;
    pageTitle: string;
    postStatus?: 'publish' | 'draft' | 'auto-draft' | 'pending' | 'private' | 'future' | 'trash';
    postTitle?: string;
    postExcerpt?: string;
    postImageUrl?: string;
    contentAreaBackgroundColor?: string;
    sectionBackgroundColor?: string;
    pageGutterWidth?: number;
    lightTextColor?: string;
    darkTextColor?: string;
    overflowX?: 'default' | 'hidden' | 'scroll' | 'auto' | 'visible';
    overflowY?: 'default' | 'hidden' | 'scroll' | 'auto' | 'visible';
    customCss?: string;
  };
  // Modals
  // Modals
  activeModals: string[];

  // Insertion
  insertionTarget: { parentId: string | null; index: number } | null;
  rightClickOptions: RightClickState;
}

// -- REVERSE ENGINEERED LIBRARY TYPES --
// Source: bundle.modals.ccc2294e.js (User Analysis)

export interface LibraryItemContent {
    context: "et_builder";
    data: {
        [key: string]: string; // "1": "[et_pb_section]..."
    };
    presets: Record<string, unknown>;
    global_colors: Record<string, unknown>;
    images: Record<string, unknown>; // url -> id mapping
}

export interface LibraryItem {
    id?: string; // Local ID or Cloud ID
    title: string;
    status: string; // "publish"
    width: string; // "fullwidth" | ""
    categories: number[];
    tags: number[];
    meta: {
        _et_pb_module_type?: string;
        _et_pb_row_layout?: string;
        "et-api-cloud-favorite"?: boolean;
        _thumbnail_id?: number | string; // Inferred from behavior
    };
    content: string; // JSON.stringify(LibraryItemContent)
    
    // UI Helpers (not in raw data but useful for UI)
    thumbnail?: string; 
    type?: 'layout' | 'module' | 'section' | 'row'; 
    scope?: 'global' | 'local';
}

// Type Guards
export function isSection(element: DiviElementBase): boolean {
  return element.type === 'section';
}

export function isRow(element: DiviElementBase): boolean {
  return element.type === 'row' || element.type === 'row-inner';
}

export function isColumn(element: DiviElementBase): boolean {
  return element.type === 'column' || element.type === 'column-inner';
}

