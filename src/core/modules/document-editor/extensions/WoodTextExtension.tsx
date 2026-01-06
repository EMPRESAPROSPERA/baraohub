
import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { WoodTextComponent } from '../components/WoodTextComponent';

export const WoodTextExtension = Node.create({
  name: 'woodText',

  group: 'woodModule',

  content: 'paragraph+',

  draggable: true,

  parseHTML() {
    return [
      {
        tag: 'wood-text',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ['wood-text', mergeAttributes(HTMLAttributes), 0];
  },

  addNodeView() {
    return ReactNodeViewRenderer(WoodTextComponent);
  },
});
