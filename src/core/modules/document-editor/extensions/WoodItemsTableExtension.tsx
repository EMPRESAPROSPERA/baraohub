import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { WoodItemsTableComponent } from '../components/WoodItemsTableComponent';
import { defaultWoodModuleAttributes } from './WoodExtensionUtils';

export const WoodItemsTableExtension = Node.create({
  name: 'woodItemsTable',

  group: 'block',

  atom: true,

  draggable: true,

  addAttributes() {
    return {
      ...defaultWoodModuleAttributes,
      items: {
        default: [
            { id: '1', code: '0055', description: 'CAIBRO 5 X 5 X 1.50 METRO CAMBARA ROSA B RUTA', qty: 1, unitPrice: 15.35, m3: 0.0038 },
            { id: '2', code: '0056', description: 'CAIBRO 5 X 5 X 2.00 METRO CAMBARA ROSA B RUTA', qty: 1, unitPrice: 20.47, m3: 0.0050 },
            { id: '3', code: '0054', description: 'CAIBRO 5 X 5 X 1.00 METRO CAMBARA ROSA B RUTA', qty: 4, unitPrice: 10.23, m3: 0.0100 },
        ],
      },
      columns: {
        default: [
            { id: 'code', label: 'CÓDIGO', width: '60px' },
            { id: 'desc', label: 'DESCRIÇÃO DO PRODUTO', width: '1fr' },
            { id: 'qty', label: 'QUANTIDADE', width: '80px' },
            { id: 'unit', label: 'UNITÁRIO', width: '80px' },
            { id: 'total', label: 'TOTAL', width: '80px' },
            { id: 'm3', label: 'M3', width: '60px' },
        ]
      },
      themeColor: { default: '#2F5C34' }, // Institutional Green
      paymentMethod: { default: 'Dinheiro' },
      paymentValue: { default: 0 },
      layout: {
        default: { marginTop: 0, marginBottom: 0, paddingTop: 10, paddingBottom: 10 },
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'wood-items-table',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ['wood-items-table', mergeAttributes(HTMLAttributes)];
  },

  addNodeView() {
    return ReactNodeViewRenderer(WoodItemsTableComponent);
  },
});
