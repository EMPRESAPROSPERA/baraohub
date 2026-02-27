import React from 'react';
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/core/ui/library/accordion";
import { ColorControl, RangeControl, SelectControl } from './StyleControls';
import { Code, EyeOff, Hash, Layers, LayoutTemplate, Maximize, Move, PaintBucket, ScrollText, Type } from 'lucide-react';
import { DiviIcon } from '../icons/DiviIcon';
import { Input } from "@/core/ui/library/input";
import { Textarea } from "@/core/ui/library/textarea";
import { WoodSpacingControl } from './WoodSpacingControl';
import { WoodColumnLayoutControl } from './WoodColumnLayoutControl';
import { WoodTypographyControl } from './WoodTypographyControl';

interface StylingSectionProps {
  attributes: unknown;
  updateAttributes: (attrs: unknown) => void;
}

import { WoodBackgroundControl } from './WoodBackgroundControl';

export const BackgroundStyling: React.FC<StylingSectionProps> = ({ attributes, updateAttributes }) => (
  <AccordionItem value="background" className="border-b-0">
    <AccordionTrigger className="divi-accordion-trigger">
        <div className="flex items-center gap-3">
            <DiviIcon icon={PaintBucket} />
            <span>Fundo</span>
        </div>
    </AccordionTrigger>
    <AccordionContent className="divi-accordion-content space-y-4">
       {/* Visual Preview */}
       <div className="w-full h-16 rounded-md border border-zinc-200 relative overflow-hidden shadow-sm mb-4"
            style={{ 
                backgroundImage: 'linear-gradient(45deg, #eee 25%, transparent 25%, transparent 75%, #eee 75%, #eee), linear-gradient(45deg, #eee 25%, transparent 25%, transparent 75%, #eee 75%, #eee)',
                backgroundSize: '10px 10px',
                backgroundPosition: '0 0, 5px 5px'
            }}>
           <div className="absolute inset-0" 
                style={{ 
                    backgroundColor: attributes.backgroundColor === 'transparent' ? 'transparent' : attributes.backgroundColor,
                    backgroundImage: attributes.backgroundImage ? `url(${attributes.backgroundImage})` : attributes.backgroundGradient,
                    backgroundSize: attributes.backgroundSize || 'cover',
                    backgroundPosition: attributes.backgroundPosition || 'center',
                    backgroundRepeat: attributes.backgroundRepeat || 'no-repeat',
                    backgroundBlendMode: attributes.backgroundBlend || 'normal',
                }}>
           </div>
       </div>

       <WoodBackgroundControl attributes={attributes} updateAttributes={updateAttributes} />
    </AccordionContent>
  </AccordionItem>
);

export const TypographyStyling: React.FC<StylingSectionProps> = ({ attributes, updateAttributes }) => (
    <AccordionItem value="typography" className="border-b-0">
        <AccordionTrigger className="divi-accordion-trigger">
            <div className="flex items-center gap-2">
                <Type size={14} className="text-[#6c2eb9]" />
                <span>TEXTO E TIPOGRAFIA</span>
            </div>
        </AccordionTrigger>
        <AccordionContent className="px-1 pt-2">
            <WoodTypographyControl attributes={attributes} updateAttributes={updateAttributes} />
        </AccordionContent>
    </AccordionItem>
);

export const SpacingStyling: React.FC<StylingSectionProps> = ({ attributes, updateAttributes }) => (
    <AccordionItem value="spacing" className="border-b-0">
        <AccordionTrigger className="divi-accordion-trigger">
            <div className="flex items-center gap-2">
                <Move size={14} className="text-[#ff7e1d]" />
                <span>ESPAÇAMENTO</span>
            </div>
        </AccordionTrigger>
        <AccordionContent className="divi-accordion-content space-y-4">
            <WoodSpacingControl label="Margem (Margin)" type="margin" attributes={attributes} updateAttributes={updateAttributes} />
            <WoodSpacingControl label="Preenchimento (Padding)" type="padding" attributes={attributes} updateAttributes={updateAttributes} />
        </AccordionContent>
    </AccordionItem>
);

