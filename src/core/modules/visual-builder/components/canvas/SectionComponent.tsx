import React, { useState } from 'react';
import { BuilderNode } from '../../types';
import { RowComponent } from './RowComponent';
import { FloatingActionMenu } from './FloatingActionMenu';
import { generateNode } from '../../utils/node-factory';
import { useBuilderStore } from '../../store/useBuilderStore';
import { Copy, Layout, Move, Plus, Settings, Trash2 } from 'lucide-react';
import { resolveDesignStyles, resolveStyle } from '../../utils/style-utils';

interface SectionComponentProps {
  node: BuilderNode;
}

export const SectionComponent: React.FC<SectionComponentProps> = ({ node }) => {
  const [showMenu, setShowMenu] = useState(false);
  const addNode = useBuilderStore(state => state.addNode);
  const deleteNode = useBuilderStore(state => state.deleteNode);
  const duplicateNode = useBuilderStore(state => state.duplicateNode);
  const openModal = useBuilderStore(state => state.openModal);
  const activeViewport = useBuilderStore(state => state.activeViewport);
  const openContextMenu = useBuilderStore(state => state.openContextMenu);
  const isActiveModal = useBuilderStore(state => state.activeModal?.id === node.id);
  
  const designStyles = resolveDesignStyles(node.settings || {}, activeViewport);

  const handleAddRow = () => {
      console.log(`[SectionComponent] Adding row to parent: ${node.id}`);
      const newNode = generateNode('row');
      addNode(node.id, newNode);
      setShowMenu(false);
  };

  const handleDelete = () => {
    if (confirm('Tem certeza que deseja excluir toda essa Seção?')) {
       deleteNode(node.id);
    }
  }

  const handleDuplicate = () => {
     duplicateNode(node.id);
  };

  const handleSettings = () => {
     openModal('section', node.id);
  };

   const isGlobal = !!node.globalPresetId;
   const primaryColor = isGlobal ? '#81d742' : '#2ea3f2';
   const activeOutline = isGlobal ? 'ring-[#81d742]' : 'ring-[#2ea3f2]';
   const hoverOutline = isGlobal ? 'hover:outline-[#81d742]/10' : 'hover:outline-[#2ea3f2]/10';

  return (
    <div 
      onContextMenu={(e) => openContextMenu(e, node.id, 'section')}
      className={`relative group mb-8 border border-transparent transition-all duration-300 ${isActiveModal ? `ring-2 ${activeOutline} z-10` : `hover:border-${isGlobal ? 'green' : 'blue'}-400/50`}`}
    >
      {/* Section Controls */}
      <div className="absolute top-0 left-0 hidden group-hover:flex z-50">
         <div className="text-white text-[10px] px-2 py-1 flex items-center gap-2 cursor-move shadow-md" style={{ backgroundColor: primaryColor }}>
            <span className="font-bold tracking-tighter">{isGlobal ? 'GLOBAL SECTION' : 'SECTION'}</span>
            <button className="hover:bg-white/20 rounded p-[1px]" title="Move"><Move size={12} /></button>
            <button 
              onClick={handleSettings}
              className="hover:bg-white/20 rounded p-[1px]" 
              title="Settings"
            ><Settings size={12} /></button>
            <button 
              onClick={handleDuplicate}
              className="hover:bg-white/20 rounded p-[1px]" 
              title="Duplicate"
            ><Copy size={12} /></button>
            <button 
              onClick={handleDelete}
              className="hover:bg-red-500 rounded p-[1px]" 
              title="Delete Section"
            ><Trash2 size={12} /></button>
         </div>
      </div>
      
      {/* Section Content */}
      <div 
        className={`py-[50px] px-4 relative min-h-[100px] outline-none ${hoverOutline} outline-2 outline-offset-[-2px] transition-all`}
        style={{
           backgroundColor: resolveStyle(node.settings.backgroundColor, activeViewport),
           ...designStyles
        }}
      >
         {node.children.map(row => (
             row.type === 'row' && <RowComponent key={row.id} node={row} />
         ))}
      </div>
      
      {/* Add New Row (Inside Section) */}
       <div className="absolute bottom-[-15px] left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-all z-20">
          <button 
            onClick={() => setShowMenu(true)}
            className="bg-[#81d742] text-white rounded-full w-8 h-8 flex items-center justify-center shadow-lg hover:scale-110 transition-all border-2 border-white"
            title="Insert Row"
            style={{ backgroundColor: '#81d742' }}
          ><Plus size={20} /></button>
       </div>

       {showMenu && (
           <FloatingActionMenu 
              title="Insert Row"
              items={[
                  { label: "Regular Row (2 Columns)", value: "row_regular", icon: "📅" }
              ]}
              onSelect={handleAddRow}
              onClose={() => setShowMenu(false)}
           />
       )}
    </div>
  );
};
