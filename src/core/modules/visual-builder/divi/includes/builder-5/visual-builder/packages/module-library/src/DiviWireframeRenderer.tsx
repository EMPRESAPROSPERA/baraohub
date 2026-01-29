import React from 'react';
import { DiviElementBase, ElementType } from '../../data-store/types/divi-types';
import { useDiviStore } from '../../data-store/src/document-store';
import { DiviIcon } from '../../ui-library/src/DiviIcon';

interface DiviWireframeRendererProps {
    element: DiviElementBase;
    isSelected?: boolean;
    onSelect?: (id: string) => void;
}

export const DiviWireframeRenderer: React.FC<DiviWireframeRendererProps> = ({ 
    element, 
    isSelected,
    onSelect 
}) => {
    const elements = useDiviStore((state) => state.elements);
    const children = element.children?.map(id => elements[id]).filter(Boolean) || [];

    const handleClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        onSelect?.(element.id);
    };

    const getTypeColor = (type: ElementType) => {
        if (type === 'section') return 'var(--divi-section-color, #326bff)';
        if (type === 'row') return 'var(--divi-row-color, #0acfa0)';
        if (type === 'column') return '#ddd'; // Columns internal in wireframe often
        return 'var(--divi-module-color, #222c39)';
    };

    const baseStyle: React.CSSProperties = {
        padding: '10px',
        marginBottom: '10px',
        backgroundColor: '#fff',
        border: `1px solid ${isSelected ? getTypeColor(element.type) : '#eee'}`,
        position: 'relative',
        borderRadius: '3px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
    };

    const labelStyle: React.CSSProperties = {
        backgroundColor: getTypeColor(element.type),
        color: '#fff',
        padding: '4px 8px',
        borderRadius: '3px',
        fontSize: '11px',
        fontWeight: 600,
        display: 'inline-block',
        marginBottom: '8px',
        textTransform: 'uppercase'
    };

    // Columns in wireframe are often just layout containers
    if (element.type === 'column') {
        return (
            <div style={{ flex: 1, minHeight: '50px', padding: '4px', border: '1px dashed #eee', margin: '0 4px' }}>
                {children.map(child => (
                    <DiviWireframeRenderer 
                        key={child.id} 
                        element={child}
                        isSelected={false} // Todo: pass actual selection state
                        onSelect={onSelect}
                    />
                ))}
            </div>
        );
    }

    if (element.type === 'row') {
        return (
            <div style={{ ...baseStyle, backgroundColor: '#f9f9f9', display: 'flex' }} onClick={handleClick}>
                 <div style={{ position: 'absolute', top: '-10px', left: '10px', ...labelStyle }}>Row</div>
                 {children.map(child => (
                    <DiviWireframeRenderer 
                        key={child.id} 
                        element={child}
                         isSelected={false}
                         onSelect={onSelect}
                    />
                ))}
            </div>
        );
    }

    if (element.type === 'section') {
         return (
            <div style={{ ...baseStyle, backgroundColor: '#f0f2f5', padding: '20px' }} onClick={handleClick}>
                 <div style={{ ...labelStyle }}>Section</div>
                 {children.map(child => (
                    <DiviWireframeRenderer 
                        key={child.id} 
                        element={child}
                         isSelected={false}
                         onSelect={onSelect}
                    />
                ))}
            </div>
        );
    }

    // Module
    return (
        <div style={baseStyle} onClick={handleClick}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ ...labelStyle, marginBottom: 0 }}>{element.type}</div>
                    <span style={{ fontSize: '12px', color: '#666' }}>Module Label</span>
                </div>
                <div style={{ color: '#ccc' }}>
                    <DiviIcon name="settings" />
                </div>
            </div>
        </div>
    );
};