export const LayoutStyling: React.FC<StylingSectionProps> = ({ attributes, updateAttributes }) => (
    <AccordionItem value="layout" className="border-b-0">
         <AccordionTrigger className="divi-accordion-trigger">
            <div className="flex items-center gap-2">
                <LayoutTemplate size={14} className="text-[#8300e9]" />
                <span>LAYOUT DE COLUNAS</span>
            </div>
        </AccordionTrigger>
        <AccordionContent className="px-1 pt-2">
            <WoodColumnLayoutControl attributes={attributes} updateAttributes={updateAttributes} />
        </AccordionContent>
    </AccordionItem>
);

export const CustomCssStyling: React.FC<StylingSectionProps> = ({ attributes, updateAttributes }) => (
    <AccordionItem value="custom_css" className="border-b-0">
        <AccordionTrigger className="divi-accordion-trigger">
            <div className="flex items-center gap-2">
                <Code size={14} className="text-slate-500" />
                <span>CSS PERSONALIZADO</span>
            </div>
        </AccordionTrigger>
        <AccordionContent className="divi-accordion-content space-y-3">
             <div className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-500 uppercase">Elemento Principal</label>
                <Textarea 
                    value={attributes.customCssMain || attributes.customCss || ''} 
                    onChange={(e) => updateAttributes({ customCssMain: e.target.value })} 
                    className="min-h-[80px] text-[10px] font-mono bg-slate-50 border-slate-200 focus:border-blue-400"
                    placeholder="ex: border: 1px solid red;" 
                />
            </div>
             <div className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-500 uppercase">Antes (Before)</label>
                <Textarea 
                    value={attributes.customCssBefore || ''} 
                    onChange={(e) => updateAttributes({ customCssBefore: e.target.value })} 
                    className="min-h-[60px] text-[10px] font-mono bg-slate-50 border-slate-200 focus:border-blue-400"
                    placeholder="ex: content: '';" 
                />
            </div>
             <div className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-500 uppercase">Depois (After)</label>
                <Textarea 
                    value={attributes.customCssAfter || ''} 
                    onChange={(e) => updateAttributes({ customCssAfter: e.target.value })} 
                    className="min-h-[60px] text-[10px] font-mono bg-slate-50 border-slate-200 focus:border-blue-400"
                    placeholder="ex: clear: both;" 
                />
            </div>
        </AccordionContent>
    </AccordionItem>
);

export const IdClassesStyling: React.FC<StylingSectionProps> = ({ attributes, updateAttributes }) => (
    <AccordionItem value="id_classes" className="border-b-0">
        <AccordionTrigger className="divi-accordion-trigger">
            <div className="flex items-center gap-2">
                <Hash size={14} className="text-slate-500" />
                <span>ID E CLASSES CSS</span>
            </div>
        </AccordionTrigger>
        <AccordionContent className="divi-accordion-content space-y-3">
            <div className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-500 uppercase">ID CSS</label>
                <Input 
                    value={attributes.cssId || ''} 
                    onChange={(e) => updateAttributes({ cssId: e.target.value })} 
                    className="h-7 text-[10px] font-mono bg-white"
                    placeholder="meu-id-unico" 
                />
            </div>
            <div className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-500 uppercase">Classe CSS</label>
                <Input 
                    value={attributes.className || ''} 
                    onChange={(e) => updateAttributes({ className: e.target.value })} 
                    className="h-7 text-[10px] font-mono bg-white"
                    placeholder="minha-classe-personalizada" 
                />
            </div>
        </AccordionContent>
    </AccordionItem>
);

