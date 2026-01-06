import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { WoodCompanyHeaderComponent } from '../components/WoodCompanyHeaderComponent';

export const WoodCompanyHeaderExtension = Node.create({
  name: 'woodCompanyHeader',

  group: 'woodModule',

  atom: true,

  draggable: true,

  addAttributes() {
    return {
      config: {
        default: {
            fontFamily: 'serif',
            title: 'BARAO DAS MADEIRAS LTDA',
            subtitle: 'MADEIRAS - MATERIAIS PARA CONSTRUÇÃO\nFONE: (11) 4123-1234',
            logo: { 
                src: null, 
                width: 250,
                opacity: 100,
                alignment: 'left'
            },
            titleStyle: { 
                fontSize: '24px', 
                fontWeight: 'bold', 
                color: '#27272a',
                textAlign: 'center', 
                textDecoration: 'none',
                fontFamily: 'serif'
            },
            subtitleStyle: { 
                fontSize: '14px', 
                fontWeight: '500', 
                color: '#52525b',
                textAlign: 'center', 
                textDecoration: 'none',
                fontFamily: 'sans' 
            }
        },
        layout: {
            default: { marginTop: 0, marginBottom: 0, paddingTop: 10, paddingBottom: 10 },
        }
      }
    };
  },

  parseHTML() {
    return [
      {
        tag: 'wood-company-header',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ['wood-company-header', mergeAttributes(HTMLAttributes)];
  },

  addNodeView() {
    return ReactNodeViewRenderer(WoodCompanyHeaderComponent);
  },
});
