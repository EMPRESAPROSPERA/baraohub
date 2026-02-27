import React from 'react';
import { WoodBlockWrapper } from './WoodBlockWrapper';
import { NodeViewProps } from '@tiptap/react';

export const WoodCompanyDetailsComponent = (props: NodeViewProps) => {
    const { node } = props;
    const { title, subtitle, titleStyle, subtitleStyle } = node.attrs;

    const getFontStyle = (style: unknown) => ({
        fontSize: style?.fontSize || 'inherit',
        fontWeight: style?.fontWeight || 'normal',
        color: style?.color || 'inherit',
        textAlign: style?.textAlign || 'left',
        textDecoration: style?.textDecoration || 'none',
        fontFamily: style?.fontFamily === 'serif' ? '"Times New Roman", Times, serif' : 'ui-sans-serif, system-ui, sans-serif'
    });

    const tStyle = getFontStyle(titleStyle || { fontSize: '24px', fontWeight: 'bold', fontFamily: 'serif', textAlign: 'center' });
    const sStyle = getFontStyle(subtitleStyle || { fontSize: '14px', fontWeight: '500', fontFamily: 'sans', textAlign: 'center' });

    return (
        <WoodBlockWrapper 
            node={node}
            selected={props.selected}
            getPos={props.getPos}
            updateAttributes={props.updateAttributes}
            deleteNode={props.deleteNode}
            editor={props.editor}
            className="mb-2"
        >
            <div className="flex flex-col w-full h-full justify-center">
                <div className="flex-1">
                    <h1 style={tStyle} className="tracking-wide leading-tight">
                        {title || 'BARAO DAS MADEIRAS LTDA'}
                    </h1>
                    {subtitle && (
                        <div style={sStyle} className="mt-1 whitespace-pre-wrap leading-tight">
                            {subtitle}
                        </div>
                    )}
                </div>
            </div>
        </WoodBlockWrapper>
    );
};
