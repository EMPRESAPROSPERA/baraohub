import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { WoodOrderInfoComponent } from '../components/WoodOrderInfoComponent';

export const WoodOrderInfoExtension = Node.create({
  name: 'woodOrderInfo',

  group: 'block',

  atom: true,

  draggable: true,

  addAttributes() {
    return {
      orderNumber: {
        default: '0000004266',
      },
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
        tag: 'wood-order-info',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ['wood-order-info', mergeAttributes(HTMLAttributes)];
  },

  addNodeView() {
    return ReactNodeViewRenderer(WoodOrderInfoComponent);
  },
});
