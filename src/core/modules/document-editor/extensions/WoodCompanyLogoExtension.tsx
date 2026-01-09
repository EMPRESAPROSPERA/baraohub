import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { WoodCompanyLogoComponent } from '../components/WoodCompanyLogoComponent';
import { defaultWoodModuleAttributes } from './WoodExtensionUtils';

export const WoodCompanyLogoExtension = Node.create({
  name: 'woodCompanyLogo',

  group: 'block',

  atom: true,

  draggable: true,

  addAttributes() {
    return {
      ...defaultWoodModuleAttributes,
      src: {
        default: null,
      },
      width: {
        default: 250,
      },
      opacity: {
        default: 100,
      },
      alignment: {
        default: 'left',
      },
      layout: {
        default: { marginTop: 0, marginBottom: 0, paddingTop: 10, paddingBottom: 10 },
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'wood-company-logo',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ['wood-company-logo', mergeAttributes(HTMLAttributes)];
  },

  addNodeView() {
    return ReactNodeViewRenderer(WoodCompanyLogoComponent);
  },
});
