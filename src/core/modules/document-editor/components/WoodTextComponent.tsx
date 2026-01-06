
import React from 'react';
import { NodeViewWrapper, NodeViewContent, NodeViewProps } from '@tiptap/react';
import { WoodBlockWrapper } from './WoodBlockWrapper';

export const WoodTextComponent = (props: NodeViewProps) => {
  return (
    <WoodBlockWrapper {...props}>
      <NodeViewContent className="outline-none" />
    </WoodBlockWrapper>
  );
};
