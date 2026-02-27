/**
 * Divi Element Renderer
 * Main component that renders any Divi element based on its type
 */

import React, { useMemo } from 'react';
import { DiviElementBase, ElementType, isColumn, isRow, isSection } from '../../data-store/types/divi-types';
import { useDiviStore } from '../../data-store/src/document-store';
import { generateClassName, generateElementStyles, getColumnWidth, getResponsiveValue } from '../../support/src/style-generator';
import { Icon } from '../../icon-library/src/Icon';
import { getContextMenuOptions } from '../../app-ui/src/utils/ContextMenuUtils'; // Import context menu generator
// ... imports ...
import { DiviSectionRenderer } from './renderers/SectionRenderer';
import { DiviRowRenderer } from './renderers/RowRenderer';
import { DiviColumnRenderer } from './renderers/ColumnRenderer';
import { DiviTextRenderer } from './renderers/TextRenderer';
import { DiviImageRenderer } from './renderers/ImageRenderer';
import { DiviButtonRenderer } from './renderers/ButtonRenderer';
import { DiviBlurbRenderer } from './renderers/BlurbRenderer';
import { DiviDividerRenderer } from './renderers/DividerRenderer';
import { DiviPlaceholderRenderer } from './renderers/PlaceholderRenderer';
import { DiviWireframeRenderer } from './DiviWireframeRenderer';
import { SortableItem } from './components/dnd/SortableItem'; // Updated import

const MODULE_RENDERERS: unknown = {
  section: DiviSectionRenderer,
  row: DiviRowRenderer,
  column: DiviColumnRenderer,
  text: DiviTextRenderer,
  image: DiviImageRenderer,
  button: DiviButtonRenderer,
  blurb: DiviBlurbRenderer,
  divider: DiviDividerRenderer,
  // Add others as implemented
};

// Recursive component to render children by ID
const ConnectedElementRenderer: React.FC<{ id: string; index: number; viewMode: unknown; isWireframe: boolean }> = ({ id, index, viewMode, isWireframe }) => {
  const element = useDiviStore((state) => state.elements[id]);
  const selectedId = useDiviStore((state) => state.selectedId);
  const hoveredId = useDiviStore((state) => state.hoveredId);
  const selectElement = useDiviStore((state) => state.selectElement);
  const hoverElement = useDiviStore((state) => state.hoverElement);

  if (!element) return null;

  return (
    <DiviElementRenderer
      element={element}
      index={index}
      isSelected={selectedId === id}
      isHovered={hoveredId === id}
      viewMode={viewMode}
      isWireframe={isWireframe}
      onSelect={selectElement}
      onHover={hoverElement}
    />
  );
};


interface ElementRendererProps {
  element: DiviElementBase;
  index?: number; // Added index
  isSelected?: boolean;
  isHovered?: boolean;
  viewMode?: 'desktop' | 'tablet' | 'phone';
  isWireframe?: boolean;
  isOverlay?: boolean; // New prop for drag ghost
  onSelect?: (id: string) => void;
  onHover?: (id: string | null) => void;
}

import { BuilderControls } from './components/ui/BuilderControls';

// ... imports ...

