import React, { useEffect, useState } from 'react';
import { Editor } from '@tiptap/react';
import { Box, ChevronDown, ChevronRight, Columns, Layout, Rows, Search } from 'lucide-react'; // Keep Chevrons for now or use Divi arrows
import { DiviIcon } from '../icons/DiviIcon';
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Input } from "@/core/ui/library/input";

interface WoodLayersContentProps {
    editor: Editor;
}

export const WoodLayersContent = ({ editor }: WoodLayersContentProps) => {
    const [searchTerm, setSearchTerm] = useState("");
    const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({});
    const [structure, setStructure] = useState<unknown[]>([]);

    // Function to parse document into tree structure
    useEffect(() => {
        if (!editor) return;

        const parseStructure = () => {
            const json = editor.getJSON();
            const nodes: unknown[] = [];
            
            // Recursive parser
            const traverse = (content: unknown[], parentId: string) => {
                return content.map((node, index) => {
                    const id = `node-${parentId}-${index}`;
                    const type = node.type;
                    const isContainer = ['woodSection', 'woodMultiColumnRow', 'woodColumn'].includes(type);
                    
                    const children = node.content ? traverse(node.content, id) : [];
                    
                    // Filter matching search if active
                    if (searchTerm && children.length === 0 && !type.toLowerCase().includes(searchTerm.toLowerCase())) {
                        return null; // Prune non-matches
                    }

                    return {
                        id,
                        type,
                        name: node.type.replace('wood', ''), // e.g. 'Section'
                        children,
                        isContainer
                    };
                }).filter(Boolean);
            };

            setStructure(traverse(json.content || [], 'root'));
        };

        parseStructure();
        
        // Listen to updates
        const updateListener = () => parseStructure();
        editor.on('update', updateListener);
        return () => { editor.off('update', updateListener); }

    }, [editor, searchTerm]);

    const toggleExpand = (id: string) => {
        setExpandedNodes(prev => ({ ...prev, [id]: !prev[id] }));
    };

    const LayerItem = ({ node, depth = 0 }: { node: unknown, depth?: number }) => {
        const isExpanded = expandedNodes[node.id] ?? true; // Default expanded
        
        let IconComponent = Box;
        let color = "#71717a"; // zinc-500
        
        if (node.type === 'woodSection') { IconComponent = Layout; color = "#6c2eb9"; } // Purple
        else if (node.type === 'woodMultiColumnRow') { IconComponent = Rows; color = "#3fb950"; } // Green
        else if (node.type === 'woodColumn') { IconComponent = Columns; color = "#f59e0b"; } // Amber (Orange)
        
        return (
            <div className="select-none">
                <div 
                    className={`flex items-center gap-2 py-1.5 px-2 hover:bg-zinc-100 rounded cursor-pointer group transition-colors text-sm`}
                    style={{ paddingLeft: `${depth * 16 + 8}px` }}
                    onClick={() => {
                        // Select node logic could go here
                        // editor.commands.setNodeSelection(...) needs absolute pos, complex to map back from JSON
                    }}
                >
                     {node.children.length > 0 ? (
                         <button onClick={(e) => { e.stopPropagation(); toggleExpand(node.id); }} className="text-zinc-400 hover:text-zinc-600">
                             {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                         </button>
                     ): <span className="w-3.5" />}
                     
                     <DiviIcon icon={IconComponent} size={14} color={color} />
                     <span className="font-medium text-zinc-700">{node.name}</span>
                     
                     <div className="ml-auto opacity-0 group-hover:opacity-100 flex gap-1">
                         {/* Quick Actions (Visiblity, etc - future) */}
                     </div>
                </div>
                
                {isExpanded && node.children.length > 0 && (
                    <div className="border-l border-zinc-200 ml-4">
                        {node.children.map((child: unknown) => (
                            <LayerItem key={child.id} node={child} depth={depth + 1} />
                        ))}
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="flex flex-col h-full bg-white">
            <div className="p-2 border-b border-zinc-100">
                <div className="relative">
                    <Search className="absolute left-2 top-1/2 -translate-y-1/2 text-zinc-400 w-3.5 h-3.5" />
                    <Input 
                        placeholder="Filtrar camadas..." 
                        className="h-8 text-xs pl-7 bg-zinc-50 border-zinc-200"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                 Arraste para reordenar (Em breve)
             </div>
        </div>
    );
};
