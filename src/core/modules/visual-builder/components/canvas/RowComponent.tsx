import React, { useState } from 'react';
import { BuilderNode } from '../../types';
import { ColumnComponent } from './ColumnComponent';
import { RowStructureMenu } from './RowStructureMenu';
import { useBuilderStore } from '../../store/useBuilderStore';
import { Copy, Layout, Move, Plus, Settings, Trash2 } from 'lucide-react';
import { resolveDesignStyles, resolveStyle } from '../../utils/style-utils';

interface RowComponentProps {
  node: BuilderNode;
}

export const RowComponent: React.FC<RowComponentProps> = ({ node }) => {
  const [showStructureMenu, setShowStructureMenu] = useState(false);
  const updateRowStructure = useBuilderStore(state => state.updateRowStructure);
  const deleteNode = useBuilderStore(state => state.deleteNode);
  const duplicateNode = useBuilderStore(state => state.duplicateNode);
  const openModal = useBuilderStore(state => state.openModal);
  const openContextMenu = useBuilderStore(state => state.openContextMenu);

  const handleDelete = () => {
     if (confirm('Tem certeza que deseja excluir esta linha?')) {
        deleteNode(node.id);
     }
  };
  const handleStructureChange = (layout: string) => {
     updateRowStructure(node.id, layout);
     setShowStructureMenu(false);
  };

  const handleDuplicate = () => {
     duplicateNode(node.id);
  };

  const handleSettings = () => {
     openModal('row', node.id);
  };

  const activeViewport = useBuilderStore(state => state.activeViewport);
  const designStyles = resolveDesignStyles(node.settings || {}, activeViewport);

   const isGlobal = !!node.globalPresetId;

  return (
    <div 
      onContextMenu={(e) => openContextMenu(e, node.id, 'row')}
      className={`relative group mx-auto transition-all ${!node.settings.maxWidth ? 'w-[80%] max-w-[1080px]' : ''} mb-4`}
      style={{
         maxWidth: designStyles.maxWidth,
         marginLeft: designStyles.marginLeft,
         marginRight: designStyles.marginRight,
      }}
    >
       {/* Row Controls (Green) */}
       <div className="absolute top-0 left-0 hidden group-hover:flex z-30">
          <div className="bg-[#81d742] text-white text-[10px] px-2 py-0.5 flex items-center gap-2 cursor-move shadow-md" style={{ backgroundColor: '#81d742' }}>
             <span className="font-bold tracking-tighter">{isGlobal ? 'GLOBAL ROW' : 'ROW'}</span>
             <button className="hover:bg-white/20 rounded p-[1px]" title="Move"><Move size={12} /></button>
             <button 
               onClick={handleSettings}
               className="hover:bg-white/20 rounded p-[1px]" 
               title="Settings"
             ><Settings size={12} /></button>
             <button 
               onClick={() => setShowStructureMenu(true)}
               className="hover:bg-white/20 rounded p-[1px]" 
               title="Change Structure"
             ><Layout size={12} /></button>
             <button 
               onClick={handleDuplicate}
               className="hover:bg-white/20 rounded p-[1px]" 
               title="Duplicate"
             ><Copy size={12} /></button>
             <button 
               onClick={handleDelete}
               className="hover:bg-red-500 rounded p-[1px]" 
               title="Delete"
             ><Trash2 size={12} /></button>
          </div>
       </div>
      
      <div 
        className="border border-transparent hover:border-[#81d742]/50 transition-all duration-300 py-[30px] px-2 relative min-h-[50px] outline-none hover:outline-[#81d742]/10 outline-2 outline-offset-[-2px]"
        style={{
           backgroundColor: resolveStyle(node.settings.backgroundColor, activeViewport),
           ...designStyles,
           // Ensure internal row padding doesn't affect the outer alignment
           marginLeft: undefined, 
           marginRight: undefined,
           maxWidth: '100%',
        }}
      >
         {/* Grid Layout Visualization */}
         <div className={`flex gap-[30px] ${activeViewport === 'mobile' ? 'flex-col' : ''}`}>
            {node.children.map((col, index) => {
               // Dynamic width calculation based on layout setting (Mock for V1)
               // In V2, store layout in row.settings and calculate width here.
               // For now, flex-1 handles uniform columns well.
               // Complex layouts would need 'basis-1/3' etc injected here.
               
               const widthClass = "flex-1";
               // Simple override for known mixed layouts if we check node.children.length
               // But real 'width' should be in column settings or inferred from row layout
               
               return col.type === 'column' && (
                  <div key={col.id} className={widthClass}>
                      <ColumnComponent node={col} />
                  </div>
               );
            })}
         </div>
      </div>
      
       {showStructureMenu && (
          <RowStructureMenu 
             onSelect={handleStructureChange}
             onClose={() => setShowStructureMenu(false)}
          />
       )}
    </div>
  );
};

