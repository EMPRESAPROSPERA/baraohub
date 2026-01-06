import React from 'react';
import { WoodBlockWrapper } from './WoodBlockWrapper';
import { NodeViewProps } from '@tiptap/react';

export const WoodOrderInfoComponent = (props: NodeViewProps) => {
    const { node } = props;
    const { orderNumber, orderDate } = node.attrs;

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
            <div className="w-full h-full flex flex-col justify-end items-end gap-3">
                <div className="bg-amber-50/50 px-3 py-1.5 rounded-md border border-amber-100 shadow-sm">
                    <span className="font-bold text-[10px] text-amber-800 tracking-wider mr-2 uppercase">Pedido Nº</span>
                    <span className="text-amber-600 font-black text-xl tracking-tight">{orderNumber}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-zinc-400 font-medium bg-zinc-50 px-2 py-1 rounded border border-zinc-100">
                    <span className="uppercase tracking-wider text-[10px]">Emitido em:</span>
                    <span className="text-zinc-600 font-bold">{orderDate}</span>
                </div>
            </div>
        </WoodBlockWrapper>
    );
};
