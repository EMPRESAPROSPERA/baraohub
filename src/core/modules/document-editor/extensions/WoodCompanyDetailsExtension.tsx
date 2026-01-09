import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { WoodCompanyDetailsComponent } from '../components/WoodCompanyDetailsComponent';
import { defaultWoodModuleAttributes } from './WoodExtensionUtils';

export const WoodCompanyDetailsExtension = Node.create({
  name: 'woodCompanyDetails',

  group: 'block',

  atom: true,

  draggable: true,

  addAttributes() {
    return {
      ...defaultWoodModuleAttributes,
      title: {
        default: 'BARAO DAS MADEIRAS LTDA',
      },
      subtitle: {
        default: 'MADEIRAS - MATERIAIS PARA CONSTRUÇÃO\nFONE: (11) 4123-1234',
      },
      titleStyle: {
        default: { 
            fontSize: '24px', 
            fontWeight: 'bold', 
            color: '#27272a',
            textAlign: 'left', 
            textDecoration: 'none',
            fontFamily: 'serif'
        },
      },
      subtitleStyle: {
        default: { 
            fontSize: '14px', 
            fontWeight: '500', 
            color: '#52525b',
            textAlign: 'left', 
            textDecoration: 'none',
            fontFamily: 'sans' 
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
        tag: 'wood-company-details',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ['wood-company-details', mergeAttributes(HTMLAttributes)];
  },

  addNodeView() {
    return ReactNodeViewRenderer(WoodCompanyDetailsComponent);
  },
});
