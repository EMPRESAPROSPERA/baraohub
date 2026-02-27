import { supabase } from '@/integrations/supabase/client';
import { BuilderNode } from '../types';

export interface CMSPage {
  id: string;
  title: string;
  slug: string;
  content: BuilderNode[]; // The JSON Tree
  updated_at: string;
}

export const PageService = {
  
  async savePage(id: string | null, title: string, content: BuilderNode[]) {
    // If no ID, create new. Assuming single page 'home' for POC or auto-generated ID.
    // For V1, let's fix a slug 'demo-page' or allow passing it.
    
      const payload = {
       title,
       slug: 'demo-page', // hardcoded for V1
       content: content,
       updated_at: new Date().toISOString()
    };

    try {
        if (id) {
           // Update
           const { data, error } = await supabase
             .from('core_cms_pages')
             .update(payload)
             .eq('id', id)
             .select()
             .single();
             
           if (error) {
              if (error.code === '42P01' || error.message.includes('Could not find the table')) {
                 throw new Error('TABLE_MISSING');
              }
              throw error;
           }
           return data;
        } else {
           // Insert (Upsert by slug)
           const { data, error } = await supabase
             .from('core_cms_pages')
             .upsert(payload, { onConflict: 'slug' })
             .select()
             .single();
             
           if (error) {
              if (error.code === '42P01' || error.message.includes('Could not find the table')) {
                 throw new Error('TABLE_MISSING');
              }
              throw error;
           }
           return data;
        }
    } catch (err: unknown) {
        if (err.message === 'TABLE_MISSING' || err.code === 'PGRST205') {
            console.warn('[PageService] DB Table missing, falling back to LocalStorage');
            localStorage.setItem('vb_demo_page', JSON.stringify(payload));
            return { ...payload, id: 'local-id' };
        }
        throw err;
    }
  },

  async getPage(slug: string) {
     try {
         const { data, error } = await supabase
            .from('core_cms_pages')
            .select('*')
            .eq('slug', slug)
            .maybeSingle();
            
         if (error) {
            if (error.code === '42P01' || error.message.includes('Could not find the table')) {
                 throw new Error('TABLE_MISSING');
            }
            throw error;
         }
         
         // If connected but no data, check local just in case we are in hybrid mode? 
         // For now, if DB works, trust DB.
         if (!data) {
            // Check local fallback
             const local = localStorage.getItem('vb_demo_page');
             if (local) return JSON.parse(local);
         }
         
         return data;
     } catch (err: unknown) {
         if (err.message === 'TABLE_MISSING' || err.code === 'PGRST205') {
            console.warn('[PageService] DB Table missing, falling back to LocalStorage');
            const local = localStorage.getItem('vb_demo_page');
            return local ? JSON.parse(local) : null;
         }
         throw err;
     }
  }
};
