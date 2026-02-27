import React from 'react';
import { BuilderNode } from '../../types';
import { useBuilderStore } from '../../store/useBuilderStore';
import { GenericModuleRenderer } from '../GenericModuleRenderer';
import { Copy, Move, Settings, Trash2 } from 'lucide-react';

interface ModuleWrapperProps {
  node: BuilderNode;
}

export const ModuleWrapper: React.FC<ModuleWrapperProps> = ({ node }) => {
  const activeModuleId = useBuilderStore((state) => state.activeModuleId);
  const selectModule = useBuilderStore((state) => state.selectModule);
  const deleteNode = useBuilderStore(state => state.deleteNode);
  const duplicateNode = useBuilderStore(state => state.duplicateNode);
  const openModal = useBuilderStore(state => state.openModal);
  const openContextMenu = useBuilderStore(state => state.openContextMenu);

  const isActive = activeModuleId === node.id;

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    console.log(`[ModuleWrapper] Clicking module: ${node.id}`);
    selectModule(node.id);
  };

  const handleDelete = (e: React.MouseEvent) => {
     e.stopPropagation();
     if (confirm('Deseja remover este módulo?')) {
        deleteNode(node.id);
     }
  };

  const handleDuplicate = (e: React.MouseEvent) => {
     e.stopPropagation();
     duplicateNode(node.id);
  };

  const handleSettings = (e: React.MouseEvent) => {
     e.stopPropagation();
     openModal('module', node.id);
  };

  const isGlobal = !!node.globalPresetId;
  const outlineColor = isActive 
    ? (isGlobal ? 'outline-[#81d742] z-10' : 'outline-[#4c5866]/30 z-10')
    : '';

  const hoverBorder = isGlobal ? 'hover:border-[#81d742]/50' : 'hover:border-[#4c5866]/50';
  const controlBg = isGlobal ? '#81d742' : '#4c5866';

  return (
    <div 
      onClick={handleClick}
      onContextMenu={(e) => openContextMenu(e, node.id, 'module')}
      className={`relative group/module transition-all duration-300 cursor-pointer border border-transparent ${hoverBorder} ${
        isActive ? `outline outline-2 ${outlineColor}` : ''
      }`}
    >
      {/* Module Controls (Gray/Green) - Right aligned like Divi */}
      <div className="absolute top-0 right-0 hidden group-hover/module:flex z-30">
          <div className="text-white text-[9px] px-1.5 py-0.5 flex items-center gap-1 cursor-move shadow-sm" style={{ backgroundColor: controlBg }}>
             <button className="hover:bg-white/20 rounded p-[1px]" title="Move"><Move size={10} /></button>
             <button 
               onClick={handleSettings}
               className="hover:bg-white/20 rounded p-[1px]" 
               title="Settings"
             ><Settings size={10} /></button>
             <button 
               onClick={handleDuplicate}
               className="hover:bg-white/20 rounded p-[1px]" 
               title="Duplicate"
             ><Copy size={10} /></button>
             <button 
               onClick={handleDelete}
               className="hover:bg-red-500 rounded p-[1px]" 
               title="Delete"
             ><Trash2 size={10} /></button>
          </div>
      </div>
      
      <GenericModuleRenderer 
        node={node}
        isActive={isActive}
      />
    </div>
  );
};
