import React from 'react';
import { WoodBlockWrapper } from './WoodBlockWrapper';
import { NodeViewProps } from '@tiptap/react';

export const WoodDeliveryForecastComponent = (props: NodeViewProps) => {
    const { node } = props;
    const { deliveryDate } = node.attrs;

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
                  <span className="font-bold uppercase text-zinc-700">Previsão de Entrega</span>
                  <span className="font-medium text-zinc-900 border-b border-zinc-300 min-w-[80px] text-center px-1">
                      {deliveryDate || '  /  /  '}
                  </span>
             </div>
        </WoodBlockWrapper>
    );
};
