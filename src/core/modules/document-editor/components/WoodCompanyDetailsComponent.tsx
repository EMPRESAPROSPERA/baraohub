import React from 'react';
import { WoodBlockWrapper } from './WoodBlockWrapper';
import { NodeViewProps } from '@tiptap/react';

export const WoodCompanyDetailsComponent = (props: NodeViewProps) => {
    const { node } = props;
    const { title, subtitle, titleStyle, subtitleStyle } = node.attrs;

    const getFontStyle = (style: any) => ({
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
            <div className="flex justify-between items-start w-full border-b border-zinc-200 pb-2">
                <div className="flex-1 px-4">
                    <h1 style={tStyle} className="tracking-wide leading-tight px-2">
                        {title || 'BARAO DAS MADEIRAS LTDA'}
                    </h1>
                    {subtitle && (
                        <div style={sStyle} className="mt-1 whitespace-pre-wrap leading-tight">
                            {subtitle}
                        </div>
                    )}
                </div>

                <div className="w-[180px] text-right text-sm">
                    <div className="mb-1">
                        <span className="font-bold">PEDIDO Nº </span>
                        <span className="text-amber-600 font-bold text-lg">0000004266</span>
                    </div>
                    <div className="text-xs text-zinc-500">
                        EMITIDO EM: {new Date().toLocaleDateString()}
                    </div>
                </div>
            </div>
        </WoodBlockWrapper>
    );
};
