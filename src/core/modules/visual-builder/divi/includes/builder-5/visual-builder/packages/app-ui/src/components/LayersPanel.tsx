import React, { useState } from 'react';
import { useDiviStore } from '../../../data-store/src/document-store';
import { DiviElement } from '../../../data-store/types/divi-types';
import { Icon } from '../../../icon-library/src/Icon';
import '../../../assets/src/css/divi-layers.css';

interface LayersTreeItemProps {
    element: DiviElement;
    depth: number;
}

const LayersTreeItem: React.FC<LayersTreeItemProps> = ({ element, depth }) => {
    const selectedId = useDiviStore((state) => state.selectedId);
    const selectElement = useDiviStore((state) => state.selectElement);
    const [isExpanded, setIsExpanded] = useState(true);

    const isSelected = selectedId === element.id;
    const hasChildren = element.children && element.children.length > 0;

    const handleSelect = (e: React.MouseEvent) => {
        e.stopPropagation();
        selectElement(element.id);
    };

    const handleToggle = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsExpanded(!isExpanded);
    };

    // Mapping type to icon name (simplified)
    const getIconName = (type: string) => {
        if (type === 'section') return 'section'; // Need to verify if 'divi/section' exists or generic
        if (type === 'row') return 'row';
        if (type === 'column') return 'column';
        // For modules, generic or specific
        return 'module'; 
    };

    return (
        <div className="et-vb-layers-item-wrapper">
             <div 
                className={`et-vb-layers-item ${isSelected ? 'et-vb-layers-item--selected' : ''}`}
                style={{ paddingLeft: `${depth * 12 + 10}px` }}
                onClick={handleSelect}
             >
                <div className="et-vb-layers-item-content">
                    {hasChildren ? (
                        <div className="et-vb-layers-expand-toggle" onClick={handleToggle}>
                            <Icon name={isExpanded ? 'caret-down' : 'caret-right'} width={10} height={10} color="#888" />
                        </div>
                    ) : (
                        <div style={{ width: 10 }}></div> // Spacer
                    )}

                    {/* Icon placeholder - need to check DiviIcons for exact layer icons */}
                    <div className="et-vb-layers-icon">
                        <Icon name="modules" width={14} height={14} color="#888" /> 
                    </div>

                    <span className="et-vb-layers-label">
                        {element.props?.admin_label || element.type}
                    </span>
                </div>
             </div>

             {hasChildren && isExpanded && (
                 <div className="et-vb-layers-children">
                     {element.children!.map(child => (
                         <LayersTreeItem key={child.id} element={child} depth={depth + 1} />
                     ))}
                 </div>
             )}
        </div>
    );
};

export const LayersPanel: React.FC = () => {
    const scripts = useDiviStore((state) => state.scripts);

    return (
        <div className="et-vb-layers-panel">
            <div className="et-vb-layers-tree-container" style={{ overflowY: 'auto', height: 'calc(100% - 40px)' }}>
                {scripts.map(section => (
                    <LayersTreeItem key={section.id} element={section} depth={0} />
                ))}
                
                {scripts.length === 0 && (
                    <div style={{ padding: 20, textAlign: 'center', color: '#888' }}>
                        No structure found. Add a section to start.
                    </div>
                )}
            </div>
        </div>
    );
};
