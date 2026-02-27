import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';
import { format } from 'date-fns';
import { ConversationDTO, MessageDTO } from "@/integrations/supabase/database-plus";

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
  const [exporting, setExporting] = useState(false);

  const queryKey = [
    'indicadores-drilldown',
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
      pageSize
    }),
    enabled: type !== '', // Só executar quando um tipo for especificado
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
        pageSize: 10000 // Limite alto para pegar todos os dados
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
  pageSize
}: DrillDownFilters) {
  const { dateFrom, dateTo, owners } = filters;
  const offset = (page - 1) * pageSize;

  switch (type) {
    case 'mensagens':
      return fetchMensagensData(dateFrom, dateTo, owners, search, sortBy, sortOrder, offset, pageSize);
    
    case 'conversas':
    case 'sem-resposta':
      return fetchConversasData(type, dateFrom, dateTo, owners, search, sortBy, sortOrder, offset, pageSize);
    
    case 'leads-ganhos':
    case 'leads-ativos':
    case 'leads-perdidos':
    case 'sem-tarefas':
      return fetchLeadsData(type, dateFrom, dateTo, owners, search, sortBy, sortOrder, offset, pageSize);
    
    case 'propostas':
      return fetchPropostasData(dateFrom, dateTo, owners, search, sortBy, sortOrder, offset, pageSize);
    
    case 'tarefas':
      return fetchTarefasData(dateFrom, dateTo, owners, search, sortBy, sortOrder, offset, pageSize);
    
    case 'fontes':
      return fetchFontesData(dateFrom, dateTo, owners, search, sortBy, sortOrder, offset, pageSize);
    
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
  pageSize: number
) {
  // Query para buscar mensagens da tabela chat_conversations_messages
  let query = supabase
    .from(TABLES.CHAT_MESSAGES)
    .select(`
      id,
      message,
      created_at,
      conversation:chat_conversations!inner(
        id,
        client_name,
        channel,
        assigned_to
      )
    `)
    .eq('sender_type', 'client')
    .gte('created_at', dateFrom.toISOString())
    .lte('created_at', dateTo.toISOString());

  // Filtro por owners
  if (owners.length > 0) {
    query = query.in('conversation.assigned_to', owners);
  }

  // Filtro de busca
  if (search) {
    query = query.or(`message.ilike.%${search}%,conversation.client_name.ilike.%${search}%`);
  }

  // Ordenação
  const orderColumn = sortBy === 'name' ? 'conversation.client_name' : 'created_at';
  query = query.order(orderColumn, { ascending: sortOrder === 'asc' });

  // Paginação
  query = query.range(offset, offset + pageSize - 1);

  const { data, error, count } = await query.returns<MessageDTO[]>();
  
  if (error) throw error;

  // Transformar dados para o formato esperado
  const items = data?.map(item => ({
    id: item.id,
    content: item.message,
    created_at: item.created_at,
    client_name: item.client_name,
    channel: item.channel || 'WhatsApp'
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
  pageSize: number
) {
  let query = supabase
    .from(TABLES.CHAT_CONVERSATIONS)
    .select(`
      id,
      client_name,
      channel,
      status,
      last_message_at,
      created_at,
      assigned_to
    `)
    .gte('created_at', dateFrom.toISOString())
    .lte('created_at', dateTo.toISOString());

  // Filtro específico por tipo
  if (type === 'sem-resposta') {
    query = query.is('first_response_at', null);
  } else if (type === 'conversas') {
    query = query.in('status', ['active', 'open']);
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
  const orderColumn = sortBy === 'name' ? 'client_name' : 'last_message_at';
  query = query.order(orderColumn, { ascending: sortOrder === 'asc' });

  // Paginação
  query = query.range(offset, offset + pageSize - 1);

  const { data, error, count } = await query.returns<ConversationDTO[]>();
  
  if (error) throw error;

  // Buscar nomes dos vendedores em query separada para evitar ambiguidade
  const assignedIds = data?.map(item => item.assigned_to).filter(Boolean) || [];
  const { data: profiles } = assignedIds.length > 0 
    ? await supabase.from('vw_core_profiles').select('id, first_name, last_name').in('id', assignedIds)
    : { data: [] };

  // Transformar dados
  const items = data?.map(item => ({
    id: item.id,
    client_name: item.client_name,
    channel: item.channel || 'WhatsApp',
    status: item.status,
    last_message_at: item.last_message_at,
    assigned_to_name: profiles?.find(p => p.id === item.assigned_to)
      ? `${profiles.find(p => p.id === item.assigned_to)?.first_name} ${profiles.find(p => p.id === item.assigned_to)?.last_name || ''}`.trim()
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
  pageSize: number
) {
  // Como não temos tabela de leads ainda, simular dados
  const mockData = Array.from({ length: 50 }, (_, i) => ({
    id: `lead-${i + 1}`,
    client_name: `Cliente ${i + 1}`,
    expected_amount: Math.floor(Math.random() * 5000000) + 100000, // 1.000 a 50.000 reais em centavos
    funnel_name: ['Consórcio Auto', 'Consórcio Imóvel', 'Consórcio Moto'][Math.floor(Math.random() * 3)],
    stage_name: ['Lead', 'Qualificação', 'Proposta', 'Negociação'][Math.floor(Math.random() * 4)],
    owner_name: ['João Silva', 'Maria Santos', 'Pedro Costa'][Math.floor(Math.random() * 3)],
    updated_at: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
    created_at: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
  }));

  // Filtrar por tipo
  let filteredData = mockData;
  if (type === 'leads-ganhos') {
    filteredData = mockData.filter(item => item.stage_name === 'Negociação');
  } else if (type === 'leads-perdidos') {
    filteredData = mockData.filter((_, i) => i % 8 === 0); // Simular alguns perdidos
  }

  // Aplicar busca
  if (search) {
    filteredData = filteredData.filter(item => 
      item.client_name.toLowerCase().includes(search.toLowerCase())
    );
  }

  // Ordenação
  filteredData.sort((a, b) => {
    let aVal, bVal;
    switch (sortBy) {
      case 'name':
        aVal = a.client_name;
        bVal = b.client_name;
        break;
      case 'value':
        aVal = a.expected_amount;
        bVal = b.expected_amount;
        break;
      default:
        aVal = a.updated_at;
        bVal = b.updated_at;
    }
    
    if (sortOrder === 'desc') {
      return aVal > bVal ? -1 : 1;
    } else {
      return aVal < bVal ? -1 : 1;
    }
  });

  const totalCount = filteredData.length;
  const items = filteredData.slice(offset, offset + pageSize);

  return { items, totalCount };
}

async function fetchPropostasData(
  dateFrom: Date,
  dateTo: Date,
  owners: string[],
  search: string,
  sortBy: string,
  sortOrder: string,
  offset: number,
  pageSize: number
) {
  // Simular dados de propostas
  const mockData = Array.from({ length: 30 }, (_, i) => ({
    id: `proposta-${i + 1}`,
    client_name: `Cliente ${i + 1}`,
    amount: Math.floor(Math.random() * 3000000) + 500000, // 5.000 a 30.000 reais em centavos
    status: ['sent', 'viewed', 'accepted', 'rejected'][Math.floor(Math.random() * 4)],
    sent_at: new Date(Date.now() - Math.random() * 15 * 24 * 60 * 60 * 1000).toISOString(),
    seller_name: ['João Silva', 'Maria Santos', 'Pedro Costa'][Math.floor(Math.random() * 3)],
  }));

  // Aplicar filtros de busca
  let filteredData = mockData;
  if (search) {
    filteredData = filteredData.filter(item => 
      item.client_name.toLowerCase().includes(search.toLowerCase())
    );
  }

  const totalCount = filteredData.length;
  const items = filteredData.slice(offset, offset + pageSize);

  return { items, totalCount };
}

async function fetchTarefasData(
  dateFrom: Date,
  dateTo: Date,
  owners: string[],
  search: string,
  sortBy: string,
  sortOrder: string,
  offset: number,
  pageSize: number
) {
  // Simular dados de tarefas
  const mockData = Array.from({ length: 40 }, (_, i) => ({
    id: `tarefa-${i + 1}`,
    type: i % 3 === 0 ? 'retomar' : 'followup',
    description: `Tarefa ${i + 1} - ${i % 3 === 0 ? 'Retomar contato' : 'Acompanhar proposta'}`,
    client_name: `Cliente ${i + 1}`,
    status: ['pending', 'completed', 'overdue'][Math.floor(Math.random() * 3)],
    due_at: new Date(Date.now() + Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
    assignee_name: ['João Silva', 'Maria Santos', 'Pedro Costa'][Math.floor(Math.random() * 3)],
  }));

  const totalCount = mockData.length;
  const items = mockData.slice(offset, offset + pageSize);

  return { items, totalCount };
}

async function fetchFontesData(
  dateFrom: Date,
  dateTo: Date,
  owners: string[],
  search: string,
  sortBy: string,
  sortOrder: string,
  offset: number,
  pageSize: number
) {
  // Simular dados de fontes
  const mockData = [
    { id: '1', name: 'WhatsApp', value: 45, leads_count: 245 },
    { id: '2', name: 'Site', value: 25, leads_count: 136 },
    { id: '3', name: 'Indicação', value: 15, leads_count: 82 },
    { id: '4', name: 'Google Ads', value: 10, leads_count: 54 },
    { id: '5', name: 'Facebook', value: 5, leads_count: 27 },
  ];

  return { items: mockData, totalCount: mockData.length };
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
