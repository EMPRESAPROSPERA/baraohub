import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/core/lib/supabase';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { TABLES } from '@/core/utils/supabase-tables';

export interface Customer {
  id: string;
  name: string;
  document?: string | null;
  phone?: string | null;
  email?: string | null;
  customer_type?: 'PF' | 'PJ' | null;
  street_type?: string | null;
  street_name?: string | null;
  number?: string | null;
  neighborhood?: string | null;
  city?: string | null;
  state?: string | null;
  zip_code?: string | null;
  complement?: string | null;
  block?: string | null;
  lot?: string | null;
  condominium?: string | null;
  km?: string | null;
  reference?: string | null;
  phone_secondary?: string | null;
  address?: string | null;
  full_address?: string | null;
  is_active?: boolean | null;
  hub_company_id?: string | null;
  company_id?: string | null;
  created_at: string;
  updated_at: string;
}

const isFakeCustomer = (name: string): boolean => {
  if (!name) return false;
  const nameLower = name.toLowerCase();
  const fakeCustomerPatterns = [
    'tarifa bancária', 'empréstimo', 'devolução', 'devolução cheque',
    'devolução taxa', 'salários', 'propaganda', 'pedido xxx',
    'taxa cheque', 'cheque', '(devolução', '(taxa',
  ];
  return fakeCustomerPatterns.some(pattern => nameLower.includes(pattern));
};

const looksLikeCep = (value?: string | null): boolean => {
  if (!value) return false;
  const digits = value.replace(/\D/g, '');
  return digits.length === 8 && /^\d{5}-?\d{3}$/.test(value.trim());
};

const normalizeCustomerContact = (customer: Customer): Customer => {
  if (!looksLikeCep(customer.phone)) return customer;

  return {
    ...customer,
    zip_code: customer.zip_code || customer.phone,
    phone: null,
  };
};

export const useCustomers = (initialCompanyId?: string) => {
  const { data: companyScope } = useCompanyScope();
  const queryClient = useQueryClient();
  const companyId = initialCompanyId || companyScope?.companyId;

  // 1. Listagem de Clientes (Supabase Direct)
  const useCustomersQuery = () => useQuery({
    queryKey: ['customers', 'v2-with-address', companyId],
    queryFn: async () => {
      if (!companyId) return [];

      // Inclui campos de endereço para que orçamento/PDF/payload N8N
      // recebam o cliente completo (rua, número, bairro, cidade, CEP, etc.)
      const { data, error } = await supabase
        .from(TABLES.CRM_CUSTOMERS)
        .select(`
          id, name, document, phone, email, is_active, hub_company_id, created_at, updated_at,
          customer_type, street_type, street_name, number, complement, neighborhood,
          city, state, zip_code, block, lot, condominium, km, reference,
          phone_secondary, full_address
        `)
        .eq('hub_company_id', companyId)
        .eq('is_active', true)
        // OPTIMIZATION: Filter fake customers in SQL (not in JavaScript)
        .not('name', 'ilike', '%tarifa%')
        .not('name', 'ilike', '%empréstimo%')
        .not('name', 'ilike', '%devolução%')
        .not('name', 'ilike', '%cheque%')
        .not('name', 'ilike', '%propaganda%')
        .order('name', { ascending: true });

      if (error) {
        console.error('[useCustomers] Erro ao buscar clientes:', error);
        throw error;
      }

      return ((data || []) as Customer[]).map(normalizeCustomerContact);
    },
    enabled: !!companyId,
    staleTime: 5 * 60 * 1000,  // ✅ OPTIMIZATION: 5 minutes instead of 30 seconds
    gcTime: 10 * 60 * 1000,    // Cache for 10 minutes
    refetchOnWindowFocus: false, // ✅ Prevent excessive refetches
  });

  // Allowlist explícita: apenas colunas realmente graváveis na view vw_mod_crm_customers.
  // Garante que campos legados (ex.: company_id) ou metadados (id, created_at) nunca cheguem ao PostgREST.
  const WRITABLE_FIELDS: Array<keyof Customer> = [
    'name',
    'document',
    'phone',
    'email',
    'customer_type',
    'street_type',
    'street_name',
    'number',
    'neighborhood',
    'city',
    'state',
    'zip_code',
    'complement',
    'block',
    'lot',
    'condominium',
    'km',
    'reference',
    'phone_secondary',
    'is_active',
  ];

  const sanitizePayload = (payload: Partial<Customer>) => {
    const safe: Record<string, unknown> = {};
    for (const key of WRITABLE_FIELDS) {
      if (payload[key] !== undefined) {
        safe[key] = payload[key];
      }
    }
    return safe;
  };

  // 2. Criar Cliente (Supabase Direct)
  const useCreateCustomer = () => useMutation({
    mutationFn: async (payload: Partial<Customer>) => {
      const safePayload = sanitizePayload(payload);

      const { data, error } = await supabase
        .from(TABLES.CRM_CUSTOMERS)
        .insert([{
          ...safePayload,
          hub_company_id: companyId,
          is_active: (safePayload.is_active as boolean | undefined) ?? true,
        }])
        .select()
        .single();

      if (error) throw error;
      return normalizeCustomerContact(data as Customer);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    }
  });

  // 3. Atualizar Cliente (Supabase Direct)
  const useUpdateCustomer = (id: string) => useMutation({
    mutationFn: async (payload: Partial<Customer>) => {
      const safePayload = sanitizePayload(payload);

      const { data, error } = await supabase
        .from(TABLES.CRM_CUSTOMERS)
        .update(safePayload)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return normalizeCustomerContact(data as Customer);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    }
  });

  return {
    ...useCustomersQuery(),
    useCreateCustomer,
    useUpdateCustomer
  };
};