export const AttributesStyling: React.FC<StylingSectionProps> = ({ attributes, updateAttributes }) => (
    <AccordionItem value="attributes" className="border-b-0">
        <AccordionTrigger className="divi-accordion-trigger">
            <div className="flex items-center gap-2">
                <Hash size={14} className="text-slate-500" />
                <span>ATRIBUTOS</span>
            </div>
        </AccordionTrigger>
        <AccordionContent className="divi-accordion-content space-y-3">
            <div className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-500 uppercase">Title Attribute</label>
                <Input 
                    value={attributes?.titleAttribute || ''} 
                    onChange={(e) => updateAttributes({ titleAttribute: e.target.value })} 
                    className="h-7 text-[10px] bg-white"
                    placeholder="Texto do título (tooltip)" 
                />
                <p className="text-[9px] text-zinc-400 mt-1">Aparece ao passar o mouse sobre o elemento</p>
            </div>
            <div className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-500 uppercase">Alt Text</label>
                <Input 
                    value={attributes?.altAttribute || ''} 
                    onChange={(e) => updateAttributes({ altAttribute: e.target.value })} 
                    className="h-7 text-[10px] bg-white"
                    placeholder="Texto alternativo para imagens" 
                />
                <p className="text-[9px] text-zinc-400 mt-1">Importante para acessibilidade e SEO</p>
            </div>
        </AccordionContent>
    </AccordionItem>
);

export const VisibilityStyling: React.FC<StylingSectionProps> = ({ attributes, updateAttributes }) => {
    const toggleDisabled = (device: string) => {
        const current = attributes.disabledOn || [];
        if (current.includes(device)) {
            updateAttributes({ disabledOn: current.filter((d: string) => d !== device) });
        } else {
            updateAttributes({ disabledOn: [...current, device] });
        }
    };

    return (
        <AccordionItem value="visibility" className="border-b-0">
            <AccordionTrigger className="divi-accordion-trigger">
                <div className="flex items-center gap-2">
                    <EyeOff size={14} className="text-slate-500" />
                    <span>VISIBILIDADE</span>
                </div>
            </AccordionTrigger>
            <AccordionContent className="px-1 pt-2 space-y-4">
                 <div className="space-y-2">
                    <label className="text-[10px] font-bold text-zinc-500 uppercase block">Desativar em</label>
                    <div className="flex gap-2">
                        {['phone', 'tablet', 'desktop'].map(device => (
                            <button 
                                key={device}
                                onClick={() => toggleDisabled(device)}
                                className={`px-3 py-1.5 text-[10px] uppercase font-bold rounded border transition-colors ${
                                    (attributes.disabledOn || []).includes(device) 
                                    ? 'bg-red-50 text-red-600 border-red-200' 
                                    : 'bg-white text-zinc-500 border-zinc-200 hover:border-blue-400'
                                }`}
                            >
                                {device === 'phone' ? 'Celular' : device === 'tablet' ? 'Tablet' : 'Desktop'}
                            </button>
                        ))}
                    </div>
                 </div>

                 <SelectControl 
                    label="Transbordamento (Overflow)"
                    value={attributes.overflow}
                    options={[
                        { label: 'Visível (Padrão)', value: 'visible' },
                        { label: 'Oculto (Hidden)', value: 'hidden' },
                        { label: 'Rolagem (Scroll)', value: 'scroll' },
                        { label: 'Automático', value: 'auto' },
                    ]}
                    onChange={(val) => updateAttributes({ overflow: val })}
                 />
            </AccordionContent>
        </AccordionItem>
    );
};

export const PositionStyling: React.FC<StylingSectionProps> = ({ attributes, updateAttributes }) => (
    <AccordionItem value="position" className="border-b-0">
        <AccordionTrigger className="divi-accordion-trigger">
            <div className="flex items-center gap-2">
                <Layers size={14} className="text-slate-500" />
                <span>POSIÇÃO</span>
            </div>
        </AccordionTrigger>
        <AccordionContent className="divi-accordion-content space-y-3">
             <SelectControl 
                label="Posição"
                value={attributes.position}
                options={[
                    { label: 'Relativa (Padrão)', value: 'relative' },
                    { label: 'Estática', value: 'static' },
                    { label: 'Absoluta', value: 'absolute' },
                    { label: 'Fixa', value: 'fixed' },
                ]}
                onChange={(val) => updateAttributes({ position: val })}
             />
             
             <div className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-500 uppercase">Z-Index</label>
                <Input 
                    type="number"
                    value={attributes.zIndex && attributes.zIndex !== 'auto' ? attributes.zIndex : ''} 
                    onChange={(e) => updateAttributes({ zIndex: e.target.value })} 
                    className="h-7 text-[10px] font-mono bg-white"
                    placeholder="Auto" 
                />
            </div>
        </AccordionContent>
    </AccordionItem>
);