export const DiviElementRenderer: React.FC<ElementRendererProps> = ({
  element,
  index = 0,
  isSelected,
  isHovered,
  viewMode,
  isWireframe = false,
  isOverlay = false,
  onSelect,
  onHover,
}) => {
  const moveElement = useDiviStore((state) => state.moveElement);
  const deleteElement = useDiviStore((state) => state.deleteElement);
  const duplicateElement = useDiviStore((state) => state.duplicateElement);
  const addElement = useDiviStore((state) => state.addElement);
  const selectElement = useDiviStore((state) => state.selectElement);

  // Wireframe check
  if (isWireframe) {
    return (
        <DiviWireframeRenderer 
            element={element} 
            isSelected={isSelected} 
            onSelect={onSelect} 
        />
    );
  }

  // Structural elements (Section, Row, Column)
  if (isSection(element)) {
    return (
      <SortableItem
        id={element.id}
        index={index}
        parentId={element.parentId}
        type="section"
      >
        <div className="group relative">
            {!isOverlay && (
                <BuilderControls
                    type="section"
                    onSettings={(e) => { e.stopPropagation(); selectElement(element.id); }}
                    onDuplicate={(e) => { e.stopPropagation(); duplicateElement(element.id); }}
                    onDelete={(e) => { e.stopPropagation(); deleteElement(element.id); }}
                    onAdd={(e) => { 
                        e.stopPropagation(); 
                        useDiviStore.getState().setInsertionTarget({ parentId: element.parentId, index: index + 1 });
                        useDiviStore.getState().openModal('insert-section');
                    }}
                />
            )}
            <DiviSectionRenderer
                element={element}
                isSelected={isSelected}
                isHovered={isHovered}
                viewMode={viewMode}
                onSelect={onSelect}
                onHover={onHover}
            >
                {element.children?.map(childId => (
                    <ConnectedElementRenderer key={childId} id={childId} index={element.children?.indexOf(childId) ?? 0} viewMode={viewMode} isWireframe={isWireframe} />
                ))}
            </DiviSectionRenderer>
        </div>
      </SortableItem>
    );
  }

  if (isRow(element)) {
    return (
      <SortableItem
        id={element.id}
        index={index}
        parentId={element.parentId}
        type="row"
      >
        <div className="group relative">
             {!isOverlay && (
                <BuilderControls
                    type="row"
                    onSettings={(e) => { e.stopPropagation(); selectElement(element.id); }}
                    onDuplicate={(e) => { e.stopPropagation(); duplicateElement(element.id); }}
                    onDelete={(e) => { e.stopPropagation(); deleteElement(element.id); }}
                    onAdd={(e) => { 
                        e.stopPropagation(); 
                        useDiviStore.getState().setInsertionTarget({ parentId: element.parentId, index: index + 1 });
                        useDiviStore.getState().openModal('insert-row');
                    }}
                />
            )}
            <DiviRowRenderer
                element={element}
                isSelected={isSelected}
                isHovered={isHovered}
                viewMode={viewMode}
                onSelect={onSelect}
                onHover={onHover}
            >
                {element.children?.map(childId => (
                    <ConnectedElementRenderer key={childId} id={childId} index={element.children?.indexOf(childId) ?? 0} viewMode={viewMode} isWireframe={isWireframe} />
                ))}
            </DiviRowRenderer>
        </div>
      </SortableItem>
    );
  }

  if (isColumn(element)) {
    return (
      <DiviColumnRenderer
        element={element}
        isSelected={isSelected}
        isHovered={isHovered}
        viewMode={viewMode}
        onSelect={onSelect}
        onHover={onHover}
      >
        {element.children?.map((childId, idx) => (
             <React.Fragment key={childId}>
                 <ConnectedElementRenderer id={childId} index={idx} viewMode={viewMode} isWireframe={isWireframe} />
                 {/* Insertion Point After Each Module */}
                 <div className="et-vb-insert-module" style={{ height: '10px', width: '100%', position: 'relative', zIndex: 5, display: 'flex', justifyContent: 'center', alignItems: 'center', opacity: 0, transition: 'opacity 0.2s' }} onMouseEnter={e => e.currentTarget.style.opacity = '1'} onMouseLeave={e => e.currentTarget.style.opacity = '0'}>
                     <button 
                        className="et-vb-button-insert"
                        onClick={(e) => {
                            e.stopPropagation();
                            import('../../data-store/src/document-store').then(({ useDiviStore }) => {
                                const store = useDiviStore.getState();
                                store.setInsertionTarget({ parentId: element.id, index: idx + 1 });
                                store.openModal('insert-module');
                            });
                        }}
                        style={{ width: '24px', height: '24px', borderRadius: '50%', background: '#666', border: 'none', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        title="Add Module"
                     >
                         +
                     </button>
                 </div>
             </React.Fragment>
        ))}
        {/* Initial Empty State or Bottom Button handled by container padding/logic usually, 
            but strictly adding between children here. If empty, the ColumnRenderer usually shows a placeholder. */}
      </DiviColumnRenderer>
    );
  }

  // Content modules
  const ModuleRenderer = MODULE_RENDERERS[element.type];
  if (ModuleRenderer) {
    const handleContextMenu = (e: React.MouseEvent) => {
        if (isOverlay) return;
        e.preventDefault();
        e.stopPropagation();
        
        const openContextMenu = useDiviStore.getState().openContextMenu;
        const options = getContextMenuOptions(
            element.id, 
            'module', // Treat all these as modules for now
            element.type.charAt(0).toUpperCase() + element.type.slice(1) // Capitalize label
        );
        
        openContextMenu({ x: e.clientX, y: e.clientY }, element.id, 'module', options);
    };

    const content = (
        <div 
            style={{ position: 'relative' }} 
            className={`group relative ${isHovered || isSelected ? 'et-vb-module-hover-container' : ''}`}
            onContextMenu={handleContextMenu}
        > 
             {!isOverlay && (
                 <div className="group-hover:block hidden">
                    <BuilderControls
                        type="module"
                        label={element.type.replace('et_pb_', '')}
                        onSettings={(e) => { e.stopPropagation(); selectElement(element.id); }}
                        onDuplicate={(e) => { e.stopPropagation(); duplicateElement(element.id); }}
                        onDelete={(e) => { e.stopPropagation(); deleteElement(element.id); }}
                        onAdd={(e) => { 
                            e.stopPropagation(); 
                            // Add module after this one
                            // Need parent ref to know where to insert, but this is inside the module.
                            // element.parentId is available.
                            // Index? Need to find index. passed as prop 'index'
                             useDiviStore.getState().setInsertionTarget({ parentId: element.parentId, index: index + 1 });
                             useDiviStore.getState().openModal('insert-module');
                        }}
                    />
                 </div>
             )}
            <ModuleRenderer
                element={element}
                isSelected={isSelected}
                isHovered={isHovered}
                viewMode={viewMode}
                onSelect={onSelect}
                onHover={onHover}
            />
        </div>
    );

    // If overlay, return content without SortableItem wrapper
    if (isOverlay) {
        return <div className="et-fb-drag-overlay">{content}</div>;
    }

    return (
      <SortableItem 
        id={element.id}
        index={index}
        parentId={element.parentId}
        type="module" // Hardcoded for content modules
      >
        {content}
      </SortableItem>
    );
  }

  // Fallback to placeholder
  return (
    <DiviPlaceholderRenderer
      element={element}
      isSelected={isSelected}
      isHovered={isHovered}
      viewMode={viewMode}
      onSelect={onSelect}
      onHover={onHover}
    />
  );
};

// ============================================
// DOCUMENT RENDERER
// ============================================

interface DiviDocumentRendererProps {
  viewMode?: 'desktop' | 'tablet' | 'phone';
  isWireframe?: boolean;
  onSelect?: (id: string | null) => void;
}

export const DiviDocumentRenderer: React.FC<DiviDocumentRendererProps> = ({ viewMode = 'desktop', isWireframe = false }) => {
  // Use separate selectors to avoid creating new arrays on every render
  const rootIds = useDiviStore((state) => state.rootIds);
  const elements = useDiviStore((state) => state.elements);
  const selectedId = useDiviStore((state) => state.selectedId);
  const hoveredId = useDiviStore((state) => state.hoveredId);
  const selectElement = useDiviStore((state) => state.selectElement);
  const hoverElement = useDiviStore((state) => state.hoverElement);

  // Memoize the root elements array
  const rootElements = useMemo(
    () => rootIds.map(id => elements[id]).filter(Boolean),
    [rootIds, elements]
  );

  return (
    <div className="et-fb-page-content">
      {rootElements.map((element) => (
        <DiviElementRenderer
          key={element.id}
          element={element}
          isSelected={selectedId === element.id}
          isHovered={hoveredId === element.id}
          viewMode={viewMode}
          isWireframe={isWireframe}
          onSelect={selectElement}
          onHover={hoverElement}
        />
      ))}
    </div>
  );
};
