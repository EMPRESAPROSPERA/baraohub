import React from 'react';
import { WoodBlockWrapper } from './WoodBlockWrapper';
import { NodeViewProps } from '@tiptap/react';

export const WoodOrderDateComponent = (props: NodeViewProps) => {
    const { node } = props;
    const { orderDate } = node.attrs;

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
                <div className="flex items-center gap-2 text-xs text-zinc-400 font-medium bg-zinc-50 px-2 py-1 rounded border border-zinc-100 w-fit">
                    <span className="uppercase tracking-wider text-[10px]">Emitido em:</span>
                    <span className="text-zinc-600 font-bold">{orderDate}</span>
                </div>
            </div>
        </WoodBlockWrapper>
    );
};
