import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { WoodCustomerInfoComponent } from '../components/WoodCustomerInfoComponent';
import { defaultWoodModuleAttributes } from './WoodExtensionUtils';

export const WoodCustomerInfoExtension = Node.create({
  name: 'woodCustomerInfo',

  group: 'block',

  atom: true,

  draggable: true,

  addAttributes() {
    return {
      ...defaultWoodModuleAttributes,
      customerName: { default: '' },
      customerPhone: { default: '' },
      customerAddress: { default: '' },
      customerZip: { default: '' },
      customerNeighborhood: { default: '' },
      customerCity: { default: '' },
      customerReference: { default: '' },
      sellerName: { default: 'ALESSANDRA ALVES' },
      config: {
        default: {
            rows: [
                {
                    id: 'r1',
                    fields: [
                        { id: 'customerName', label: 'NOME', placeholder: 'Digite o nome...', width: '75%' },
                        { id: 'customerPhone', label: 'FONE', placeholder: '(00) 00000-0000', width: '25%' }
                    ]
                },
                {
                    id: 'r2',
                    fields: [
                        { id: 'customerAddress', label: 'ENDEREÇO', placeholder: 'Rua, Número...', width: '75%' },
                        { id: 'customerZip', label: 'CEP', placeholder: '00000-000', width: '25%' }
                    ]
                },
                {
                    id: 'r3',
                    fields: [
                        { id: 'customerNeighborhood', label: 'BAIRRO', placeholder: 'Bairro...', width: '66%' },
                        { id: 'customerCity', label: 'CIDADE', placeholder: 'Cidade/UF', width: '33%' }
                    ]
                }
            ]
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
        tag: 'wood-customer-info',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ['wood-customer-info', mergeAttributes(HTMLAttributes)];
  },

  addNodeView() {
    return ReactNodeViewRenderer(WoodCustomerInfoComponent);
  },
});
