import React from 'react';
import { WoodBlockWrapper } from './WoodBlockWrapper';
import { NodeViewProps } from '@tiptap/react';

export const WoodOrderNumberComponent = (props: NodeViewProps) => {
    const { node } = props;
    const { orderNumber } = node.attrs;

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
            <div className="w-full h-full flex flex-col justify-end items-end">
                <div className="bg-amber-50/50 px-3 py-1.5 rounded-md border border-amber-100 shadow-sm w-fit">
                    <span className="font-bold text-[10px] text-amber-800 tracking-wider mr-2 uppercase">Pedido Nº</span>
                    <span className="text-amber-600 font-black text-xl tracking-tight">{orderNumber}</span>
                </div>
            </div>
        </WoodBlockWrapper>
    );
};
