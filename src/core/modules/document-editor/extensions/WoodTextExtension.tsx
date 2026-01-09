
import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { WoodTextComponent } from '../components/WoodTextComponent';
import { defaultWoodModuleAttributes } from './WoodExtensionUtils';

export const WoodTextExtension = Node.create({
  name: 'woodText',

  group: 'block',

  content: 'paragraph+',

  draggable: true,

  addAttributes() {
    return {
      ...defaultWoodModuleAttributes,
    };
  },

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
