import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { BuilderNode } from '../../types';
import { ModuleWrapper } from './ModuleWrapper';
import { SortableItem } from './SortableItem';
import { FloatingActionMenu } from './FloatingActionMenu';
import { generateNode } from '../../utils/node-factory';
import { useBuilderStore } from '../../store/useBuilderStore';
import { Plus } from 'lucide-react';

interface ColumnComponentProps {
  node: BuilderNode;
}

export const ColumnComponent: React.FC<ColumnComponentProps> = ({ node }) => {
  const [showMenu, setShowMenu] = useState(false);
  const addNode = useBuilderStore(state => state.addNode);

  const { setNodeRef } = useDroppable({
    id: node.id,
    data: { type: 'column' }
  });

  const moduleIds = node.children.map(m => m.id);

  const handleAddModule = (type: string) => {
      const newNode = generateNode('module', 'divi/' + type);
      addNode(node.id, newNode);
      setShowMenu(false);
  };

  return (
    <div 
      ref={setNodeRef} 
      className={`flex-1 flex flex-col gap-[30px] min-h-[80px] transition-colors p-2 relative group/col ${node.children.length === 0 ? 'bg-gray-50/50 border border-dashed border-gray-200 rounded' : ''}`}
    >
       <SortableContext items={moduleIds} strategy={verticalListSortingStrategy}>
           {node.children.map(module => (
               module.type === 'module' && (
                 <SortableItem key={module.id} id={module.id} data={{ type: 'module', parentId: node.id }}>
                    <ModuleWrapper node={module} />
                 </SortableItem>
               )
           ))}
       </SortableContext>
       
       {/* Add Module Placeholder */}
       <div className={`${node.children.length === 0 ? 'opacity-100' : 'opacity-0 hover:opacity-100 group-hover/col:opacity-100'} text-center py-2 transition-all`}>
          <button 
            onClick={() => setShowMenu(true)}
            className="bg-[#4c5866] text-white rounded-full w-7 h-7 inline-flex items-center justify-center shadow hover:scale-110 transition-all border-2 border-white text-lg relative z-20"
            title="Insert Module"
            style={{ backgroundColor: '#4c5866' }}
          ><Plus size={18} /></button>
       </div>

       {showMenu && createPortal(
           <FloatingActionMenu 
              title="Insert Module"
              items={[
                  { label: "Text", value: "text", icon: "📝" },
                  { label: "Button", value: "button", icon: "🔘" },
                  { label: "Image", value: "image", icon: "🖼️" },
                  { label: "Blurb", value: "blurb", icon: "📢" },
                  { label: "Divider", value: "divider", icon: "➖" },
                  { label: "Testimonial", value: "testimonial", icon: "👤" },
                  { label: "Slider", value: "slider", icon: "🎞️" },
                  { label: "Accordion", value: "accordion", icon: "🪗" },
                  { label: "Contact Form", value: "form", icon: "📧" },
                  { label: "Query Loop", value: "QueryLoop", icon: "🔄" }
              ]}
              onSelect={handleAddModule}
              onClose={() => setShowMenu(false)}
              type="module"
              setOpen={setShowMenu}
           />,
           document.body
       )}
    </div>
  );
};
