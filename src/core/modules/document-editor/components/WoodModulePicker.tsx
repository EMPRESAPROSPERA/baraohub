import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { 
    Box, Building2, Calendar, Hash, Image as ImageIcon, LayoutGrid, Search, ShoppingCart, Truck, Type, User, X
} from 'lucide-react';


interface WoodModulePickerProps {
    onSelect: (html: string) => void;
    onClose: () => void;
}

export const WoodModulePicker = ({ onSelect, onClose }: WoodModulePickerProps) => {
    const [searchTerm, setSearchTerm] = useState("");
    const [activeCategory, setActiveCategory] = useState<'all' | 'content' | 'layout' | 'commerce'>('all');

    const modules = [
        { 
            label: 'Texto', 
            icon: Type, 
            html: '<wood-text><p>Novo Texto</p></wood-text>',
            desc: 'Adiciona um bloco de texto rico.',
            cat: 'content'
        },
        // ... (preserving existing modules list logic)
        { 
            label: 'Imagem', 
            icon: ImageIcon, 
            html: '<wood-text><img src="https://via.placeholder.com/300" /></wood-text>', 
            desc: 'Adicione uma imagem ao documento.',
            cat: 'content'
        },
        { 
            label: 'Separador', 
            icon: Box, 
            html: '<wood-text><hr/></wood-text>', 
            desc: 'Linha horizontal divisória.',
            cat: 'layout'
        },
        { 
            label: 'Logo da Empresa', 
            icon: Building2, 
            html: '<wood-company-logo></wood-company-logo>',
            desc: 'Exibe o logo configurado nas opções.',
            cat: 'content'
        },
        { 
            label: 'Detalhes da Empresa', 
            icon: Building2, 
            html: '<wood-company-details></wood-company-details>',
            desc: 'Nome, CNPJ e endereço da empresa.',
            cat: 'content'
        },
        { 
            label: 'Info do Cliente', 
            icon: User, 
            html: '<wood-customer-info></wood-customer-info>',
            desc: 'Dados do cliente do orçamento.',
            cat: 'content'
        },
        { 
            label: 'Tabela de Itens', 
            icon: LayoutGrid, 
            html: '<wood-items-table></wood-items-table>',
            desc: 'Lista de produtos dinâmica e calculada.',
            cat: 'commerce'
        },
         { 
            label: 'Número do Pedido', 
            icon: Hash, 
            html: '<wood-order-number></wood-order-number>',
            desc: 'Número único de identificação.',
            cat: 'commerce'
        },
        { 
            label: 'Data do Pedido', 
            icon: Calendar, 
            html: '<wood-order-date></wood-order-date>',
            desc: 'Data de emissão da proposta.',
            cat: 'commerce'
        },
        { 
            label: 'Previsão de Entrega', 
            icon: Truck, 
            html: '<wood-delivery-forecast></wood-delivery-forecast>',
            desc: 'Data estimada para entrega.',
            cat: 'commerce'
        },
        { 
            label: 'Vendedor', 
            icon: User, 
            html: '<wood-salesperson></wood-salesperson>',
            desc: 'Nome do vendedor responsável.',
            cat: 'commerce'
        },
    ];

    const filteredModules = useMemo(() => {
        return modules.filter(m => {
            const matchesSearch = m.label.toLowerCase().includes(searchTerm.toLowerCase()) || m.desc.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesCategory = activeCategory === 'all' || m.cat === activeCategory;
            return matchesSearch && matchesCategory;
        });
    }, [modules, searchTerm, activeCategory]);

    // Handle Esc
    useEffect(() => {
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        }
        window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, [onClose]);

    // Focus input
    useEffect(() => {
        const input = document.getElementById('wood-module-search');
        if (input) input.focus();
    }, []);

    const CategoryTab = ({ id, label }: unknown) => (
        <button 
            onClick={() => setActiveCategory(id)}
            className={`et-vb-library-filter-button ${activeCategory === id ? 'et-vb-active' : ''}`}
        >
            {label}
        </button>
    )

    return createPortal(
        <div className="et-vb-modal-wrapper" style={{ zIndex: 100000 }}>
             <div className="et-vb-modal-overlay" onClick={onClose} />
             <div className="et-vb-modal et-vb-modal-library et-vb-modal-settings--enabled">
                
                {/* Header */}
                <div className="et-vb-modal-header">
                     <span className="et-vb-modal-title">Inserir Módulo</span>
                     
                     <div className="et-vb-modal-window-controls">
                         <button className="et-vb-button-icon et-vb-modal-close" onClick={onClose}>
                             <X size={18} />
                         </button>
                     </div>
                </div>

                {/* Subheader / Tabs */}
                <div className="et-vb-library-filters" style={{ padding: '16px 24px', borderBottom: '1px solid #e1e3e8', display: 'flex', flexDirection: 'column', gap: '16px', backgroundColor: '#F6F7FB' }}>
                     
                     {/* Search */}
                     <div className="et-vb-field-input-wrapper">
                         <Search className="et-vb-field-icon" size={16} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', opacity: 0.5 }} />
                         <input 
                            id="wood-module-search"
                            type="text" 
                            className="et-vb-field-input" 
                            placeholder="Pesquisar..." 
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            style={{ paddingLeft: 32 }}
                        />
                     </div>

                    {/* Tabs */}
                    <div className="et-vb-library-filter-groups">
                         <div className="et-vb-library-filter-group" style={{ display: 'flex', gap: 4 }}>
                            <CategoryTab id="all" label="Todos" />
                            <CategoryTab id="content" label="Conteúdo" />
                            <CategoryTab id="layout" label="Layout" />
                            <CategoryTab id="commerce" label="Comércio" />
                         </div>
                    </div>
                </div>

                {/* Body / Grid */}
                <div className="et-vb-modal-content" style={{ padding: 24, overflowY: 'auto' }}>
                     <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: 12 }}>
                        {filteredModules.map((mod, i) => (
                            <div 
                                key={i}
                                className="et-vb-library-item"
                                onClick={() => onSelect(mod.html)}
                                style={{ 
                                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                                    padding: 16, border: '1px solid #E1E3E8', borderRadius: 3, cursor: 'pointer',
                                    backgroundColor: '#fff', transition: 'all 0.2s'
                                }}
                            >
                                 <div style={{ color: '#888', marginBottom: 8 }}>
                                     <mod.icon size={24} strokeWidth={1.5} />
                                 </div>
                                 <div className="et-vb-library-item-title" style={{ fontSize: 13, fontWeight: 600, color: '#32373c', textAlign: 'center' }}>
                                    {mod.label}
                                 </div>
                            </div>
                        ))}
                     </div>
                </div>

             </div>
        </div>,
        document.body
    );
};
