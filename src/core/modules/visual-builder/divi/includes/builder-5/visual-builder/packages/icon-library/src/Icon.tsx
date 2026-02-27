import { DIVI_ICONS, DiviIconDefinition, DiviIconName as SvgIconName } from '../../ui-library/src/DiviIcons'; // Adjust import if moved

export type IconName = 
    | SvgIconName
    | 'undo' | 'redo' | 'menu' | 'moon' | 'clock' | 'trash' | 'add' | 'layers' | 'library' | 'settings' | 'wireframe' | 'help' | 'divi-library-save'
    | 'settings-enhancement' | 'more' | 'desktop-responsive' | 'tablet-responsive' | 'phone-responsive' 
    | 'responsive-width' | 'search-enhancement' | 'modal-undo-enhancement' | 'modal-redo-enhancement' 
    | 'clock-enhancement' | 'portability-enhancement' | 'delete' | 'save-enhancement' | 'caret-down';

// Legacy mapping for font icons as fallback
const ICON_MAP: Partial<Record<IconName, [string, 'divi' | 'fa']>> = {
    'undo':    ['\uf0e2', 'fa'],  // fa-undo
    'redo':    ['\uf01e', 'fa'],  // fa-redo
    'menu':    ['a', 'divi'],
    'moon':    ['\uf186', 'fa'],  // fa-moon
    'clock':   ['\uf017', 'fa'],  // fa-clock
    'trash':   ['\uf1f8', 'fa'],  // fa-trash
    'add':     ['\uf067', 'fa'],  // fa-plus
    'layers':  ['\uf5fd', 'fa'],  // fa-layer-group
    'library': ['\uf02d', 'fa'],  // fa-book
    'settings':['\uf013', 'fa'],  // fa-cog
    'wireframe':['\uf5cb', 'fa'], // fa-vector-square
    'help':    ['\uf059', 'fa'],  // fa-question-circle
};

import { DiviIconElement } from '../../ui-library/src/DiviIcons';

const renderIconElement = (el: DiviIconElement, key: number | string): React.ReactNode => {
    const { type, children, ...props } = el;
    const Component = type as unknown;

    if (children && children.length > 0) {
        return (
            <Component key={key} {...props}>
                {children.map((child, i) => renderIconElement(child, i))}
            </Component>
        );
    }

    return <Component key={key} {...props} />;
};

interface IconProps {
    name?: IconName;
    char?: string; 
    font?: 'divi' | 'fa';
    className?: string;
    title?: string;
    onClick?: () => void;
    // Props for SVG customization
    color?: string;
    width?: number;
    height?: number;
}

export const Icon: React.FC<IconProps> = ({ 
    name, 
    char, 
    font, 
    className = '', 
    title, 
    onClick,
    color = 'currentColor',
    width = 24,
    height = 24
}) => {
    // Check if we have an SVG for this name
    if (name && name in DIVI_ICONS) {
        const iconData = DIVI_ICONS[name as SvgIconName];
        
        return (
            <div 
                className={`et-vb-icon et-vb-icon--svg ${className}`} 
                title={title}
                onClick={onClick}
                style={{ width, height, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
            >
                <svg 
                    viewBox={iconData.viewBox} 
                    width="100%" 
                    height="100%" 
                    fill={color} // Default fill
                    xmlns="http://www.w3.org/2000/svg"
                >
                    {iconData.elements ? (
                        iconData.elements.map((el, i) => renderIconElement(el, i))
                    ) : iconData.paths ? (
                        iconData.paths.map((d, i) => (
                            <path key={i} d={d} fillRule="evenodd" clipRule="evenodd" />
                        ))
                    ) : null}
                </svg>
            </div>
        );
    }

    // Fallback to Font Icon
    let iconChar = char;
    let iconFont = font || 'divi';

    if (name && ICON_MAP[name]) {
        iconChar = ICON_MAP[name]![0];
        iconFont = ICON_MAP[name]![1];
    }

    const fontFamily = iconFont === 'fa' ? '"Font Awesome 5 Free"' : 'ETmodules';
    const fontWeight = iconFont === 'fa' ? 900 : 400;

    return (
        <div 
            className={`et-vb-icon ${className}`} 
            data-icon={iconChar}
            title={title}
            onClick={onClick}
            style={{ 
                fontFamily: fontFamily,
                fontWeight: fontWeight,
                fontStyle: 'normal',
                fontSize: width ? `${width}px` : undefined, // Map width to font-size for consistency if needed
                lineHeight: 1,
                ...((name === 'moon' || name === 'clock' || name === 'trash') ? { display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%' } : {})
            }} 
        >
            {iconChar}
        </div>
    );
};
