import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { WoodMultiColumnRowComponent } from '../components/WoodMultiColumnRowComponent';

export const WoodMultiColumnRowExtension = Node.create({
  name: 'woodMultiColumnRow',
  group: 'block',

  content: 'woodColumn+', // Contains one or more columns

  draggable: true,

  addAttributes() {
    return {
      columns: {
        default: ['1fr', '1fr'],
        parseHTML: element => {
            const val = element.getAttribute('columns');
            try {
                return val ? JSON.parse(val.replace(/'/g, '"')) : ['1fr', '1fr'];
            } catch (e) {
                return ['1fr', '1fr'];
            }
        },
      },
      layout: {
        default: { marginTop: 0, marginBottom: 0, paddingTop: 10, paddingBottom: 10 },
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'wood-multi-column-row',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ['wood-multi-column-row', mergeAttributes(HTMLAttributes), 0];
  },

  addNodeView() {
    return ReactNodeViewRenderer(WoodMultiColumnRowComponent);
  },
});
