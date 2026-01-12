import React from 'react';
import { Textarea } from "@/core/ui/library/textarea";
import { Input } from "@/core/ui/library/input";

interface StylingProps {
  attrs: any;
  updateAttributes: (attrs: any) => void;
}

export const BackgroundStyling: React.FC<StylingProps> = ({ attrs, updateAttributes }) => {
  return (
    <div className="space-y-3 p-3 bg-zinc-50/50 rounded-lg border border-zinc-100">
      <label className="text-xs font-semibold text-zinc-500 uppercase">Fundo</label>
      <div className="space-y-2">
        <label className="text-[10px] font-medium text-zinc-500">Cor de Fundo</label>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={attrs.backgroundColor || '#ffffff'}
            onChange={(e) => updateAttributes({ backgroundColor: e.target.value })}
            className="w-8 h-8 rounded border border-zinc-200 cursor-pointer"
          />
          <Input
            value={attrs.backgroundColor || ''}
            onChange={(e) => updateAttributes({ backgroundColor: e.target.value })}
            className="flex-1 h-7 text-[10px] font-mono"
            placeholder="#ffffff"
          />
        </div>
      </div>
    </div>
  );
};

export const SpacingStyling: React.FC<StylingProps> = ({ attrs, updateAttributes }) => {
  return (
    <div className="space-y-3 p-3 bg-zinc-50/50 rounded-lg border border-zinc-100">
      <label className="text-xs font-semibold text-zinc-500 uppercase">Espaçamento</label>
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <label className="text-[10px] font-medium text-zinc-500">Padding</label>
          <Input
            value={attrs.padding || ''}
            onChange={(e) => updateAttributes({ padding: e.target.value })}
            className="h-7 text-[10px] font-mono"
            placeholder="16px"
          />
        </div>
        <div className="space-y-1">
          <label className="text-[10px] font-medium text-zinc-500">Margin</label>
          <Input
            value={attrs.margin || ''}
            onChange={(e) => updateAttributes({ margin: e.target.value })}
            className="h-7 text-[10px] font-mono"
            placeholder="0px"
          />
        </div>
      </div>
    </div>
  );
};

export const CustomCssStyling: React.FC<StylingProps> = ({ attrs, updateAttributes }) => {
  return (
    <div className="space-y-3 p-3 bg-zinc-50/50 rounded-lg border border-zinc-100">
      <label className="text-xs font-semibold text-zinc-500 uppercase">CSS Personalizado</label>
      <Textarea
        value={attrs.customCss || ''}
        onChange={(e) => updateAttributes({ customCss: e.target.value })}
        className="min-h-[100px] text-[10px] font-mono bg-white"
        placeholder="/* Seu CSS aqui */"
      />
    </div>
  );
};
