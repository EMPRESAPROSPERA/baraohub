import React from 'react';
import { WoodBlockWrapper } from './WoodBlockWrapper';
import { NodeViewProps } from '@tiptap/react';
import { User } from 'lucide-react';

export const WoodSalespersonComponent = (props: NodeViewProps) => {
    const { node } = props;
    const { sellerName } = node.attrs;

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
             <div className="flex gap-2 text-xs border border-zinc-200 bg-white px-3 py-2 rounded-md shadow-sm w-fit items-center">
                  <User size={14} className="text-zinc-500" />
                  <span className="font-bold uppercase text-zinc-700">Vendedor(a):</span>
                  <span className="font-bold uppercase text-zinc-900 border-b border-transparent min-w-[80px]">
                      {sellerName || '(Nome)'}
                  </span>
             </div>
        </WoodBlockWrapper>
    );
};
