export type NodeType = 'section' | 'row' | 'column' | 'module';

export interface BuilderNode {
  id: string;
  type: NodeType;
  moduleType?: string; // e.g., 'divi/text', 'divi/button' (only for modules)
  children: BuilderNode[];
  settings: Record<string, any>;
  metadata?: any; // Extra metadata if needed
  expanded?: boolean; // For layer view
  globalPresetId?: string; // ID of the global preset if this is a global module
}

export type BuilderTree = BuilderNode; // Root is usually a Section or a phantom root

export interface SelectionState {
  selectedId: string | null;
  selectedType: NodeType | null;
}

export interface ModuleProps {
    node: BuilderNode;
    isActive?: boolean;
    activeViewport?: 'desktop' | 'tablet' | 'mobile';
    content?: Record<string, any>;
    style?: React.CSSProperties;
    context?: any;
}
