import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { WoodSalespersonComponent } from '../components/WoodSalespersonComponent';
import { defaultWoodModuleAttributes } from './WoodExtensionUtils';

export const WoodSalespersonExtension = Node.create({
  name: 'woodSalesperson',

  group: 'block',

  atom: true,

  draggable: true,

  addAttributes() {
    return {
      ...defaultWoodModuleAttributes,
      sellerName: {
        default: 'Vendedor Padrao',
      },
      layout: {
        default: { marginTop: 0, marginBottom: 0, paddingTop: 10, paddingBottom: 10 },
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'wood-salesperson',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ['wood-salesperson', mergeAttributes(HTMLAttributes)];
  },

  addNodeView() {
    return ReactNodeViewRenderer(WoodSalespersonComponent);
  },
});
