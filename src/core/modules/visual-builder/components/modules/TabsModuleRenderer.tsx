import React, { useState } from 'react';
import * as Tabs from '@radix-ui/react-tabs';
import { BuilderNode } from '../../types';
import { useBuilderStore } from '../../store/useBuilderStore';
import { resolveDesignStyles, resolveStyle } from '../../utils/style-utils';

interface TabsModuleRendererProps {
  node: BuilderNode;
  isActive?: boolean;
}

export const TabsModuleRenderer: React.FC<TabsModuleRendererProps> = ({ node, isActive }) => {
  const settings = node.settings || {};
  const activeViewport = useBuilderStore((state) => state.activeViewport);
  const resolve = (val: unknown, appendPx: boolean = false) => resolveStyle(val, activeViewport, appendPx);

  const items = settings.items || [
    { id: 'tab1', title: 'Tab 1', content: '<p>Content for Tab 1. Click to edit.</p>' },
    { id: 'tab2', title: 'Tab 2', content: '<p>Content for Tab 2. Click to edit.</p>' },
    { id: 'tab3', title: 'Tab 3', content: '<p>Content for Tab 3. Click to edit.</p>' },
  ];

  const designStyles = resolveDesignStyles(settings, activeViewport);

  // Default active tab logic
  const [activeTab, setActiveTab] = useState(items[0]?.id || 'tab1');

  return (
    <div 
      className={`w-full ${isActive ? 'ring-2 ring-blue-500/50' : ''}`}
      style={designStyles}
    >
      <Tabs.Root 
        value={activeTab} 
        onValueChange={setActiveTab}
        className="flex flex-col w-full"
      >
        <Tabs.List className="flex border-b border-gray-200" aria-label="Tabs">
          {items.map((item: unknown) => (
            <Tabs.Trigger
              key={item.id}
              value={item.id}
              className={`
                px-5 py-3 
                text-[14px] 
                font-bold 
                select-none 
                outline-none 
                transition-all
                border-t-2 border-transparent
                data-[state=active]:bg-[#f1f5f9]
                data-[state=active]:text-[#2ea3f2]
                data-[state=active]:border-[#2ea3f2] // Divi Default Blue Top Border
                data-[state=inactive]:text-[#666]
                data-[state=inactive]:bg-[#f9f9f9]
                hover:bg-[#f1f5f9]
              `}
              style={{
                  backgroundColor: activeTab === item.id ? resolve(settings.activeTabBgColor) : resolve(settings.inactiveTabBgColor),
                  color: activeTab === item.id ? resolve(settings.activeTabTextColor) : resolve(settings.inactiveTabTextColor),
              }}
            >
              {item.title}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        
        <div className="p-6 bg-white border border-t-0 border-gray-100 shadow-sm rounded-b-sm">
             {items.map((item: unknown) => (
                <Tabs.Content key={item.id} value={item.id} className="outline-none">
                    <div 
                        className="prose prose-sm max-w-none text-[#666]"
                        dangerouslySetInnerHTML={{ __html: item.content }}
                    />
                </Tabs.Content>
             ))}
        </div>
      </Tabs.Root>
    </div>
  );
};
