import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { WoodDeliveryForecastComponent } from '../components/WoodDeliveryForecastComponent';
import { defaultWoodModuleAttributes } from './WoodExtensionUtils';

export const WoodDeliveryForecastExtension = Node.create({
  name: 'woodDeliveryForecast',

  group: 'block',

  atom: true,

  draggable: true,

  addAttributes() {
    return {
      ...defaultWoodModuleAttributes,
      deliveryDate: {
        default: '',
      },
      layout: {
        default: { marginTop: 0, marginBottom: 0, paddingTop: 10, paddingBottom: 10 },
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'wood-delivery-forecast',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ['wood-delivery-forecast', mergeAttributes(HTMLAttributes)];
  },

  addNodeView() {
    return ReactNodeViewRenderer(WoodDeliveryForecastComponent);
  },
});
