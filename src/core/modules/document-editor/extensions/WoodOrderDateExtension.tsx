import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { WoodOrderDateComponent } from '../components/WoodOrderDateComponent';
import { defaultWoodModuleAttributes } from './WoodExtensionUtils';

export const WoodOrderDateExtension = Node.create({
  name: 'woodOrderDate',

  group: 'block',

  atom: true,

  draggable: true,

  addAttributes() {
    return {
      ...defaultWoodModuleAttributes,
      orderDate: {
        default: new Date().toLocaleDateString(),
      },
      layout: {
        default: { marginTop: 0, marginBottom: 0, paddingTop: 10, paddingBottom: 10 },
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'wood-order-date',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ['wood-order-date', mergeAttributes(HTMLAttributes)];
  },

  addNodeView() {
    return ReactNodeViewRenderer(WoodOrderDateComponent);
  },
});
