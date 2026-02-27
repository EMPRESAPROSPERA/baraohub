import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { 
    AlignCenter, AlignJustify, AlignLeft, AlignRight, 
    Bold, Italic, Strikethrough, Type,
    Underline
} from 'lucide-react';
import { Button } from "@/core/ui/library/button";
import { ColorControl, RangeControl, SelectControl } from './StyleControls';

interface WoodTypographyControlProps {
    attributes: unknown;
    updateAttributes: (attrs: unknown) => void;
}

const TextStyleButtons: React.FC<{
    bold?: boolean;
    italic?: boolean;
    underline?: boolean;
    strikethrough?: boolean;
    onChange: (key: string, val: boolean) => void;
}> = ({ bold, italic, underline, strikethrough, onChange }) => (
    <div className="flex bg-[#F6F7F7] rounded-md p-0.5 border border-[#DCDCDE]">
        <Button 
            variant="ghost" 
            size="sm" 
            className={`h-7 px-2 ${bold ? 'bg-white shadow-sm text-[#2ea3f2]' : 'text-[#6C7781] hover:text-[#1D2327]'}`}
            onClick={() => onChange('bold', !bold)}
        >
            <Bold size={16} strokeWidth={3} />
        </Button>
        <Button 
            variant="ghost" 
            size="sm" 
            className={`h-7 px-2 ${italic ? 'bg-white shadow-sm text-[#2ea3f2]' : 'text-[#6C7781] hover:text-[#1D2327]'}`}
            onClick={() => onChange('italic', !italic)}
        >
            <Italic size={16} />
        </Button>
        <Button 
            variant="ghost" 
            size="sm" 
            className={`h-7 px-2 ${underline ? 'bg-white shadow-sm text-[#2ea3f2]' : 'text-[#6C7781] hover:text-[#1D2327]'}`}
            onClick={() => onChange('underline', !underline)}
        >
            <Underline size={16} />
        </Button>
        <Button 
            variant="ghost" 
            size="sm" 
            className={`h-7 px-2 ${strikethrough ? 'bg-white shadow-sm text-[#2ea3f2]' : 'text-[#6C7781] hover:text-[#1D2327]'}`}
            onClick={() => onChange('strikethrough', !strikethrough)}
        >
            <Strikethrough size={16} />
        </Button>
    </div>
);

const TextAlignButtons: React.FC<{
    value: string;
    onChange: (val: string) => void;
}> = ({ value, onChange }) => (
    <div className="flex bg-[#F6F7F7] rounded-md p-0.5 border border-[#DCDCDE]">
         <Button 
            variant="ghost" 
            size="sm" 
            className={`h-7 px-2 ${value === 'left' ? 'bg-white shadow-sm text-[#2ea3f2]' : 'text-[#6C7781] hover:text-[#1D2327]'}`}
            onClick={() => onChange('left')}
        >
            <AlignLeft size={16} />
        </Button>
        <Button 
            variant="ghost" 
            size="sm" 
            className={`h-7 px-2 ${value === 'center' ? 'bg-white shadow-sm text-[#2ea3f2]' : 'text-[#6C7781] hover:text-[#1D2327]'}`}
            onClick={() => onChange('center')}
        >
            <AlignCenter size={16} />
        </Button>
        <Button 
            variant="ghost" 
            size="sm" 
            className={`h-7 px-2 ${value === 'right' ? 'bg-white shadow-sm text-[#2ea3f2]' : 'text-[#6C7781] hover:text-[#1D2327]'}`}
            onClick={() => onChange('right')}
        >
            <AlignRight size={16} />
        </Button>
         <Button 
            variant="ghost" 
            size="sm" 
            className={`h-7 px-2 ${value === 'justify' ? 'bg-white shadow-sm text-[#2ea3f2]' : 'text-[#6C7781] hover:text-[#1D2327]'}`}
            onClick={() => onChange('justify')}
        >
            <AlignJustify size={16} />
        </Button>
    </div>
);

