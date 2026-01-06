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
      paddingTop: { default: 10 },
      paddingBottom: { default: 10 },
      paddingLeft: { default: 0 },
      paddingRight: { default: 0 },
      marginTop: { default: 0 },
      marginBottom: { default: 0 },
      marginLeft: { default: 0 },
      marginRight: { default: 0 },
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
