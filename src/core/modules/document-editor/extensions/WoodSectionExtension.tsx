import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { WoodSectionComponent } from '../components/WoodSectionComponent';

export const WoodSectionExtension = Node.create({
  name: 'woodSection',
  group: 'block',

  content: 'woodMultiColumnRow+', // Enforces that Sections only contain Rows

  draggable: true,

  addAttributes() {
    return {
      paddingTop: { default: 20 },
      paddingBottom: { default: 20 },
      paddingLeft: { default: 20 },
      paddingRight: { default: 20 },
      marginTop: { default: 0 },
      marginBottom: { default: 0 },
      marginLeft: { default: 0 },
      marginRight: { default: 0 },
      backgroundColor: { default: 'transparent' },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'wood-section',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ['wood-section', mergeAttributes(HTMLAttributes), 0];
  },

  addNodeView() {
    return ReactNodeViewRenderer(WoodSectionComponent);
  },
});
