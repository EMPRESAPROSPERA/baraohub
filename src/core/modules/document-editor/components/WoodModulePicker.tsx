import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Type, Image as ImageIcon, Briefcase, FileText, UserSquare2, Table, LayoutTemplate, X, Building2 } from 'lucide-react';

interface WoodModulePickerProps {
    onSelect: (html: string) => void;
    onClose: () => void;
    anchorElement: HTMLElement | null;
}

export const WoodModulePicker = ({ onSelect, onClose, anchorElement }: WoodModulePickerProps) => {
    const [coords, setCoords] = useState({ top: 0, left: 0 });

    useEffect(() => {
        if (anchorElement) {
            const updatePosition = () => {
                 const rect = anchorElement.getBoundingClientRect();
                 // Center below the anchor (Fixed positioning relative to viewport)
                 const menuWidth = 256; // w-64 = 16rem = 256px
                 const left = rect.left + (rect.width / 2) - (menuWidth / 2);
                 const top = rect.bottom + 8; // 8px gap
                 
                 // Basic boundary check (keep away from edges if needed)
                 // For now simple positioning
                 setCoords({ top, left });
            };

            updatePosition();
            // Update on scroll/resize could be added here if needed, but menu is usually transient
            window.addEventListener('scroll', updatePosition, true);
            window.addEventListener('resize', updatePosition);
            
            return () => {
                window.removeEventListener('scroll', updatePosition, true);
                window.removeEventListener('resize', updatePosition);
            }
        }
    }, [anchorElement]);

    const modules = [
        { 
            label: 'Bloco de Texto', 
            icon: Type, 
            html: '<wood-text><p>Novo Texto</p></wood-text>',
            desc: 'Adiciona um parágrafo de texto simples.'
        },
        { 
            label: 'Logo da Empresa', 
            icon: ImageIcon, 
            html: '<wood-company-logo></wood-company-logo>',
            desc: 'Exibe o logo da empresa configurado.'
        },
        { 
            label: 'Detalhes da Empresa', 
            icon: Building2, 
            html: '<wood-company-details></wood-company-details>',
            desc: 'Nome, CNPJ, Endereço e Contato.'
        },
        { 
            label: 'Cabeçalho da Empresa', 
            icon: LayoutTemplate, 
            html: '<wood-company-header></wood-company-header>',
            desc: 'Cabeçalho completo com logo e detalhes.'
        },
        { 
            label: 'Info. do Cliente', 
            icon: UserSquare2, 
            html: '<wood-customer-info></wood-customer-info>',
            desc: 'Nome e email do cliente.'
        },
        { 
            label: 'Tabela de Itens', 
            icon: Table, 
            html: '<wood-items-table></wood-items-table>',
            desc: 'Lista de produtos/serviços do orçamento.'
        },
    ];

    return createPortal(
        <>
            {/* Invisible backdrop to close on click outside */}
            <div className="fixed inset-0 z-[99998]" onClick={onClose}></div>
            
            <div 
                className="fixed w-64 bg-white shadow-2xl border border-zinc-200 rounded-lg overflow-hidden z-[99999] animate-in fade-in zoom-in-95 duration-200" 
                style={{ top: coords.top, left: coords.left }}
                onClick={e => e.stopPropagation()}
            >
                <div className="flex justify-between items-center p-2 border-b border-zinc-100 bg-zinc-50">
                    <span className="text-xs font-bold text-zinc-600">Novo Módulo</span>
                    <button onClick={onClose} className="text-zinc-400 hover:text-red-500">
                        <X size={12} />
                    </button>
                </div>
                <div className="p-1 grid gap-1 max-h-64 overflow-y-auto">
                    {modules.map((mod, i) => (
                        <button 
                            key={i}
                            onClick={() => onSelect(mod.html)}
                            className="flex items-start gap-2 p-2 text-xs hover:bg-zinc-100 rounded w-full text-left transition-colors text-zinc-700 group"
                        >
                            <div className="p-1.5 bg-zinc-200 rounded text-zinc-500 group-hover:bg-[#39c65d] group-hover:text-white transition-colors">
                                <mod.icon size={14} />
                            </div>
                            <div>
                                <div className="font-semibold">{mod.label}</div>
                                <div className="text-[10px] text-zinc-400 leading-tight mt-0.5">{mod.desc}</div>
                            </div>
                        </button>
                    ))}
                </div>
            </div>
        </>,
        document.body
    );
};