const FontControls: React.FC<{
    prefix: string; // 'body' | 'header'
    attributes: unknown;
    updateAttributes: (attrs: unknown) => void;
}> = ({ prefix, attributes, updateAttributes }) => {
    // Helper to get attribute key, e.g., bodyFont -> bodyFont
    const getAttr = (key: string) => attributes?.[`${prefix}${key}`];
    const setAttr = (key: string, val: unknown) => updateAttributes({ [`${prefix}${key}`]: val });

    return (
        <div className="space-y-4 pt-2">
            <SelectControl 
                label="Fonte"
                value={getAttr('Font') || 'Open Sans'}
                options={[
                    { label: 'Open Sans', value: 'Open Sans' },
                    { label: 'Roboto', value: 'Roboto' },
                    { label: 'Lato', value: 'Lato' },
                    { label: 'Montserrat', value: 'Montserrat' },
                    { label: 'Merriweather', value: 'Merriweather' },
                    { label: 'Playfair Display', value: 'Playfair Display' },
                ]}
                onChange={(val) => setAttr('Font', val)}
            />
            
            <div className="space-y-2">
                 <div className="flex justify-between items-center">
                    <label className="text-[11px] font-bold text-[#8a94a6] uppercase tracking-wider">Estilo da Fonte</label>
                </div>
                <div className="flex gap-2">
                     <SelectControl 
                        label=""
                        value={getAttr('FontWeight') || '400'}
                        options={[
                            { label: 'Light', value: '300' },
                            { label: 'Regular', value: '400' },
                            { label: 'Medium', value: '500' },
                            { label: 'Semi Bold', value: '600' },
                            { label: 'Bold', value: '700' },
                            { label: 'Ultra Bold', value: '900' },
                        ]}
                        onChange={(val) => setAttr('FontWeight', val)}
                        className="w-[120px]"
                    />
                    <TextStyleButtons 
                        bold={false} // Use dedicated weight control instead
                        italic={getAttr('FontStyle') === 'italic'}
                        underline={getAttr('TextDecoration') === 'underline'}
                        strikethrough={getAttr('TextDecoration') === 'line-through'}
                        onChange={(k, v) => {
                            if (k === 'italic') setAttr('FontStyle', v ? 'italic' : 'normal');
                            if (k === 'underline') setAttr('TextDecoration', v ? 'underline' : 'none');
                            if (k === 'strikethrough') setAttr('TextDecoration', v ? 'line-through' : 'none');
                        }}
                    />
                </div>
            </div>

            <div className="space-y-2">
                 <label className="text-[11px] font-bold text-[#8a94a6] uppercase tracking-wider">Alinhamento do Texto</label>
                 <TextAlignButtons 
                    value={attributes?.textOrientation || 'left'} 
                    onChange={(val) => updateAttributes({ textOrientation: val })} // Usually global for the module, not per font type, but can be split if needed
                 />
            </div>
            
             <ColorControl 
                label="Cor do Texto" 
                value={getAttr('TextColor')} 
                onChange={(val) => setAttr('TextColor', val)} 
            />

             <RangeControl 
                label="Tamanho do Texto" 
                value={parseFloat(getAttr('FontSize')) || 14} 
                min={10} max={100} unit="px" 
                onChange={(val) => setAttr('FontSize', `${val}px`)} 
            />

            <RangeControl 
                label="Espaçamento entre Letras" 
                value={parseFloat(getAttr('LetterSpacing')) || 0} 
                min={-2} max={10} unit="px" 
                onChange={(val) => setAttr('LetterSpacing', `${val}px`)} 
            />

             <RangeControl 
                label="Altura da Linha" 
                value={parseFloat(getAttr('LineHeight')) || 1.7} 
                min={0.8} max={3} step={0.1} unit="em" 
                onChange={(val) => setAttr('LineHeight', `${val}em`)} 
            />
        </div>
    );
};

