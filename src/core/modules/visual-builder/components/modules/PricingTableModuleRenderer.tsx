import React from 'react';
import { BuilderNode } from '../../types';
import { useBuilderStore } from '../../store/useBuilderStore';
import { resolveDesignStyles, resolveStyle } from '../../utils/style-utils';
import { Check } from 'lucide-react';

interface PricingTableModuleRendererProps {
  node: BuilderNode;
  isActive?: boolean;
}

export const PricingTableModuleRenderer: React.FC<PricingTableModuleRendererProps> = ({ node, isActive }) => {
  const settings = node.settings || {};
  const activeViewport = useBuilderStore((state) => state.activeViewport);
  const resolve = (val: unknown, appendPx: boolean = false) => resolveStyle(val, activeViewport, appendPx);

  const items = settings.items || [
      { id: '1', title: 'Basic', price: '$29', features: ['Feature 1', 'Feature 2'], featured: false },
      { id: '2', title: 'Pro', price: '$59', features: ['Feature 1', 'Feature 2', 'Feature 3'], featured: true },
      { id: '3', title: 'Agency', price: '$99', features: ['All Features', 'Priority Support'], featured: false },
  ];

  const designStyles = resolveDesignStyles(settings, activeViewport);

  return (
    <div className={`w-full ${isActive ? 'ring-2 ring-blue-500/50' : ''}`} style={designStyles}>
        <div className="flex flex-col md:flex-row gap-0 items-stretch">
            {items.map((item: unknown, idx: number) => {
                const isFeatured = item.featured;
                return (
                    <div 
                        key={item.id} 
                        className={`
                            flex-1 flex flex-col text-center border relative bg-white
                            ${isFeatured ? 'shadow-lg z-10 md:-mt-4 md:-mb-4 py-8 border-t-4' : 'border-t border-b border-gray-200 py-4'}
                            ${idx === 0 ? 'border-l rounded-l' : ''}
                            ${idx === items.length - 1 ? 'border-r rounded-r' : ''}
                        `}
                        style={{
                            borderColor: isFeatured ? resolve(settings.featuredColor) || '#2ea3f2' : '#e5e7eb',
                            borderTopColor: isFeatured ? resolve(settings.featuredColor) || '#2ea3f2' : undefined
                        }}
                    >
                        {isFeatured && (
                            <div className="absolute top-0 left-0 right-0 -mt-3 text-center">
                                <span className="text-[10px] font-bold uppercase text-white px-2 py-1 rounded" style={{ backgroundColor: resolve(settings.featuredColor) || '#2ea3f2' }}>
                                    Most Popular
                                </span>
                            </div>
                        )}
                        <div className={`p-6 ${isFeatured ? 'bg-[#f8fbfd]' : 'bg-gray-50'}`}>
                            <h4 className="text-lg font-bold text-[#333] uppercase tracking-wider">{item.title}</h4>
                            <div className="mt-4 flex items-baseline justify-center text-[#2ea3f2]" style={{ color: resolve(settings.priceColor) || '#2ea3f2' }}>
                                <span className="text-4xl font-bold tracking-tight">{item.price}</span>
                                <span className="ml-1 text-xl text-gray-400">/mo</span>
                            </div>
                        </div>
                        <div className="flex-1 p-6">
                            <ul className="space-y-4">
                                {(item.features || []).map((feat: string, i: number) => (
                                    <li key={i} className="flex items-center justify-center text-sm text-gray-500">
                                        <Check size={14} className="mr-2 text-green-500" /> {feat}
                                    </li>
                                ))}
                            </ul>
                        </div>
                        <div className="p-6 bg-gray-50">
                            <button 
                                className="w-full px-6 py-3 text-sm font-bold text-white uppercase tracking-wider rounded transition-colors hover:opacity-90"
                                style={{ backgroundColor: resolve(settings.buttonColor) || '#2ea3f2' }}
                            >
                                Sigup Up
                            </button>
                        </div>
                    </div>
                );
            })}
        </div>
    </div>
  );
};
