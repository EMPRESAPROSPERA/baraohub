import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { WoodPageBreakComponent } from '../components/WoodPageBreakComponent';

export const WoodPageBreakExtension = Node.create({
  name: 'woodPageBreak',

  group: 'woodModule',
  
  draggable: true,

  parseHTML() {
    return [
      {
        tag: 'wood-page-break',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ['wood-page-break', mergeAttributes(HTMLAttributes), 0];
  },

  addNodeView() {
    return ReactNodeViewRenderer(WoodPageBreakComponent);
  },
});
