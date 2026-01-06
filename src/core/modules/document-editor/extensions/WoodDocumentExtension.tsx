import { Document } from '@tiptap/extension-document';

export const WoodDocumentExtension = Document.extend({
  name: 'doc', 

  content: 'woodSection+',

  addAttributes() {
    return {
      layout: {
        default: {
          pageSize: 'a4',
          orientation: 'portrait',
          paddingTop: 40,
          paddingBottom: 40,
          paddingLeft: 40,
          paddingRight: 40,
          backgroundColor: '#FFFFFF',
          showPagination: true,
          showHeader: true,
          showFooter: true,
          watermarkText: '',
          watermarkOpacity: 10,
        },
        parseHTML: element => {
          const data = element.getAttribute('data-layout');
          try {
            return data ? JSON.parse(data) : null;
          } catch (e) {
            return null;
          }
        },
        renderHTML: attributes => {
          const layout = attributes.layout;
          if (!layout) return {};
          return {
            'data-layout': JSON.stringify(layout),
            style: `
              padding: ${layout.paddingTop}px ${layout.paddingRight}px ${layout.paddingBottom}px ${layout.paddingLeft}px;
              background-color: ${layout.backgroundColor};
            `
          }
        },
      },
    };
  },
});
