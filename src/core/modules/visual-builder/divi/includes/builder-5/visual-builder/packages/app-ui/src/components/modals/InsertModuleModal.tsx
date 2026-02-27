// src/components/modals/InsertModuleModal.tsx
import React from 'react';
import { useDiviStore } from '../../../../data-store/src/document-store';
// import { getDefaultStyles } from '../../../../support/src/style-generator'; // Not used in this specific file but standard

interface InsertModuleModalProps {
  parentId: string;
  index: number;
  onClose: () => void;
}

// Lista básica de módulos suportados inicialmente
const MODULES = [
  { type: 'et_pb_text', label: 'Text', icon: '📝' },
  { type: 'et_pb_image', label: 'Image', icon: '🖼️' },
  { type: 'et_pb_button', label: 'Button', icon: '🔘' },
  { type: 'et_pb_divider', label: 'Divider', icon: '➖' },
  { type: 'et_pb_row', label: 'Row (New)', icon: 'I' }, // Para testes de estrutura
];

export const InsertModuleModal: React.FC<InsertModuleModalProps> = ({ parentId, index, onClose }) => {
  const addElement = useDiviStore((state) => state.addElement);

  const handleSelect = (type: string) => {
    // Cria um novo elemento (addElement handles creation inside the store normally based on type and parent)
    // The store's addElement creates the ID and default structure.
    // However, the user provided code creates a 'newElement' object explicitly.
    // Our store's addElement signature is: addElement: (type: ElementType, parentId: string | null, index?: number) => string;
    // It handles ID generation and creation internally.
    // The user's code:
    /*
    const newId = `${type}_${Date.now()}`;
    const newElement = { ... };
    addElement(newElement, parentId, index); 
    */
    // This signature mismatch suggests I should stick to my store's signature or update the store.
    // The store's addElement (Action) implementation is:
    /*
    addElement: (type, parentId, index) => {
      const id = generateId();
      const newElement = createDefaultElement(type, parentId);
      ...
    */
    // My store expects `type`, `parentId`, `index`. 
    // The user's provided snippet passes an object as first arg. 
    // I will ADAPT the user's snippet to use my existing store signature to avoid breaking changes, 
    // BUT I must ensure `createDefaultElement` in `module-registry` handles the defaults like content.
    // OR I can use `updateElement` immediately after add.
    
    // Let's use the store's addElement as it is robust.
    const newId = addElement(type as unknown, parentId, index);

    // If it's a text module, we might want to set initial content if the registry doesn't.
    // Assuming createDefaultElement handles it, or we update it here.
    if (type === 'et_pb_text') {
        const updateElementContent = useDiviStore.getState().updateElementContent;
        updateElementContent(newId, '<p>Your content here...</p>');
    }
    
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div 
        className="bg-white rounded-lg shadow-xl w-[600px] h-[400px] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 border-b bg-gray-50 flex justify-between items-center">
          <h3 className="font-bold text-gray-700">Insert Module</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-red-500">✕</button>
        </div>
        
        <div className="p-6 overflow-y-auto grid grid-cols-3 gap-4">
          {MODULES.map((mod) => (
            <button
              key={mod.type}
              onClick={() => handleSelect(mod.type)}
              className="flex flex-col items-center justify-center p-6 border rounded hover:bg-gray-50 hover:border-blue-500 hover:text-blue-600 transition-all group"
            >
              <span className="text-3xl mb-2 grayscale group-hover:grayscale-0">{mod.icon}</span>
              <span className="text-sm font-medium">{mod.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
