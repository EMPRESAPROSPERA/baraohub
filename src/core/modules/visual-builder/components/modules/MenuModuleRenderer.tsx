import React, { useEffect, useState } from 'react';
import { BuilderNode } from '../../types';
import { useBuilderStore } from '../../store/useBuilderStore';
import { resolveDesignStyles, resolveStyle } from '../../utils/style-utils';
import { Loader2, Menu as MenuIcon } from 'lucide-react';
import { MenuItem, MenuService } from '../../services/MenuService';

interface MenuModuleRendererProps {
  node: BuilderNode;
  isActive?: boolean;
}

export const MenuModuleRenderer: React.FC<MenuModuleRendererProps> = ({ node, isActive }) => {
  const settings = node.settings || {};
  const activeViewport = useBuilderStore((state) => state.activeViewport);
  const resolve = (val: unknown, appendPx: boolean = false) => resolveStyle(val, activeViewport, appendPx);
  const designStyles = resolveDesignStyles(settings, activeViewport);

  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const menuSlug = settings.menu_slug || 'primary-menu';

  useEffect(() => {
    let isMounted = true;
    const fetchMenu = async () => {
        setLoading(true);
        const menu = await MenuService.getMenu(menuSlug);
        if (isMounted) {
            setItems(menu.items);
            setLoading(false);
        }
    };
    fetchMenu();
    return () => { isMounted = false; };
  }, [menuSlug]);

  if (loading) {
      return (
          <div className="p-4 flex items-center justify-center bg-gray-50 border border-dashed rounded">
              <Loader2 className="animate-spin text-gray-400 mr-2" size={16} />
              <span className="text-xs text-gray-500">Loading Menu...</span>
          </div>
      );
  }

  return (
    <div className={`w-full ${isActive ? 'ring-2 ring-blue-500/50' : ''}`} style={designStyles}>
        <nav className="flex items-center justify-between p-4 bg-white/0">
             {/* Logo Placeholder (If user wants logo) */}
             {settings.show_logo !== 'off' && (
                <div className="font-bold text-xl tracking-tight mr-8 text-foreground">
                    {settings.logo_text || 'Brand'}
                </div>
             )}
            
            {/* Desktop Menu */}
            <ul className="hidden md:flex gap-6 items-center ml-auto">
                {items.map(item => (
                    <li key={item.id}>
                        <a 
                            href={item.url} 
                            target={item.target || '_self'}
                            className="text-sm font-medium transition-colors hover:opacity-80"
                            style={{ 
                                color: resolve(settings.textColor) || 'inherit',
                                fontFamily: 'var(--theme-font-body)' 
                            }}
                        >
                            {item.label}
                        </a>
                    </li>
                ))}
            </ul>

            {/* Mobile Menu Icon (Visual Only for Builder) */}
            <div className="md:hidden ml-auto">
                <MenuIcon size={24} style={{ color: resolve(settings.textColor) }} />
            </div>
        </nav>
    </div>
  );
};
