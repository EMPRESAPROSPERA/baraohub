import React from 'react';
import * as Accordion from '@radix-ui/react-accordion';
import { BuilderNode } from '../../types';
import { useBuilderStore } from '../../store/useBuilderStore';
import { resolveStyle, resolveDesignStyles } from '../../utils/style-utils';
import { Plus, Minus } from 'lucide-react';

interface ToggleModuleRendererProps {
  node: BuilderNode;
  isActive?: boolean;
}

export const ToggleModuleRenderer: React.FC<ToggleModuleRendererProps> = ({ node, isActive }) => {
  const settings = node.settings || {};
  const activeViewport = useBuilderStore((state) => state.activeViewport);
  // toggleOpen makes it start open or closed. If Open, default to item id.
  const defaultOpen = settings.state === 'open' ? 'item-1' : undefined;

  const designStyles = resolveDesignStyles(settings, activeViewport);

  return (
    <div className={`w-full ${isActive ? 'ring-2 ring-blue-500/50' : ''}`} style={designStyles}>
      <Accordion.Root 
        type="single" 
        collapsible 
        defaultValue={defaultOpen}
        className="w-full"
      >
        <Accordion.Item 
            value="item-1"
            className="border border-[#ebebeb] rounded-sm overflow-hidden bg-white shadow-sm"
        >
            <Accordion.Header className="flex">
              <Accordion.Trigger className="group flex flex-1 items-center justify-between px-5 py-4 text-left font-bold text-[14px] text-[#333] hover:bg-gray-50 transition-all">
                {settings.title || 'Toggle Title'}
                <div className="relative w-4 h-4 mr-2">
                    {/* Divi-style Plus/Minus transition */}
                    <div className="absolute inset-0 transition-transform duration-300 group-data-[state=open]:rotate-180 group-data-[state=open]:opacity-0">
                        <Plus size={16} className="text-[#888]" />
                    </div>
                    <div className="absolute inset-0 transition-transform duration-300 rotate-90 opacity-0 group-data-[state=open]:rotate-0 group-data-[state=open]:opacity-100">
                        <Minus size={16} className="text-[#888]" />
                    </div>
                </div>
              </Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Content className="overflow-hidden data-[state=open]:animate-accordion-down data-[state=closed]:animate-accordion-up text-[14px] text-[#666] leading-relaxed">
              <div 
                className="px-5 pb-5 pt-0 prose prose-sm max-w-none"
                dangerouslySetInnerHTML={{ __html: settings.content || '<p>Toggle content goes here...</p>' }}
              />
            </Accordion.Content>
        </Accordion.Item>
      </Accordion.Root>
    </div>
  );
};
