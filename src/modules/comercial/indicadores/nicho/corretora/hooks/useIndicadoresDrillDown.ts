/**
 * Hook para drill-down detalhado dos indicadores
 * Adaptado para usar hub_company_id
 */

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { format } from 'date-fns';

interface DrillDownFilters {
  type: string;
  filters: {
    dateFrom: Date;
    dateTo: Date;
    period: string;
    owners: string[];
  };
  search: string;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
  page: number;
  pageSize: number;
}

interface DrillDownResult {
  data: unknown[] | null;
  loading: boolean;
  error: Error | null;
  totalCount: number;
  exportToCsv: () => Promise<void>;
  exporting: boolean;
}

export function useIndicadoresDrillDown({
  type,
  filters,
  search,
  sortBy,
  sortOrder,
  page,
  pageSize
}: DrillDownFilters): DrillDownResult {
  const { data: companyScopeData } = useCompanyScope();
  const currentCompanyId = companyScopeData?.companyId;
  const [exporting, setExporting] = useState(false);

  const queryKey = [
    'indicadores-drilldown',
    currentCompanyId,
    type,
    format(filters.dateFrom, 'yyyy-MM-dd'),
    format(filters.dateTo, 'yyyy-MM-dd'),
    filters.owners.join(','),
    search,
    sortBy,
    sortOrder,
    page,
    pageSize
  ];

  const { data, isLoading, error } = useQuery({
    queryKey,
    queryFn: () => fetchDrillDownData({
      type,
      filters,
      search,
      sortBy,
      sortOrder,
      page,
      pageSize,
      companyId: currentCompanyId!
    }),
    enabled: type !== '' && !!currentCompanyId,
    staleTime: 30000,
    gcTime: 300000,
  });

  const exportToCsv = async () => {
    setExporting(true);
    try {
      // Buscar todos os dados para export (sem paginação)
      const allData = await fetchDrillDownData({
        type,
        filters,
        search,
        sortBy,
        sortOrder,
        page: 1,
        pageSize: 10000,
        companyId: currentCompanyId!
      });

      // Converter para CSV
      const csvContent = convertToCSV(allData.items, type);
      
      // Download do arquivo
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      
      if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `indicadores_${type}_${format(new Date(), 'yyyy-MM-dd_HH-mm')}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } catch (error) {
      console.error('Erro ao exportar:', error);
      throw error;
    } finally {
      setExporting(false);
    }
  };

  return {
    data: data?.items || null,
    loading: isLoading,
    error: error as Error | null,
    totalCount: data?.totalCount || 0,
    exportToCsv,
    exporting
  };
}

async function fetchDrillDownData({
  type,
  filters,
  search,
  sortBy,
  sortOrder,
  page,
  pageSize,
  companyId
}: DrillDownFilters & { companyId: string }) {
  const { dateFrom, dateTo, owners } = filters;
  const offset = (page - 1) * pageSize;

  switch (type) {
    case 'mensagens':
      return fetchMensagensData(dateFrom, dateTo, owners, search, sortBy, sortOrder, offset, pageSize, companyId);
    
    case 'conversas':
    case 'sem-resposta':
      return fetchConversasData(type, dateFrom, dateTo, owners, search, sortBy, sortOrder, offset, pageSize, companyId);
    
    case 'leads-ganhos':
    case 'leads-ativos':
    case 'leads-perdidos':
    case 'sem-tarefas':
      return fetchLeadsData(type, dateFrom, dateTo, owners, search, sortBy, sortOrder, offset, pageSize, companyId);
    
    case 'propostas':
      return fetchPropostasData(dateFrom, dateTo, owners, search, sortBy, sortOrder, offset, pageSize, companyId);
    
    case 'tarefas':
      return fetchTarefasData(dateFrom, dateTo, owners, search, sortBy, sortOrder, offset, pageSize, companyId);
    
    case 'fontes':
      return fetchFontesData(dateFrom, dateTo, owners, search, sortBy, sortOrder, offset, pageSize, companyId);
    
    default:
      return { items: [], totalCount: 0 };
  }
}

// Implementações específicas para cada tipo

async function fetchMensagensData(
  dateFrom: Date,
  dateTo: Date,
  owners: string[],
  search: string,
  sortBy: string,
  sortOrder: string,
  offset: number,
  pageSize: number,
  companyId: string
) {
  // Buscar conversas da empresa primeiro
  let conversationsQuery = supabase
    .from('chat_conversations')
    .select('id')
    .eq('hub_company_id', companyId);

  if (owners.length > 0) {
    conversationsQuery = conversationsQuery.in('assigned_to', owners);
  }

  const { data: conversations } = await conversationsQuery;
  const conversationIds = conversations?.map(c => c.id) || [];

  if (conversationIds.length === 0) {
    return { items: [], totalCount: 0 };
  }

  // Query para buscar mensagens
  let query = supabase
    .from('chat_messages')
    .select(`
      id,
      message,
      created_at,
      conversation_id,
      conversation:chat_conversations!inner(
        id,
        client_name,
        channel,
        assigned_to
      )
    `)
    .eq('is_from_me', false)
    .in('conversation_id', conversationIds)
    .gte('created_at', dateFrom.toISOString())
    .lte('created_at', dateTo.toISOString());

  // Filtro de busca
  if (search) {
    query = query.or(`message.ilike.%${search}%`);
  }

  // Ordenação
  const orderColumn = sortBy === 'name' ? 'created_at' : 'created_at';
  query = query.order(orderColumn, { ascending: sortOrder === 'asc' });

  // Paginação
  query = query.range(offset, offset + pageSize - 1);

  const { data, error, count } = await query;
  
  if (error) throw error;

  // Transformar dados para o formato esperado
  const items = data?.map(item => ({
    id: item.id,
    content: item.message,
    created_at: item.created_at,
    client_name: (item.conversation as unknown)?.client_name || 'N/A',
    channel: (item.conversation as unknown)?.channel || 'WhatsApp'
  })) || [];

  return { items, totalCount: count || 0 };
}

async function fetchConversasData(
  type: string,
  dateFrom: Date,
  dateTo: Date,
  owners: string[],
  search: string,
  sortBy: string,
  sortOrder: string,
  offset: number,
  pageSize: number,
  companyId: string
) {
  let query = supabase
    .from('chat_conversations')
    .select(`
      id,
      client_name,
      channel,
      conv_status,
      conv_last_message_at,
      created_at,
      assigned_to
    `)
    .eq('hub_company_id', companyId)
    .gte('created_at', dateFrom.toISOString())
    .lte('created_at', dateTo.toISOString());

  // Filtro específico por tipo
  if (type === 'sem-resposta') {
    query = query.is('first_response_at', null);
  } else if (type === 'conversas') {
    query = query.in('conv_status', ['assigned', 'ativa', 'atribuida']);
  }

  // Filtro por owners
  if (owners.length > 0) {
    query = query.in('assigned_to', owners);
  }

  // Filtro de busca
  if (search) {
    query = query.ilike('client_name', `%${search}%`);
  }

  // Ordenação
  const orderColumn = sortBy === 'name' ? 'client_name' : 'conv_last_message_at';
  query = query.order(orderColumn, { ascending: sortOrder === 'asc' });

  // Paginação
  query = query.range(offset, offset + pageSize - 1);

  const { data, error, count } = await query;
  
  if (error) throw error;

  // Buscar nomes dos vendedores em query separada
  const assignedIds = data?.map(item => item.assigned_to).filter(Boolean) || [];
  const { data: profiles } = assignedIds.length > 0 
    ? await supabase.from('vw_core_profiles').select('id, first_name, last_name').in('id', assignedIds)
    : { data: [] };

  // Transformar dados
  const items = data?.map(item => ({
    id: item.id,
    client_name: item.client_name,
    channel: item.channel || 'WhatsApp',
    status: item.conv_status,
    last_message_at: item.conv_last_message_at,
    assigned_to_name: profiles?.find((p: unknown) => p.id === item.assigned_to)
      ? `${profiles.find((p: unknown) => p.id === item.assigned_to)?.first_name} ${profiles.find((p: unknown) => p.id === item.assigned_to)?.last_name || ''}`.trim()
      : null
  })) || [];

  return { items, totalCount: count || 0 };
}

async function fetchLeadsData(
  type: string,
  dateFrom: Date,
  dateTo: Date,
  owners: string[],
  search: string,
  sortBy: string,
  sortOrder: string,
  offset: number,
  pageSize: number,
  companyId: string
) {
  let query = supabase
    .from('negocios')
    .select(`
      id,
      value,
      stage,
      created_at,
      updated_at,
      owner_id,
      funnel_id,
      client_name
    `)
    .eq('hub_company_id', companyId)
    .gte('created_at', dateFrom.toISOString())
    .lte('created_at', dateTo.toISOString());

  // Filtro por tipo
  if (type === 'leads-ganhos') {
    query = query.in('stage', ['won', 'ganho']);
  } else if (type === 'leads-perdidos') {
    query = query.in('stage', ['lost', 'perdido']);
  } else if (type === 'leads-ativos') {
    query = query.not('stage', 'in', '(won,ganho,lost,perdido)');
  }

  // Filtro por owners
  if (owners.length > 0) {
    query = query.in('owner_id', owners);
  }

  // Filtro de busca
  if (search) {
    query = query.ilike('client_name', `%${search}%`);
  }

  // Ordenação
  const orderColumn = sortBy === 'name' ? 'client_name' : sortBy === 'value' ? 'value' : 'updated_at';
  query = query.order(orderColumn, { ascending: sortOrder === 'asc' });

  // Paginação
  query = query.range(offset, offset + pageSize - 1);

  const { data, error, count } = await query;
  
  if (error) throw error;

  // Buscar informações adicionais (funnel, stage, owner)
  const funnelIds = [...new Set(data?.map(d => d.funnel_id).filter(Boolean) || [])];
  const ownerIds = [...new Set(data?.map(d => d.owner_id).filter(Boolean) || [])];

  const { data: funnels } = funnelIds.length > 0
    ? await supabase.from('vw_mod_crm_funnels').select('id, name').in('id', funnelIds)
    : { data: [] };

  const { data: stages } = funnelIds.length > 0
    ? await supabase.from('vw_mod_crm_funnel_stages').select('id, name, funnel_id').in('funnel_id', funnelIds)
    : { data: [] };

  const { data: profiles } = ownerIds.length > 0
    ? await supabase.from('vw_core_profiles').select('id, first_name, last_name').in('id', ownerIds)
    : { data: [] };

  const items = data?.map(item => ({
    id: item.id,
    client_name: item.client_name,
    expected_amount: item.value || 0,
    funnel_name: funnels?.find((f: unknown) => f.id === item.funnel_id)?.name || 'N/A',
    stage_name: stages?.find((s: unknown) => s.funnel_id === item.funnel_id && s.name === item.stage)?.name || item.stage || 'N/A',
    owner_name: profiles?.find((p: unknown) => p.id === item.owner_id)
      ? `${profiles.find((p: unknown) => p.id === item.owner_id)?.first_name} ${profiles.find((p: unknown) => p.id === item.owner_id)?.last_name || ''}`.trim()
      : 'N/A',
    updated_at: item.updated_at
  })) || [];

  return { items, totalCount: count || 0 };
}

async function fetchPropostasData(
  dateFrom: Date,
  dateTo: Date,
  owners: string[],
  search: string,
  sortBy: string,
  sortOrder: string,
  offset: number,
  pageSize: number,
  companyId: string
) {
  // TODO: Implementar quando houver tabela de propostas
  return { items: [], totalCount: 0 };
}

async function fetchTarefasData(
  dateFrom: Date,
  dateTo: Date,
  owners: string[],
  search: string,
  sortBy: string,
  sortOrder: string,
  offset: number,
  pageSize: number,
  companyId: string
) {
  let query = supabase
    .from('tasks')
    .select('*')
    .eq('hub_company_id', companyId)
    .gte('created_at', dateFrom.toISOString())
    .lte('created_at', dateTo.toISOString());

  if (owners.length > 0) {
    query = query.in('assigned_to', owners);
  }

  if (search) {
    query = query.ilike('description', `%${search}%`);
  }

  query = query.order(sortBy || 'created_at', { ascending: sortOrder === 'asc' });
  query = query.range(offset, offset + pageSize - 1);

  const { data, error, count } = await query;
  
  if (error) {
    // Se a tabela não existir, retornar vazio
    return { items: [], totalCount: 0 };
  }

  const items = data?.map(item => ({
    id: item.id,
    type: item.type || 'followup',
    description: item.description || '',
    client_name: item.client_name || 'N/A',
    status: item.status || 'pending',
    due_at: item.due_at || item.created_at,
    assignee_name: 'N/A' // TODO: Buscar nome do responsável
  })) || [];

  return { items, totalCount: count || 0 };
}

async function fetchFontesData(
  dateFrom: Date,
  dateTo: Date,
  owners: string[],
  search: string,
  sortBy: string,
  sortOrder: string,
  offset: number,
  pageSize: number,
  companyId: string
) {
  // TODO: Implementar quando houver dados de fontes
  return { items: [], totalCount: 0 };
}

function convertToCSV(data: unknown[], type: string): string {
  if (!data || data.length === 0) return '';

  // Cabeçalhos específicos por tipo
  let headers: string[] = [];
  
  switch (type) {
    case 'mensagens':
      headers = ['ID', 'Cliente', 'Canal', 'Mensagem', 'Data'];
      break;
    case 'conversas':
    case 'sem-resposta':
      headers = ['ID', 'Cliente', 'Canal', 'Status', 'Último Contato', 'Vendedor'];
      break;
    case 'leads-ganhos':
    case 'leads-ativos':
    case 'leads-perdidos':
    case 'sem-tarefas':
      headers = ['ID', 'Cliente', 'Valor', 'Funil', 'Etapa', 'Vendedor', 'Data'];
      break;
    case 'propostas':
      headers = ['ID', 'Cliente', 'Valor', 'Status', 'Enviada em', 'Vendedor'];
      break;
    case 'tarefas':
      headers = ['ID', 'Tipo', 'Descrição', 'Cliente', 'Status', 'Vencimento', 'Responsável'];
      break;
    default:
      headers = Object.keys(data[0] || {});
  }

  // Converter dados
  const csvRows = [headers.join(',')];
  
  data.forEach(item => {
    const row = headers.map(header => {
      const key = header.toLowerCase().replace(/\s+/g, '_');
      let value = '';
      
      switch (key) {
        case 'id':
          value = item.id || '';
          break;
        case 'cliente':
          value = item.client_name || '';
          break;
        case 'valor':
          value = item.amount ? (item.amount / 100).toFixed(2) : (item.expected_amount ? (item.expected_amount / 100).toFixed(2) : '');
          break;
        case 'data':
        case 'último_contato':
        case 'enviada_em':
        case 'vencimento':
          const dateField = item.created_at || item.updated_at || item.last_message_at || item.sent_at || item.due_at;
          value = dateField ? format(new Date(dateField), 'dd/MM/yyyy HH:mm') : '';
          break;
        default:
          value = String(item[key] || '');
      }
      
      // Escapar aspas duplas e adicionar aspas se necessário
      if (value.includes(',') || value.includes('"') || value.includes('\n')) {
        value = `"${value.replace(/"/g, '""')}"`;
      }
      
      return value;
    });
    
    csvRows.push(row.join(','));
  });

  return csvRows.join('\n');
}

