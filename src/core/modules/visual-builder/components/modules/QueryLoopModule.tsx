import React from 'react';
import { BuilderNode, ModuleProps } from '../../types';
import { GenericModuleRenderer } from '../GenericModuleRenderer';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { ModuleWrapper } from '../canvas/ModuleWrapper';
import { SortableItem } from '../canvas/SortableItem';
import { useBuilderStore } from '../../store/useBuilderStore';
import { generateNode } from '../../utils/node-factory';
import { Database, ListFilter, Plus, RefreshCw } from 'lucide-react';
import { Button } from '@/core/ui/library/button';
import { cn } from "@/core/ui/utils";
import { createPortal } from 'react-dom';
import { FloatingActionMenu } from '../canvas/FloatingActionMenu';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

/**
 * QueryLoopModule
 * Renders a list of items based on a Supabase query.
 * Replicates the "Blog" or "Portfolio" functionality using dynamic content.
 */
export const QueryLoopModule = ({ node, activeViewport }: ModuleProps) => {
  const { settings, children } = node;
  const table = settings.queryTable || 'core_cms_pages'; // Default to pages
  const limit = settings.queryLimit || 6;
  const orderPath = settings.orderPath || 'created_at';
  const orderDesc = settings.orderDesc ?? true;

  // Fetch Data
  const { data: items, isLoading, error } = useQuery({
    queryKey: ['builder-query-loop', table, limit, orderPath, orderDesc],
    queryFn: async () => {
      let query = supabase
        .from(table)
        .select('*')
        .limit(limit);
      
      if (orderPath) {
        query = query.order(orderPath, { ascending: !orderDesc });
      }

      const { data, error } = await query;
      
      if (error) throw error;
      return data;
    },
    retry: 1
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-48 bg-slate-100 rounded-xl animate-pulse flex flex-col p-4 gap-3">
            <div className="h-4 bg-slate-200 rounded w-1/2" />
            <div className="h-3 bg-slate-200 rounded w-3/4" />
            <div className="h-20 bg-slate-200 rounded mt-auto" />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-red-50 text-red-600 rounded-xl border border-red-100 text-sm flex flex-col items-center gap-2">
        <span className="font-bold">Query Loop Error</span>
        <p className="opacity-80">{(error as unknown).message}</p>
        <code className="text-[10px] bg-red-100 px-2 py-1 rounded">Source: {table}</code>
      </div>
    );
  }

  const addNode = useBuilderStore(state => state.addNode);
  const [showMenu, setShowMenu] = React.useState(false);

  const handleAddModule = (type: string) => {
      const newNode = generateNode('module', 'divi/' + type);
      addNode(node.id, newNode);
      setShowMenu(false);
  };

  const moduleIds = children.map(m => m.id);

  if (!items || items.length === 0) {
    return (
      <div className="p-12 text-center bg-slate-50 border border-dashed rounded-2xl">
        <p className="text-slate-400">No records found in <span className="font-mono text-purple-600">{table}</span>.</p>
      </div>
    );
  }

  // --- LOOP RENDERER ---
  return (
    <div className="query-loop-container space-y-8">
        {/* Header/Info for the Builder */}
        <div className="flex items-center justify-between px-4 py-2 bg-slate-50 border border-slate-200 rounded-t-xl text-[10px] font-bold uppercase tracking-widest text-slate-400">
            <div className="flex items-center gap-2">
                <Database className="w-3 h-3 text-purple-500" />
                <span>Source: {table}</span>
            </div>
            <div className="flex items-center gap-2">
                <ListFilter className="w-3 h-3" />
                <span>{items.length} Records</span>
            </div>
        </div>

        <div 
            className={cn(
                "grid gap-8 p-4 bg-slate-50/30 border border-t-0 rounded-b-xl",
                settings.columns === '2' && "md:grid-cols-2",
                settings.columns === '3' && "md:grid-cols-3",
                settings.columns === '4' && "md:grid-cols-4"
            )}
        >
            {items.map((item, index) => {
                const isTemplate = index === 0; // The first item is the "live" template in the builder

                return (
                    <div 
                        key={item.id || index} 
                        className={cn(
                            "query-loop-item relative p-4 rounded-xl transition-all border group/item",
                            isTemplate ? "bg-white border-purple-200 shadow-sm ring-1 ring-purple-100" : "bg-white/50 border-slate-200 grayscale-[0.2] opacity-80"
                        )}
                    >
                        {isTemplate && (
                            <div className="absolute -top-3 left-4 px-2 bg-purple-600 text-white text-[9px] font-bold rounded uppercase tracking-tighter">
                                Editable Template
                            </div>
                        )}

                        {/* RENDER CHILDREN */}
                        <div className="flex flex-col gap-4">
                            {isTemplate ? (
                                <>
                                    <SortableContext items={moduleIds} strategy={verticalListSortingStrategy}>
                                        {children.map(childNode => (
                                            <SortableItem key={childNode.id} id={childNode.id} data={{ type: 'module', parentId: node.id }}>
                                                <GenericModuleRenderer 
                                                    node={childNode}
                                                    context={item}
                                                />
                                            </SortableItem>
                                        ))}
                                    </SortableContext>

                                    {/* Add Module Button inside Template */}
                                    <div className="text-center opacity-0 group-hover/item:opacity-100 transition-opacity pt-2">
                                        <button 
                                            onClick={() => setShowMenu(true)}
                                            className="bg-purple-600 text-white rounded-full w-6 h-6 flex items-center justify-center shadow-lg hover:scale-110 transition-all border-2 border-white"
                                        >
                                            <Plus size={14} />
                                        </button>
                                    </div>
                                </>
                            ) : (
                                // Static preview iteration
                                children.map(childNode => (
                                    <div key={`${index}-${childNode.id}`} className="pointer-events-none select-none">
                                        <GenericModuleRenderer 
                                            node={childNode}
                                            context={item}
                                        />
                                    </div>
                                ))
                            )}

                            {children.length === 0 && isTemplate && (
                                <div className="text-center py-10 px-4 border-2 border-dashed border-purple-100 rounded-xl">
                                    <p className="text-[11px] text-purple-400 font-medium">Drag modules here to build the template</p>
                                </div>
                            )}
                        </div>
                    </div>
                );
            })}
        </div>

        {showMenu && createPortal(
            <FloatingActionMenu 
                title="Loop Item Module"
                items={[
                    { label: "Text", value: "text", icon: "📝" },
                    { label: "Button", value: "button", icon: "🔘" },
                    { label: "Image", value: "image", icon: "🖼️" },
                    { label: "Blurb", value: "blurb", icon: "📢" }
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

// Utils import for conditional classes
// import { cn } from "@/core/ui/utils"; // Removed duplicate
