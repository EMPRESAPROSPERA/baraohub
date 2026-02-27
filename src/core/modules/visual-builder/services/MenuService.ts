import { supabase } from '@/integrations/supabase/client';

export interface MenuItem {
  id: string;
  label: string;
  url: string;
  order: number;
  children?: MenuItem[];
  target?: '_self' | '_blank';
}

export interface Menu {
  id: string;
  slug: string;
  name: string;
  items: MenuItem[];
}

// Fallback "Demo" Menu to prevent crashes before DB migration
const DEMO_MENU: Menu = {
  id: 'demo-menu',
  slug: 'primary-menu',
  name: 'Primary Menu (Demo)',
  items: [
    { id: '1', label: 'Home', url: '/', order: 1 },
    { id: '2', label: 'About', url: '/about', order: 2 },
    { id: '3', label: 'Services', url: '/services', order: 3 },
    { id: '4', label: 'Contact', url: '/contact', order: 4 },
  ]
};

export const MenuService = {
  /**
   * Fetches a menu by its slug.
   * If the table doesn't exist or menu is not found, returns a Demo Menu.
   */
  async getMenu(slug: string): Promise<Menu> {
    try {
      // 1. Try to fetch menu definition
      const { data: menuData, error: menuError } = await supabase
        .from('core_menus')
        .select('*')
        .eq('slug', slug)
        .single();

      if (menuError || !menuData) {
        console.warn(`[MenuService] Menu '${slug}' not found or table missing. Using Demo.`);
        return DEMO_MENU;
      }

      // 2. Fetch items
      const { data: itemsData, error: itemsError } = await supabase
        .from('core_menu_items')
        .select('*')
        .eq('menu_id', menuData.id)
        .order('order', { ascending: true });

      if (itemsError) {
         console.warn(`[MenuService] Error fetching items for '${slug}'. Using Demo.`);
         return DEMO_MENU;
      }

      // 3. Construct Menu Object (Flat list for MVP, handle recursion later if needed)
      return {
        id: menuData.id,
        slug: menuData.slug,
        name: menuData.name,
        items: itemsData.map((item: unknown) => ({
            id: item.id,
            label: item.label,
            url: item.url,
            order: item.order,
            target: item.target || '_self'
        }))
      };

    } catch (e) {
      console.warn('[MenuService] Unexpected error. Using Demo.', e);
      return DEMO_MENU;
    }
  },

  /**
   * Lists all available menus (for the builder dropdown)
   */
  async listMenus(): Promise<{id: string, name: string, slug: string}[]> {
    try {
        const { data, error } = await supabase
            .from('core_menus')
            .select('id, name, slug');
        
        if (error || !data) return [{ id: 'demo', name: 'Demo Menu', slug: 'primary-menu' }];
        return data;
    } catch (e) {
        return [{ id: 'demo', name: 'Demo Menu', slug: 'primary-menu' }];
    }
  }
};
