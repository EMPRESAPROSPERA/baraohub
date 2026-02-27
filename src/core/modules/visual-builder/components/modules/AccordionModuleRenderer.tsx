import React from 'react';
import * as Accordion from '@radix-ui/react-accordion';
import { BuilderNode } from '../../types';
import { useBuilderStore } from '../../store/useBuilderStore';
import { resolveDesignStyles, resolveStyle } from '../../utils/style-utils';
import { ChevronDown, Minus, Plus } from 'lucide-react';

interface AccordionModuleRendererProps {
  node: BuilderNode;
  isActive?: boolean;
}

export const AccordionModuleRenderer: React.FC<AccordionModuleRendererProps> = ({ node, isActive }) => {
  const settings = node.settings || {};
  const activeViewport = useBuilderStore((state) => state.activeViewport);
  const resolve = (val: unknown, appendPx: boolean = false) => resolveStyle(val, activeViewport, appendPx);

  const items = settings.items || [
    { id: '1', title: 'What is the Visual Builder?', content: '<p>The Visual Builder allows you to design your pages in real-time with a live preview of your changes.</p>' },
    { id: '2', title: 'Is it responsive?', content: '<p>Yes! Every design choice you make can be tailored specifically for Desktop, Tablet, and Mobile devices.</p>' },
    { id: '3', title: 'Can I save my designs?', content: '<p>Absolutely. You can save your entire layout or create global presets for individual modules.</p>' }
  ];

  const designStyles = resolveDesignStyles(settings, activeViewport);

  return (
    <div className={`w-full ${isActive ? 'ring-2 ring-blue-500/50' : ''}`} style={designStyles}>
      <Accordion.Root 
        type="single" 
        collapsible 
        className="space-y-2"
        defaultValue={items[0]?.id}
      >
        {items.map((item: unknown) => (
          <Accordion.Item 
            key={item.id} 
            value={item.id}
            className="border border-[#ebebeb] rounded-sm overflow-hidden bg-white shadow-sm"
          >
            <Accordion.Header className="flex">
              <Accordion.Trigger className="group flex flex-1 items-center justify-between px-5 py-4 text-left font-bold text-[14px] text-[#333] hover:bg-gray-50 transition-all uppercase tracking-wider">
                {item.title}
                <ChevronDown 
                    className="text-[#2ea3f2] transition-transform duration-300 group-data-[state=open]:rotate-180" 
                    size={18} 
                    strokeWidth={3}
                />
              </Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Content className="overflow-hidden data-[state=open]:animate-accordion-down data-[state=closed]:animate-accordion-up text-[14px] text-[#666] leading-relaxed">
              <div 
                className="px-5 pb-5 pt-0 prose prose-sm max-w-none"
                dangerouslySetInnerHTML={{ __html: item.content }}
              />
            </Accordion.Content>
          </Accordion.Item>
        ))}
      </Accordion.Root>
    </div>
  );
};
