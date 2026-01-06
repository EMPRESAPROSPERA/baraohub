import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { WoodColumnComponent } from '../components/WoodColumnComponent';

export const WoodColumnExtension = Node.create({
  name: 'woodColumn',
  group: 'block',

  content: 'block+', // Allow any block or module, can be empty

  draggable: false, // Columns themselves shouldn't be draggable, only the row

  addAttributes() {
    return {
    };
  },

  parseHTML() {
    return [
      {
        tag: 'wood-column',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ['wood-column', mergeAttributes(HTMLAttributes), 0];
  },

  addNodeView() {
    return ReactNodeViewRenderer(WoodColumnComponent);
  },
});
