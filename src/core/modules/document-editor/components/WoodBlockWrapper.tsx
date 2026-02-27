import React, { useLayoutEffect, useRef, useState } from 'react';
import { NodeViewWrapper } from '@tiptap/react';
// import { DiviToolbar, DiviAddButton } from '@/core/modules/visual-builder/divi';
import { WoodModulePicker } from './WoodModulePicker';
import { WoodContextMenu } from './WoodContextMenu';
import { DIVIDER_STYLES, DividerStyleKey } from './properties/WoodDividerSvgs';

import { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { Editor } from '@tiptap/react';

interface WoodBlockWrapperProps {
    node: ProseMirrorNode;
    selected: boolean;
    getPos: () => number;
    updateAttributes: (attrs: Record<string, unknown>) => void;
    deleteNode: () => void;
    children: React.ReactNode;
    className?: string; // Additional classes
    editor?: Editor; 
}

// Helper to resolve responsive/hover values -> simple DOM values
// In a real implementation this would read from a global ViewMode context
const getViewMode = () => 'desktop'; 

const resolve = (val: unknown) => {
    if (val === undefined || val === null) return undefined;
    if (typeof val !== 'object') return val;
    // It's a complex object
    const mode = getViewMode();
    // Handle HoverValue wrapper first
    const responsiveVal = val.default !== undefined ? val.default : val;
    
    if (typeof responsiveVal !== 'object') return responsiveVal;

    // Handle ResponsiveValue
    if (responsiveVal[mode] !== undefined) return responsiveVal[mode];
    return responsiveVal.desktop || undefined;
};


export const WoodBlockWrapper = ({ node, selected, getPos, updateAttributes, deleteNode, editor, children, className = '' }: WoodBlockWrapperProps) => {
    const attrs = node.attrs;
    const [showModuleMenu, setShowModuleMenu] = useState(false);
    const [showContextMenu, setShowContextMenu] = useState(false);
    const [contextMenuCoords, setContextMenuCoords] = useState({ x: 0, y: 0 });
    
    const anchorRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const nodeType = node.type.name;

    // Divi Color Logic
    const isSection = nodeType === 'woodSection';
    const isRow = nodeType === 'woodMultiColumnRow';
    const isModule = !isSection && !isRow;

    // Colors
    const SECTION_COLOR = '#2ea3f2'; // Blue
    const ROW_COLOR = '#3fb950';    // Green
    const MODULE_COLOR = '#4c5866'; // Grey

    const activeColor = isSection ? SECTION_COLOR : (isRow ? ROW_COLOR : MODULE_COLOR);

    // Resolve all attributes to their current view values
    const P = (key: string, fallback?: unknown) => resolve(attrs[key]) ?? fallback;
    // Special handling for legacy layout fallback
    const S = (key: string, layoutKey: string, fallback: number) => resolve(attrs[key]) ?? resolve(attrs.layout?.[layoutKey]) ?? fallback;

    // Alignment Logic
    const alignment = P('moduleAlignment');
    const getMarginLeft = () => {
        if (alignment === 'center') return 'auto';
        if (alignment === 'right') return 'auto';
        return `${S('marginLeft', 'marginLeft', 0)}px`;
    }
    const getMarginRight = () => {
        if (alignment === 'center') return 'auto';
        // if alignment is left, marginRight is usually 0 or user defined
        return `${S('marginRight', 'marginRight', 0)}px`;
    }

    // Transform Logic
    // Support both unified (WoodTransformControl) and specific (Legacy) keys
    const scaleX = P('transformScaleX') ?? (P('transformScale') ? P('transformScale') / 100 : 1);
    const scaleY = P('transformScaleY') ?? (P('transformScale') ? P('transformScale') / 100 : 1);
    const rotate = P('transformRotateZ') ?? P('transformRotate') ?? 0;
    const skewX = P('transformSkewX') ?? 0;
    const skewY = P('transformSkewY') ?? 0;
    const translateX = P('transformTranslateX') ?? 0;
    const translateY = P('transformTranslateY') ?? 0;
    
    const hasTransform = P('transformScale') !== undefined || P('transformTranslateX') !== undefined || P('transformRotate') !== undefined;

    const styles: React.CSSProperties = {
        // Spacing (Legacy fallback + Alignment)
        marginTop: `${S('marginTop', 'marginTop', 0)}px`,
        marginBottom: `${S('marginBottom', 'marginBottom', 15)}px`,
        marginLeft: getMarginLeft(),
        marginRight: getMarginRight(),
        
        // Dimensions
        width: P('width'),
        maxWidth: P('maxWidth'),
        minHeight: P('minHeight'),
        maxHeight: P('maxHeight'),
        height: P('height'),
        position: P('position') || 'relative',
        zIndex: P('zIndex') === 'auto' ? 'auto' : Number(P('zIndex')),
        overflow: P('overflow') || 'visible',
    };

    // Calculate Visibility (Opacity in Editor if disabled)
    const viewMode = getViewMode(); 
    const disabledOn = attrs.disabledOn || [];
    const isDisabled = disabledOn.includes(viewMode);
    if (isDisabled) {
        styles.opacity = 0.4;
        styles.filter = 'grayscale(100%)';
    }

    // Separate Background Styles from Content Styles
    const backgroundStyles: React.CSSProperties = {
        backgroundColor: P('backgroundColor') === 'transparent' ? 'transparent' : P('backgroundColor'),
        backgroundImage: P('backgroundImage') ? `url(${P('backgroundImage')})` : P('backgroundGradient'),
        backgroundSize: P('backgroundSize'),
        backgroundPosition: P('backgroundPosition'),
        backgroundRepeat: P('backgroundRepeat'),
        backgroundBlendMode: P('backgroundBlend') as unknown,
        borderRadius: `${P('radiusTopLeft') ?? 0}px ${P('radiusTopRight') ?? 0}px ${P('radiusBottomRight') ?? 0}px ${P('radiusBottomLeft') ?? 0}px`, // Radius applies to bg
    };

    const contentStyles: React.CSSProperties = {
        // Padding (Legacy fallback)
        paddingTop: `${S('paddingTop', 'paddingTop', 12)}px`,
        paddingBottom: `${S('paddingBottom', 'paddingBottom', 12)}px`,
        paddingLeft: `${S('paddingLeft', 'paddingLeft', 0)}px`,
        paddingRight: `${S('paddingRight', 'paddingRight', 0)}px`,

        // Background REMOVED (moved to layer)
        
        // Borders (Applied to wrapper or content? Divi applies to main element. If we separate bg, border usually goes on the container of both.
        // Let's keep border on content wrapper for now, or move to NodeViewWrapper if it encompasses everything. 
        // Divi applies border to the module container. Let's keep it here on the "visible" box.)
        // Actually, if background is separate, border should be around background? 
        // Let's apply border to the Background Layer or a common wrapper? 
        // If I put border on NodeViewWrapper, it might interfere with layout (margins).
        // Let's put border on the Background Layer to ensure it clips background.
    };
    
    // Move border to backgroundStyles to ensure consistency
    Object.assign(backgroundStyles, {
        borderTop: `${P('borderWidthTop') ?? 0}px ${P('borderStyle') ?? 'solid'} ${P('borderColor') ?? 'transparent'}`,
        borderRight: `${P('borderWidthRight') ?? 0}px ${P('borderStyle') ?? 'solid'} ${P('borderColor') ?? 'transparent'}`,
        borderBottom: `${P('borderWidthBottom') ?? 0}px ${P('borderStyle') ?? 'solid'} ${P('borderColor') ?? 'transparent'}`,
        borderLeft: `${P('borderWidthLeft') ?? 0}px ${P('borderStyle') ?? 'solid'} ${P('borderColor') ?? 'transparent'}`,
        boxShadow: (P('boxShadowBlur') > 0 || P('boxShadowSpread') > 0 || P('boxShadowColor'))
            ? `${P('boxShadowPosition') === 'inner' ? 'inset ' : ''}${P('boxShadowHorizontal') ?? 0}px ${P('boxShadowVertical') ?? 0}px ${P('boxShadowBlur') ?? 0}px ${P('boxShadowSpread') ?? 0}px ${P('boxShadowColor')}`
            : 'none',
    });

    // Content Styles remainder
    const innerContentStyles: React.CSSProperties = {
        ...contentStyles,
        // Filters
        filter: (P('filterOpacity') !== undefined || P('filterBlur') !== undefined) ? `hue-rotate(${P('filterHueRotate') ?? 0}deg) saturate(${P('filterSaturate') ?? 100}%) brightness(${P('filterBrightness') ?? 100}%) contrast(${P('filterContrast') ?? 100}%) invert(${P('filterInvert') ?? 0}%) sepia(${P('filterSepia') ?? 0}%) opacity(${P('filterOpacity') ?? 100}%) blur(${P('filterBlur') ?? 0}px)` : undefined,
        mixBlendMode: (P('mixBlendMode') || P('filterBlendMode')) as unknown,

        // Transform
        transform: hasTransform ? `translate(${translateX}px, ${translateY}px) scale(${scaleX}, ${scaleY}) rotate(${rotate}deg) skew(${skewX}deg, ${skewY}deg)` : undefined,
        transformOrigin: P('transformOrigin') ?? `${P('transformOriginX') ?? '50%'} ${P('transformOriginY') ?? '50%'}`,

        // Typography (Body - Inherited)
        fontFamily: P('bodyFont'),
        fontSize: P('bodyFontSize'),
        color: P('bodyTextColor'),
        lineHeight: P('bodyLineHeight'),
        letterSpacing: P('bodyLetterSpacing'),
        fontWeight: P('bodyFontWeight'),
        textAlign: P('textOrientation') as unknown,
        fontStyle: P('bodyFontStyle') as unknown,
        textDecoration: P('bodyTextDecoration') as unknown,
    };

    // Apply Custom CSS
    const customCssMain = P('customCssMain') || P('customCss');
    const customCssBefore = P('customCssBefore');
    const customCssAfter = P('customCssAfter');
    
    useLayoutEffect(() => {
        if (contentRef.current && customCssMain) {
            const existingStyle = contentRef.current.getAttribute('style') || '';
            const cssToApply = customCssMain.trim();
            if (!existingStyle.includes(cssToApply)) {
                 contentRef.current.setAttribute('style', existingStyle + '; ' + cssToApply);
            }
        }
    }, [customCssMain, styles]);

    // Generate Dynamic CSS for Headers, Lists, Text Shadow, Links AND Pseudo-Elements
    const nodeId = `wood-node-${getPos()}`;
    
    // Text Shadow CSS
    const textShadowH = P('textShadowHorizontal') || 0;
    const textShadowV = P('textShadowVertical') || 0;
    const textShadowB = P('textShadowBlur') || 0;
    const textShadowC = P('textShadowColor') || 'rgba(0,0,0,0.3)';
    const hasTextShadow = textShadowH !== 0 || textShadowV !== 0 || textShadowB !== 0;
    const textShadowCSS = hasTextShadow ? `text-shadow: ${textShadowH}px ${textShadowV}px ${textShadowB}px ${textShadowC};` : '';
    
    const dynamicStyles = NodeViewWrapper ? `
        #${nodeId} h1, #${nodeId} h2, #${nodeId} h3, 
        #${nodeId} h4, #${nodeId} h5, #${nodeId} h6 {
            font-family: ${P('headerFont')};
            font-weight: ${P('headerFontWeight')};
            font-style: ${P('headerFontStyle') || 'normal'};
            text-decoration: ${P('headerTextDecoration') || 'none'};
            text-align: ${P('headerTextOrientation') || 'inherit'};
            color: ${P('headerTextColor')};
            line-height: ${P('headerLineHeight')};
            letter-spacing: ${P('headerLetterSpacing')};
            ${textShadowCSS}
        }
        #${nodeId} ${P('headerLevel')} {
             font-size: ${P('headerFontSize')};
        }
        #${nodeId} ul {
            list-style-type: ${P('ulType')};
            list-style-position: ${P('ulPosition')};
            padding-left: ${P('ulItemIndent')};
        }
        #${nodeId} ol {
            list-style-type: ${P('olType')};
            list-style-position: ${P('olPosition')};
            padding-left: ${P('olItemIndent')};
        }
        #${nodeId} a {
            color: ${P('linkColor') || '#2563eb'};
            text-decoration: ${P('linkDecoration') || 'underline'};
        }
        #${nodeId} a:hover {
            color: ${P('linkHoverColor') || '#1d4ed8'};
            text-decoration: ${P('linkHoverDecoration') || 'underline'};
        }
        ${customCssBefore ? `#${nodeId} .wood-content::before { ${customCssBefore} }` : ''}
        ${customCssAfter ? `#${nodeId} .wood-content::after { ${customCssAfter} }` : ''}
    ` : '';

    const renderDivider = (type: 'Top' | 'Bottom') => {
        const prefix = `divider${type}`;
        const styleKey = P(`${prefix}Style`) as DividerStyleKey;
        if (!styleKey || styleKey === 'none' || !DIVIDER_STYLES[styleKey]) return null;
        
        const def = DIVIDER_STYLES[styleKey];
        const height = P(`${prefix}Height`) || 100;
        const color = P(`${prefix}Color`) || '#ffffff';
        const flipH = P(`${prefix}FlipH`);
        const flipV = P(`${prefix}FlipV`);
        const arrangement = P(`${prefix}Arrangement`); 
        
        // Z-Index: Below = Higher than BG(0) but lower than Content(10). Say 5.
        // Above = Higher than Content(10). Say 20.
        const zIndex = arrangement === 'above' ? 20 : 5; 
        
        // Transform Logic:
        // Top Default: No Flip.
        // Bottom Default: Vertical Flip (Standard Divi behavior implies bottom dividers mirroring top).
        // User Flip applies on top of default.
        
        const scaleX = flipH ? -1 : 1;
        const scaleY = type === 'Bottom' ? (flipV ? 1 : -1) : (flipV ? -1 : 1);

        return (
            <div 
                className="absolute left-0 right-0 overflow-hidden pointer-events-none"
                style={{
                    top: type === 'Top' ? 0 : undefined,
                    bottom: type === 'Bottom' ? 0 : undefined,
                    height: `${height}px`,
                    zIndex,
                }}
            >
                 <svg 
                    viewBox={def.viewBox} 
                    preserveAspectRatio="none" 
                    className="w-full h-full block"
                    style={{
                        fill: color,
                        transform: `scale(${scaleX}, ${scaleY})`,
                        transformOrigin: 'center'
                    }}
                 >
                     <path d={def.path} />
                 </svg>
            </div>
        );
    };

    return (
        <NodeViewWrapper 
            id={P('cssId') || `wood-node-${getPos()}`}
            className={`wood-module-node-view relative group/module transition-all duration-200 outline-none
                ${selected ? 'z-50' : 'z-30 hover:z-[60]'} 
                ${showModuleMenu ? 'z-[100]' : ''} 
                ${className} ${P('className') || ''}
            `}
            onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setContextMenuCoords({ x: e.clientX, y: e.clientY });
                setShowContextMenu(true);
            }}
        >
            <style>{dynamicStyles}</style>

            {/* UI Overlays (Active/Hover) */}
            {(selected || showModuleMenu) && (
                <>
                    <div className="et-vb-module-highlight" data-side="top"></div>
                    <div className="et-vb-module-highlight" data-side="bottom"></div>
                    <div className="et-vb-module-highlight" data-side="left"></div>
                    <div className="et-vb-module-highlight" data-side="right"></div>
                    
                     {/* <DiviToolbar 
                        color={activeColor}
                        onSettings={() => {
                             if (editor) {
                                 editor.commands.setNodeSelection(getPos());
                             }
                        }}
                        onDuplicate={() => {
                             if (editor) {
                                 const json = node.toJSON();
                                 editor.chain().insertContentAt(getPos() + node.nodeSize, json).run();
                             }
                        }}
                        onDelete={deleteNode}
                    /> */}

                    {/* Add Button */}
                    <div ref={anchorRef}>
                         <button onClick={() => setShowModuleMenu(!showModuleMenu)} >+</button>
                         {showModuleMenu && (
                             <WoodModulePicker 
                                onSelect={(html) => {
                                     editor?.chain().insertContentAt(getPos() + node.nodeSize, html).run();
                                     setShowModuleMenu(false);
                                }}
                                onClose={() => setShowModuleMenu(false)}
                             />
                         )}
                    </div>
                </>
            )}

            {/* NEW: Background Layer (Z-0) */}
            <div className="wood-background absolute inset-0 z-0 pointer-events-none overflow-hidden" style={backgroundStyles} />

            {/* NEW: Dividers (Z-5 or Z-20) */}
            {renderDivider('Top')}
            {renderDivider('Bottom')}

            {/* Content Area (Z-10) with internal styling */}
            <div className={`relative wood-content z-10`} style={innerContentStyles} ref={contentRef}>
                {children}
            </div>

             {/* Right Click Context Menu */}
             {showContextMenu && (
                 <WoodContextMenu
                    coords={contextMenuCoords}
                    onClose={() => setShowContextMenu(false)}
                    onUndo={() => editor?.chain().undo().run()}
                    onRedo={() => editor?.chain().redo().run()}
                    onDuplicate={() => {
                        if(editor) {
                             const json = node.toJSON();
                             editor.chain().insertContentAt(getPos() + node.nodeSize, json).run();
                        }
                    }}
                    onDelete={deleteNode}
                    label={node.type.name.replace('wood', '')}
                 />
             )}

            {/* Margin Visualizer - only shows if margins > 0 and selected */}
            {selected && (
                 <>
                    {/* Top Margin Overlay */}
                    {S('marginTop', 'marginTop', 0) > 0 && (
                        <div className="absolute top-0 left-0 right-0 h-0 border-t border-dashed border-red-300 pointer-events-none" style={{ transform: `translateY(-${S('marginTop', 'marginTop', 0)}px)` }}>
                             <span className="absolute -top-3 left-0 text-[8px] text-red-400 font-mono bg-white/80 px-1">{S('marginTop', 'marginTop', 0)}px</span>
                        </div>
                    )}
                     {/* Bottom Margin Overlay */}
                    {S('marginBottom', 'marginBottom', 0) > 0 && (
                        <div className="absolute bottom-0 left-0 right-0 h-0 border-b border-dashed border-red-300 pointer-events-none" style={{ transform: `translateY(${S('marginBottom', 'marginBottom', 0)}px)` }}>
                            <span className="absolute -bottom-3 left-0 text-[8px] text-red-400 font-mono bg-white/80 px-1">{S('marginBottom', 'marginBottom', 0)}px</span>
                        </div>
                    )}
                 </>
            )}
        </NodeViewWrapper>
    );
};
