import React from 'react';

interface RowStructureMenuProps {
  onSelect: (layout: string) => void;
  onClose: () => void;
}

const LayoutPreview = ({ type }: { type: string }) => {
   // Simple grid visualizer
   let cols = [];
   switch(type) {
      case '1_col': cols = ['w-full']; break;
      case '2_col': cols = ['w-1/2', 'w-1/2']; break;
      case '3_col': cols = ['w-1/3', 'w-1/3', 'w-1/3']; break;
      case '4_col': cols = ['w-1/4', 'w-1/4', 'w-1/4', 'w-1/4']; break;
      case '1_3_2_3': cols = ['w-1/3', 'w-2/3']; break;
      case '2_3_1_3': cols = ['w-2/3', 'w-1/3']; break;
      default: cols = ['w-full'];
   }

   return (
      <div className="flex gap-1 h-8 w-24">
         {cols.map((cls, i) => (
            <div key={i} className={`${cls} bg-gray-300 border border-gray-400 rounded-sm`}></div>
         ))}
      </div>
   );
};

export const RowStructureMenu: React.FC<RowStructureMenuProps> = ({ onSelect, onClose }) => {
  const layouts = [
      { id: '1_col', label: '1 Column' },
      { id: '2_col', label: '2 Columns' },
      { id: '3_col', label: '3 Columns' },
      { id: '4_col', label: '4 Columns' },
      { id: '1_3_2_3', label: '1/3 + 2/3' },
      { id: '2_3_1_3', label: '2/3 + 1/3' },
  ];

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-2xl border-4 border-[#81d742] p-0 w-[40rem] animate-in fade-in zoom-in duration-200 overflow-hidden" onClick={e => e.stopPropagation()} style={{ backgroundColor: 'white', color: 'black' }}>
         <div className="flex justify-between items-center p-4 border-b bg-green-50">
             <h3 className="font-bold text-sm uppercase tracking-wider text-green-800">Choose Structure</h3>
             <button onClick={onClose} className="text-gray-500 hover:text-black font-black text-xl">✕</button>
         </div>
         <div className="p-6 grid grid-cols-3 gap-4">
             {layouts.map(layout => (
                <button 
                  key={layout.id}
                  onClick={() => { onSelect(layout.id); onClose(); }}
                  className="w-full text-left p-3 hover:bg-green-50 border border-gray-100 rounded-lg transition-all flex flex-col items-center gap-2 group/layout"
                  style={{ color: 'black' }}
                >
                   <LayoutPreview type={layout.id} />
                   <span className="font-bold text-[10px] uppercase text-gray-500 group-hover/layout:text-green-600">{layout.label}</span>
                </button>
             ))}
         </div>
         <div className="p-4 bg-red-50 text-[10px] font-bold text-red-700 border-t border-red-100">
            ⚠️ ATENÇÃO: Mudar a estrutura moverá todos os módulos para a primeira coluna.
         </div>
      </div>
    </div>
  );
};
