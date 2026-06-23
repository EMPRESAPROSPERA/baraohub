/**
 * useQuotationQueries
 * Hook for managing all React Query queries for quotations
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';
import { usePDFTemplates } from '@/modules/comercial/vendas/nicho/madereira/hooks/usePDFTemplates';
import { useCustomers } from '@/modules/comercial/crm/nicho/madereira/hooks/useCustomers';
import type { QuoteWithDetails } from '../types/quotation.types';

interface UseQuotationQueriesProps {
  userCompany: string | null;
  isAdmin: boolean;
  companyData: unknown;
  externalQuotes?: QuoteWithDetails[];
}

export const useQuotationQueries = ({
  userCompany,
  isAdmin,
  companyData,
  externalQuotes
}: UseQuotationQueriesProps) => {
  const hasExternalQuotes = Array.isArray(externalQuotes) && externalQuotes.length > 0;

  // Get customers list
  const { data: customers = [] } = useCustomers();

  // Get PDF templates
  const { templates, isLoading: templatesLoading } = usePDFTemplates();

  // Fetch quotations
  const quotesQuery = useQuery({
    queryKey: ['quotes', userCompany],
    queryFn: async () => {
      console.log('[useQuotationQueries] 🔍 Fetching quotations for company:', userCompany);

      let query = supabase
        .from(TABLES.PROPOSALS)
        .select('*');

      if (userCompany) {
        query = query.eq('hub_company_id', userCompany);
      }

      // Isolar por quote_type (Regra Barão)
      const isMoveis = (companyData as any)?.companyCode?.toUpperCase() === 'MOVEIS';
      const quoteType = isMoveis ? 'furniture' : 'wood';
      query = query.eq('quote_type', quoteType);

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) {
        console.error('[useQuotationQueries] ❌ Error fetching quotes:', error);
        throw error;
      }

      // Fetch quote items
      if (data && data.length > 0) {
        const quoteIds = data.map(q => q.id);

        const { data: itemsData, error: itemsError } = await supabase
          .from(TABLES.PROPOSAL_ITEMS)
          .select('*')
          .in('quote_id', quoteIds);

        if (itemsError) throw itemsError;

        // Group items by quote
        const itemsByQuoteId = new Map();
        (itemsData || []).forEach((item: unknown) => {
          if (!itemsByQuoteId.has(item.quote_id)) {
            itemsByQuoteId.set(item.quote_id, []);
          }
          itemsByQuoteId.get(item.quote_id).push(item);
        });

        // Merge items with quotes
        return data.map((quote: unknown) => ({
          ...quote,
          number: quote.document_number,
          quote_items: itemsByQuoteId.get(quote.id) || [],
          mod_comercial_orcamentos_itens: itemsByQuoteId.get(quote.id) || []
        })) as QuoteWithDetails[];
      }

      return [];
    },
    enabled: !hasExternalQuotes && (!!userCompany || isAdmin) && companyData !== undefined,
    staleTime: 5 * 60 * 1000 // 5 minutes
  });

  // Fetch all wood products
  const woodProductsQuery = useQuery({
    queryKey: ['all-wood-products', userCompany],
    queryFn: async () => {
      const { data, error } = await supabase
        .from(TABLES.CATALOG_ITEMS)
        .select('*, unit_of_measure:uom')
        .eq('hub_company_id', userCompany);

      if (error) throw error;

      // Fetch categories
      const categoryIds = [...new Set(data.map(p => p.category_id).filter(Boolean))];
      const { data: categories } = await supabase
        .from(TABLES.CATEGORIES)
        .select('id, name')
        .in('id', categoryIds);

      const categoryMap = new Map(categories?.map(c => [c.id, c.name]) || []);

      return data.map(p => ({
        ...p,
        sellPrice: p.sale_price ?? 0,
        categoryName: p.category_id ? categoryMap.get(p.category_id) || 'Sem categoria' : 'Sem categoria'
      }));
    },
    enabled: !!userCompany,
    staleTime: 10 * 60 * 1000 // 10 minutes
  });

  // Fetch products with stock
  const inStockProductsQuery = useQuery({
    queryKey: ['wood-products-stock', userCompany],
    queryFn: async () => {
      const { data, error } = await supabase
        .from(TABLES.CATALOG_ITEMS)
        .select('*')
        .eq('hub_company_id', userCompany)
        .gt('stock_quantity', 0);

      if (error) throw error;
      return data || [];
    },
    enabled: !!userCompany,
    staleTime: 5 * 60 * 1000 // 5 minutes
  });

  return {
    // Quotations
    quotes: hasExternalQuotes ? externalQuotes : quotesQuery.data || [],
    quotesLoading: quotesQuery.isLoading,
    quotesError: quotesQuery.error,
    refetchQuotes: quotesQuery.refetch,

    // Customers
    customers,

    // Templates
    templates,
    templatesLoading,

    // Products
    allWoodProducts: woodProductsQuery.data || [],
    inStockProducts: inStockProductsQuery.data || [],
    productsLoading: woodProductsQuery.isLoading || inStockProductsQuery.isLoading,

    // Query objects for advanced use
    quotesQuery,
    woodProductsQuery,
    inStockProductsQuery
  };
};
