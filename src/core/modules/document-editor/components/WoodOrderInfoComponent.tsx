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
            <div className="w-full text-right text-sm border-b border-zinc-200 pb-2 flex flex-col justify-end h-full">
                <div className="mb-1">
                    <span className="font-bold">PEDIDO Nº </span>
                    <span className="text-amber-600 font-bold text-lg">{orderNumber}</span>
                </div>
                <div className="text-xs text-zinc-500">
                    EMITIDO EM: {orderDate}
                </div>
            </div>
        </WoodBlockWrapper>
    );
};
