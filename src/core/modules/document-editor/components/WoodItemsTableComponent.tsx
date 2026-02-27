import { NodeViewProps, NodeViewWrapper } from '@tiptap/react';
import { WoodBlockWrapper } from './WoodBlockWrapper';
import React, { useEffect, useState } from 'react';
import { PlusCircle, Trash } from 'lucide-react';

interface Item {
    id: string;
    code: string;
    description: string;
    qty: number;
    unitPrice: number;
    m3: number;
}

export const WoodItemsTableComponent = (props: NodeViewProps) => {
  const { node, updateAttributes } = props;
  
  // Initialize state from attributes or default
  const [items, setItems] = useState<Item[]>(node.attrs.items || []);
  const columns = node.attrs.columns || [
    { id: 'code', label: 'CÓDIGO', width: '60px' },
    { id: 'desc', label: 'DESCRIÇÃO DO PRODUTO', width: '1fr' },
    { id: 'qty', label: 'QUANTIDADE', width: '80px' },
    { id: 'unit', label: 'UNITÁRIO', width: '80px' },
    { id: 'total', label: 'TOTAL', width: '80px' },
    { id: 'm3', label: 'M3', width: '60px' },
  ];
  const themeColor = node.attrs.themeColor || '#2F5C34';

  const [paymentMethod, setPaymentMethod] = useState(node.attrs.paymentMethod || 'Dinheiro');
  const [paymentValue, setPaymentValue] = useState(node.attrs.paymentValue || 0);

  // Sync state to Node attributes with deep check optimization
  useEffect(() => {
     const currentAttrs = {
         items: node.attrs.items,
         paymentMethod: node.attrs.paymentMethod,
         paymentValue: node.attrs.paymentValue
     };
     const newAttrs = { items, paymentMethod, paymentValue };
     
     if (JSON.stringify(currentAttrs) !== JSON.stringify(newAttrs)) {
         updateAttributes(newAttrs);
     }
  });

  const updateItem = (index: number, field: keyof Item, value: unknown) => {
      const newItems = [...items];
      newItems[index] = { ...newItems[index], [field]: value };
      setItems(newItems);
  };

  const addItem = () => {
      setItems([...items, { id: Date.now().toString(), code: '', description: '', qty: 1, unitPrice: 0, m3: 0 }]);
  };

  const removeItem = (index: number) => {
      const newItems = items.filter((_, i) => i !== index);
      setItems(newItems);
  };

  const formatCurrency = (val: number) => {
      return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  // Safety checks
  const safeItems = Array.isArray(items) ? items : [];
  const safeColumns = Array.isArray(columns) ? columns : [];

  const total = safeItems.reduce((acc, item) => acc + ((item.qty || 0) * (item.unitPrice || 0)), 0);
  const totalM3 = safeItems.reduce((acc, item) => acc + (item.m3 || 0), 0);

  // Helper to build grid-template-columns string
  const gridTemplate = safeColumns.map((c: unknown) => c.width || '1fr').join(' ') + ' 30px'; // +30px for actions

  return (
    <WoodBlockWrapper 
      node={node}
      selected={props.selected}
      getPos={props.getPos}
      updateAttributes={props.updateAttributes}
      deleteNode={props.deleteNode}
      editor={props.editor}
      className={`my-4 font-sans text-xs transition-all duration-200 ${props.selected ? 'rounded-lg shadow-lg' : ''}`}
    >
       {/* Table Container */}
       <div className="border border-zinc-200 rounded-lg overflow-hidden shadow-sm">
           
           {/* Header */}
           <div 
                className="grid text-white font-bold text-center items-center py-1 transition-colors"
                style={{ gridTemplateColumns: gridTemplate, backgroundColor: themeColor }}
           >
               {safeColumns.map((col: unknown) => (
                   <div key={col.id} className="border-r border-white/20 h-full flex items-center justify-center px-1">
                       {col.label}
                   </div>
               ))}
               <div className="w-8"></div> {/* Actions column */}
           </div>

           {/* Rows */}
           <div className="bg-[#F9F9F7]"> 
               {/* Group Header simulation */}
               <div className="px-2 py-1 bg-[#EBE5D5] font-bold text-[#5C5C5C] text-[10px] uppercase border-b border-white">
                   PRODUTOS DIVERSOS - {totalM3.toFixed(4)}m3
               </div>

               {safeItems.map((item, index) => (
                   <div 
                    key={item.id} 
                    className={`grid border-b border-zinc-200 items-center min-h-[28px] ${index % 2 === 0 ? 'bg-white' : 'bg-[#F9F9F7]'} hover:bg-emerald-50 transition-colors group`}
                    style={{ gridTemplateColumns: gridTemplate }}
                   >
                       {/* DYNAMIC ROW RENDERING BASED ON COLUMNS */}
                       {safeColumns.map((col: unknown) => {
                           if (col.id === 'code') return (
                               <input key={col.id} className="w-full h-full bg-transparent px-2 text-center outline-none" value={item.code} onChange={(e) => updateItem(index, 'code', e.target.value)} />
                           );
                           if (col.id === 'desc') return (
                               <input key={col.id} className="w-full h-full bg-transparent px-2 text-left outline-none uppercase font-semibold text-zinc-700" value={item.description} onChange={(e) => updateItem(index, 'description', e.target.value)} />
                           );
                           if (col.id === 'qty') return (
                               <input key={col.id} type="number" className="w-full h-full bg-transparent px-2 text-center outline-none" value={item.qty} onChange={(e) => updateItem(index, 'qty', parseFloat(e.target.value) || 0)} />
                           );
                           if (col.id === 'unit') return (
                                <div key={col.id} className="w-full h-full flex items-center justify-center relative group-focus-within:border-emerald-500">
                                     <input type="number" className="w-full h-full bg-transparent px-2 text-right outline-none opacity-0 absolute inset-0 z-10" value={item.unitPrice} onChange={(e) => updateItem(index, 'unitPrice', parseFloat(e.target.value) || 0)} />
                                    <span className="text-zinc-600 z-0">{formatCurrency(item.unitPrice)}</span>
                                </div>
                           );
                           if (col.id === 'total') return (
                                <div key={col.id} className="w-full h-full flex items-center justify-center px-2 text-right font-bold text-zinc-700">
                                    {formatCurrency((item.qty || 0) * (item.unitPrice || 0))}
                                </div>
                           );
                            if (col.id === 'm3') return (
                               <input key={col.id} type="number" className="w-full h-full bg-transparent px-2 text-right outline-none text-[10px] text-zinc-500" value={item.m3} onChange={(e) => updateItem(index, 'm3', parseFloat(e.target.value) || 0)} />
                           );
                           return <div key={col.id}></div>;
                       })}
                       
                       {/* Remove Button (Fixed Last Col) */}
                       <div className="flex items-center justify-center opacity-0 group-hover:opacity-100 cursor-pointer text-red-400 hover:text-red-600" onClick={() => removeItem(index)}>
                           <Trash size={12} />
                       </div>
                   </div>
               ))}
           </div>
           
           {/* Add Button */}
           <div className="p-2 border-t border-zinc-200 bg-white flex justify-center cursor-pointer hover:bg-emerald-50 transition-colors" onClick={addItem}>
                <PlusCircle size={16} className="text-emerald-600" />
           </div>
       </div>

       {/* Footer Totals */}
       <div className="mt-4 flex bg-[#EBEBEB] rounded-lg p-3 text-sm"> {/* Light Gray footer bg */}
            <div className="flex-1 space-y-1">
                <div className="font-bold mb-1">FORMA DE PAGAMENTO</div>
                <div className="flex items-center gap-2 font-mono text-zinc-600">
                    <span>Dinheiro...........................</span>
                    <span className="font-bold">{formatCurrency(total)}</span>
                </div>
            </div>

            <div className="w-[300px] space-y-1 text-right">
                <div className="flex justify-between font-bold text-zinc-600 text-xs">
                    <span>TOTAL DOS PRODUTOS:</span>
                    <span>{formatCurrency(total)}</span>
                </div>
                <div className="flex justify-between font-bold text-zinc-600 text-xs">
                    <span>TOTAL DO PEDIDO:</span>
                    <span>{formatCurrency(total)}</span>
                </div>
                <div className="flex justify-between items-center bg-[#D4D4D0] px-2 py-1 rounded mt-2">
                    <span className="font-bold text-[#8C7D52]">TOTAL PAGO:</span> {/* Golden Text */}
                    <span className="font-bold text-[#8C7D52] text-lg">{formatCurrency(total)}</span>
                </div>
                <div className="text-right text-xs font-bold text-zinc-500 mt-1">
                    {totalM3.toFixed(4)} m3
                </div>
            </div>
       </div>

    </WoodBlockWrapper>
  );
};