const ListControls: React.FC<{
    attributes: unknown;
    updateAttributes: (attrs: unknown) => void;
}> = ({ attributes, updateAttributes }) => (
    <div className="space-y-4 pt-2">
         <div className="space-y-2">
            <label className="text-[11px] font-bold text-[#8a94a6] uppercase tracking-wider">Lista Não Ordenada (UL)</label>
            <SelectControl 
                label=""
                value={attributes?.ulType || 'disc'}
                options={[
                    { label: 'Disco (Padrão)', value: 'disc' },
                    { label: 'Círculo', value: 'circle' },
                    { label: 'Quadrado', value: 'square' },
                    { label: 'Nenhum', value: 'none' },
                ]}
                onChange={(val) => updateAttributes({ ulType: val })}
            />
            <SelectControl 
                label="Posição"
                value={attributes?.ulPosition || 'outside'}
                options={[
                    { label: 'Exterior', value: 'outside' },
                    { label: 'Interior', value: 'inside' },
                ]}
                onChange={(val) => updateAttributes({ ulPosition: val })}
            />
             <RangeControl 
                label="Recuo do Item" 
                value={parseFloat(attributes?.ulItemIndent) || 0} 
                min={0} max={100} unit="px" 
                onChange={(val) => updateAttributes({ ulItemIndent: `${val}px` })} 
            />
        </div>

        <div className="space-y-2 pt-4 border-t border-slate-100">
            <label className="text-[11px] font-bold text-[#8a94a6] uppercase tracking-wider">Lista Ordenada (OL)</label>
            <SelectControl 
                label=""
                value={attributes?.olType || 'decimal'}
                options={[
                    { label: 'Decimal (1, 2, 3)', value: 'decimal' },
                    { label: 'Romano (I, II, III)', value: 'upper-roman' },
                    { label: 'Alfabeto (A, B, C)', value: 'upper-alpha' },
                    { label: 'Nenhum', value: 'none' },
                ]}
                onChange={(val) => updateAttributes({ olType: val })}
            />
             <SelectControl 
                label="Posição"
                value={attributes?.olPosition || 'outside'}
                options={[
                    { label: 'Exterior', value: 'outside' },
                    { label: 'Interior', value: 'inside' },
                ]}
                onChange={(val) => updateAttributes({ olPosition: val })}
            />
             <RangeControl 
                label="Recuo do Item" 
                value={parseFloat(attributes?.olItemIndent) || 0} 
                min={0} max={100} unit="px" 
                onChange={(val) => updateAttributes({ olItemIndent: `${val}px` })} 
            />
        </div>
    </div>
);

const TextShadowControls: React.FC<{
    attributes: unknown;
    updateAttributes: (attrs: unknown) => void;
}> = ({ attributes, updateAttributes }) => (
    <div className="space-y-4 pt-2">
        <div className="text-xs text-zinc-500 bg-blue-50 border border-blue-200 rounded p-2 mb-4">
            💡 Text Shadow adiciona profundidade ao texto, similar ao Box Shadow.
        </div>
        
        <RangeControl 
            label="Horizontal" 
            value={parseFloat(attributes?.textShadowHorizontal) || 0} 
            min={-50} max={50} unit="px" 
            onChange={(val) => updateAttributes({ textShadowHorizontal: `${val}px` })} 
        />
        
        <RangeControl 
            label="Vertical" 
            value={parseFloat(attributes?.textShadowVertical) || 0} 
            min={-50} max={50} unit="px" 
            onChange={(val) => updateAttributes({ textShadowVertical: `${val}px` })} 
        />
        
        <RangeControl 
            label="Desfoque (Blur)" 
            value={parseFloat(attributes?.textShadowBlur) || 0} 
            min={0} max={50} unit="px" 
            onChange={(val) => updateAttributes({ textShadowBlur: `${val}px` })} 
        />
        
        <ColorControl 
            label="Cor da Sombra" 
            value={attributes?.textShadowColor || 'rgba(0,0,0,0.3)'} 
            onChange={(val) => updateAttributes({ textShadowColor: val })} 
        />
    </div>
);