import { WoodSizingControl } from './WoodSizingControl';
import { WoodFilterControl } from './WoodFilterControl';
import { WoodTransformControl } from './WoodTransformControl';
import { MousePointer2, SlidersHorizontal } from 'lucide-react';

export const SizingStyling: React.FC<StylingSectionProps> = ({ attributes, updateAttributes }) => (
    <AccordionItem value="sizing" className="border-b-0">
        <AccordionTrigger className="divi-accordion-trigger">
            <div className="flex items-center gap-2">
                <Maximize size={14} className="text-[#8300e9]" />
                <span>DIMENSIONAMENTO</span>
            </div>
        </AccordionTrigger>
        <AccordionContent className="px-1 pt-2">
            <WoodSizingControl attrs={attributes} updateAttributes={updateAttributes} />
        </AccordionContent>
    </AccordionItem>
);

export const FilterStyling: React.FC<StylingSectionProps> = ({ attributes, updateAttributes }) => (
  <AccordionItem value="filters" className="border-b-0">
    <AccordionTrigger className="divi-accordion-trigger">
        <div className="flex items-center gap-2">
            <PaintBucket size={14} className="text-[#E02B20]" />
            <span>FILTROS</span>
        </div>
    </AccordionTrigger>
    <AccordionContent className="px-1 pt-2">
        <WoodFilterControl attrs={attributes} updateAttributes={updateAttributes} />
    </AccordionContent>
  </AccordionItem>
);

export const TransformStyling: React.FC<StylingSectionProps> = ({ attributes, updateAttributes }) => (
  <AccordionItem value="transforms" className="border-b-0">
    <AccordionTrigger className="divi-accordion-trigger">
        <div className="flex items-center gap-2">
            <Move size={14} className="text-[#29C4A9]" />
            <span>TRANSFORMAÇÃO</span>
        </div>
    </AccordionTrigger>
    <AccordionContent className="px-1 pt-2">
        <WoodTransformControl attrs={attributes} updateAttributes={updateAttributes} />
    </AccordionContent>
  </AccordionItem>
);

import { WoodBorderControl } from './WoodBorderControl';
import { WoodBoxShadowControl } from './WoodBoxShadowControl';

export const ShadowStyling: React.FC<StylingSectionProps> = ({ attributes, updateAttributes }) => (
  <AccordionItem value="shadows" className="border-b-0">
    <AccordionTrigger className="divi-accordion-trigger">
        <div className="flex items-center gap-2">
            <LayoutTemplate size={14} className="text-[#8300e9]" />
            <span>SOMBRA DA CAIXA</span>
        </div>
    </AccordionTrigger>
    <AccordionContent className="px-1 pt-2">
        <WoodBoxShadowControl attrs={attributes} updateAttributes={updateAttributes} />
    </AccordionContent>
  </AccordionItem>
);

import { WoodDividerControl } from './WoodDividerControl';
import { Divide } from 'lucide-react';

export const DividerStyling: React.FC<StylingSectionProps> = ({ attributes, updateAttributes }) => (
  <AccordionItem value="dividers" className="border-b-0">
    <AccordionTrigger className="divi-accordion-trigger">
        <div className="flex items-center gap-2">
            <Divide size={14} className="text-[#6c2eb9]" />
            <span>SEPARADORES</span>
        </div>
    </AccordionTrigger>
    <AccordionContent className="px-1 pt-2">
        <WoodDividerControl attributes={attributes} updateAttributes={updateAttributes} />
    </AccordionContent>
  </AccordionItem>
);

export const BorderStyling: React.FC<StylingSectionProps> = ({ attributes, updateAttributes }) => (
  <AccordionItem value="borders" className="border-b-0">
    <AccordionTrigger className="divi-accordion-trigger">
        <div className="flex items-center gap-2">
            <LayoutTemplate size={14} className="text-[#8300e9]" />
            <span>BORDAS</span>
        </div>
    </AccordionTrigger>
    <AccordionContent className="px-1 pt-2">
        <WoodBorderControl attrs={attributes} updateAttributes={updateAttributes} />
    </AccordionContent>
  </AccordionItem>
);
