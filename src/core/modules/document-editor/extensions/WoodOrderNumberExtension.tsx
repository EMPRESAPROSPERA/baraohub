import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { WoodOrderNumberComponent } from '../components/WoodOrderNumberComponent';
import { defaultWoodModuleAttributes } from './WoodExtensionUtils';

export const WoodOrderNumberExtension = Node.create({
  name: 'woodOrderNumber',

  group: 'block',

  atom: true,

  draggable: true,

  addAttributes() {
    return {
      ...defaultWoodModuleAttributes,
      orderNumber: {
        default: '0000004266',
      },
      layout: {
        default: { marginTop: 0, marginBottom: 0, paddingTop: 10, paddingBottom: 10 },
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'wood-order-number',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ['wood-order-number', mergeAttributes(HTMLAttributes)];
  },

  addNodeView() {
    return ReactNodeViewRenderer(WoodOrderNumberComponent);
  },
});