const LinkControls: React.FC<{
    attributes: unknown;
    updateAttributes: (attrs: unknown) => void;
}> = ({ attributes, updateAttributes }) => (
    <div className="space-y-4 pt-2">
        <div className="text-xs text-zinc-500 bg-blue-50 border border-blue-200 rounded p-2 mb-4">
            🔗 Configure a aparência dos links (&lt;a&gt;) dentro deste módulo.
        </div>
        
        <div className="space-y-2">
            <label className="text-[11px] font-bold text-[#8a94a6] uppercase tracking-wider">Estado Normal</label>
            <ColorControl 
                label="Cor do Link" 
                value={attributes?.linkColor || '#2563eb'} 
                onChange={(val) => updateAttributes({ linkColor: val })} 
            />
            
            <SelectControl 
                label="Decoração"
                value={attributes?.linkDecoration || 'underline'}
                options={[
                    { label: 'Sublinhado', value: 'underline' },
                    { label: 'Nenhuma', value: 'none' },
                    { label: 'Linha Acima', value: 'overline' },
                    { label: 'Linha no Meio', value: 'line-through' },
                ]}
                onChange={(val) => updateAttributes({ linkDecoration: val })}
            />
        </div>

        <div className="space-y-2 pt-4 border-t border-slate-100">
            <label className="text-[11px] font-bold text-[#8a94a6] uppercase tracking-wider">Estado Hover</label>
            <ColorControl 
                label="Cor do Link (Hover)" 
                value={attributes?.linkHoverColor || '#1d4ed8'} 
                onChange={(val) => updateAttributes({ linkHoverColor: val })} 
            />
            
            <SelectControl 
                label="Decoração (Hover)"
                value={attributes?.linkHoverDecoration || 'underline'}
                options={[
                    { label: 'Sublinhado', value: 'underline' },
                    { label: 'Nenhuma', value: 'none' },
                    { label: 'Linha Acima', value: 'overline' },
                    { label: 'Linha no Meio', value: 'line-through' },
                ]}
                onChange={(val) => updateAttributes({ linkHoverDecoration: val })}
            />
        </div>
    </div>
);

export const WoodTypographyControl: React.FC<WoodTypographyControlProps> = ({ attributes, updateAttributes }) => {
    return (
        <Tabs defaultValue="body" className="w-full">
            <TabsList className="grid w-full grid-cols-5 h-8 mb-2">
                <TabsTrigger value="body" className="text-xs h-7">Texto</TabsTrigger>
                <TabsTrigger value="header" className="text-xs h-7">Cabeçalho</TabsTrigger>
                <TabsTrigger value="lists" className="text-xs h-7">Listas</TabsTrigger>
                <TabsTrigger value="shadow" className="text-xs h-7">Sombra</TabsTrigger>
                <TabsTrigger value="link" className="text-xs h-7">Link</TabsTrigger>
            </TabsList>
            <TabsContent value="body" className="mt-0">
                <FontControls prefix="body" attributes={attributes} updateAttributes={updateAttributes} />
            </TabsContent>
            <TabsContent value="header" className="mt-0">
                <div className="space-y-2 mb-4">
                     <label className="text-[11px] font-bold text-[#8a94a6] uppercase tracking-wider">Nível do Cabeçalho</label>
                     <div className="flex bg-slate-100 rounded-md p-0.5 border border-slate-200">
                        {['h1','h2','h3','h4','h5','h6'].map((h) => (
                             <Button 
                                key={h}
                                variant="ghost" 
                                size="sm" 
                                className={`h-7 px-2 flex-1 text-[10px] ${(attributes?.headerLevel || 'h2') === h ? 'bg-white shadow-sm text-blue-600 font-bold' : 'text-slate-500 hover:text-slate-700'}`}
                                onClick={() => updateAttributes({ headerLevel: h })}
                            >
                                {h.toUpperCase()}
                            </Button>
                        ))}
                    </div>
                </div>
                <FontControls prefix="header" attributes={attributes} updateAttributes={updateAttributes} />
            </TabsContent>
            <TabsContent value="lists" className="mt-0">
                <ListControls attributes={attributes} updateAttributes={updateAttributes} />
            </TabsContent>
            <TabsContent value="shadow" className="mt-0">
                <TextShadowControls attributes={attributes} updateAttributes={updateAttributes} />
            </TabsContent>
            <TabsContent value="link" className="mt-0">
                <LinkControls attributes={attributes} updateAttributes={updateAttributes} />
            </TabsContent>
        </Tabs>
    );
};
