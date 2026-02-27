/**
 * DrawerList - Componente para exibir lista detalhada de dados (drill-down)
 * Adaptado para o design system do Baron Hub
 */

import React, { useEffect, useState } from 'react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/core/ui/library/sheet';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Badge } from '@/core/ui/library/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/core/ui/library/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/core/ui/library/table';
import { Skeleton } from '@/core/ui/library/skeleton';
import { 
  ChevronLeft, 
  ChevronRight, 
  Clock, 
  DollarSign,
  Download,
  ExternalLink,
  Eye,
  Filter,
  MessageSquare,
  Search,
  User
} from 'lucide-react';
import { useIndicadoresDrillDown } from '../../hooks/useIndicadoresDrillDown';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface DrawerListProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  type: string;
  filters: {
    dateFrom: Date;
    dateTo: Date;
    period: string;
    owners: string[];
  };
}

export function DrawerList({ isOpen, onClose, title, type, filters }: DrawerListProps) {
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);

  const { 
    data, 
    loading, 
    error,
    totalCount,
    exportToCsv,
    exporting 
  } = useIndicadoresDrillDown({
    type,
    filters,
    search,
    sortBy,
    sortOrder,
    page,
    pageSize
  });

  // Reset page when search changes
  useEffect(() => {
    setPage(1);
  }, [search, type]);

  const totalPages = Math.ceil((totalCount || 0) / pageSize);

  const handleExport = async () => {
    try {
      await exportToCsv();
    } catch (error) {
      console.error('Erro ao exportar:', error);
    }
  };

  const handleViewItem = (item: unknown) => {
    // Navegar para página específica baseada no tipo
    switch (type) {
      case 'mensagens':
      case 'conversas':
      case 'sem-resposta':
        window.open(`/comercial/atendimento-live?conversation=${item.id}`, '_blank');
        break;
      case 'leads-ganhos':
      case 'leads-ativos':
      case 'leads-perdidos':
      case 'sem-tarefas':
        window.open(`/comercial/crm?lead=${item.id}`, '_blank');
        break;
      case 'propostas':
        window.open(`/comercial/propostas?proposal=${item.id}`, '_blank');
        break;
      case 'tarefas':
        window.open(`/comercial/tarefas?task=${item.id}`, '_blank');
        break;
    }
  };

  const renderTableHeaders = () => {
    const commonHeaders = ['Ações'];
    
    switch (type) {
      case 'mensagens':
        return ['Canal', 'Cliente', 'Mensagem', 'Data/Hora', ...commonHeaders];
      case 'conversas':
      case 'sem-resposta':
        return ['Cliente', 'Canal', 'Status', 'Último Contato', 'Vendedor', ...commonHeaders];
      case 'leads-ganhos':
      case 'leads-ativos':
      case 'leads-perdidos':
        return ['Cliente', 'Valor', 'Funil', 'Etapa', 'Vendedor', 'Data', ...commonHeaders];
      case 'propostas':
        return ['Cliente', 'Valor', 'Status', 'Enviada em', 'Vendedor', ...commonHeaders];
      case 'tarefas':
        return ['Tipo', 'Descrição', 'Cliente', 'Status', 'Vencimento', 'Responsável', ...commonHeaders];
      case 'sem-tarefas':
        return ['Cliente', 'Valor', 'Funil', 'Última Atividade', 'Vendedor', ...commonHeaders];
      default:
        return ['ID', 'Nome', 'Data', ...commonHeaders];
    }
  };

  const renderTableRow = (item: unknown, index: number) => {
    const formatCurrency = (value: number) => {
      return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL'
      }).format(value / 100);
    };

    const formatDate = (date: string) => {
      return format(new Date(date), 'dd/MM/yy HH:mm', { locale: ptBR });
    };

    const getStatusBadge = (status: string) => {
      const statusMap: Record<string, string> = {
        'aberto': 'bg-blue-500/20 text-blue-300',
        'fechado': 'bg-gray-500/20 text-gray-300',
        'pendente': 'bg-yellow-500/20 text-yellow-300',
        'concluido': 'bg-green-500/20 text-green-300',
        'atrasado': 'bg-red-500/20 text-red-300',
      };
      
      return (
        <Badge className={statusMap[status] || 'bg-gray-500/20 text-gray-300'}>
          {status}
        </Badge>
      );
    };

    switch (type) {
      case 'mensagens':
        return (
          <TableRow key={index} className="hover:bg-slate-800/50">
            <TableCell>
              <Badge variant="outline" className="text-xs">
                {item.channel || 'WhatsApp'}
              </Badge>
            </TableCell>
            <TableCell className="font-medium">{item.client_name}</TableCell>
            <TableCell className="max-w-xs truncate" title={item.content}>
              {item.content}
            </TableCell>
            <TableCell className="text-xs text-slate-400">
              {formatDate(item.created_at)}
            </TableCell>
            <TableCell>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleViewItem(item)}
                className="h-7 px-2"
              >
                <Eye className="w-3 h-3 mr-1" />
                Ver
              </Button>
            </TableCell>
          </TableRow>
        );

      case 'conversas':
      case 'sem-resposta':
        return (
          <TableRow key={index} className="hover:bg-slate-800/50">
            <TableCell className="font-medium">{item.client_name}</TableCell>
            <TableCell>
              <Badge variant="outline" className="text-xs">
                {item.channel || 'WhatsApp'}
              </Badge>
            </TableCell>
            <TableCell>{getStatusBadge(item.status)}</TableCell>
            <TableCell className="text-xs text-slate-400">
              {formatDate(item.last_message_at)}
            </TableCell>
            <TableCell className="text-xs">
              {item.assigned_to_name || 'Não atribuído'}
            </TableCell>
            <TableCell>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleViewItem(item)}
                className="h-7 px-2"
              >
                <MessageSquare className="w-3 h-3 mr-1" />
                Abrir
              </Button>
            </TableCell>
          </TableRow>
        );

      case 'leads-ganhos':
      case 'leads-ativos':
      case 'leads-perdidos':
        return (
          <TableRow key={index} className="hover:bg-slate-800/50">
            <TableCell className="font-medium">{item.client_name}</TableCell>
            <TableCell className="font-mono text-sm">
              {formatCurrency(item.expected_amount || 0)}
            </TableCell>
            <TableCell className="text-xs">{item.funnel_name}</TableCell>
            <TableCell>
              <Badge variant="outline" className="text-xs">
                {item.stage_name}
              </Badge>
            </TableCell>
            <TableCell className="text-xs">{item.owner_name}</TableCell>
            <TableCell className="text-xs text-slate-400">
              {formatDate(item.updated_at)}
            </TableCell>
            <TableCell>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleViewItem(item)}
                className="h-7 px-2"
              >
                <ExternalLink className="w-3 h-3 mr-1" />
                Ver Lead
              </Button>
            </TableCell>
          </TableRow>
        );

      case 'propostas':
        return (
          <TableRow key={index} className="hover:bg-slate-800/50">
            <TableCell className="font-medium">{item.client_name}</TableCell>
            <TableCell className="font-mono text-sm">
              {formatCurrency(item.amount)}
            </TableCell>
            <TableCell>{getStatusBadge(item.status)}</TableCell>
            <TableCell className="text-xs text-slate-400">
              {formatDate(item.sent_at)}
            </TableCell>
            <TableCell className="text-xs">{item.seller_name}</TableCell>
            <TableCell>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleViewItem(item)}
                className="h-7 px-2"
              >
                <DollarSign className="w-3 h-3 mr-1" />
                Ver Proposta
              </Button>
            </TableCell>
          </TableRow>
        );

      case 'tarefas':
        return (
          <TableRow key={index} className="hover:bg-slate-800/50">
            <TableCell>
              <Badge variant="outline" className="text-xs">
                {item.type === 'followup' ? 'Acompanhar' : 'Retomar'}
              </Badge>
            </TableCell>
            <TableCell className="max-w-xs truncate" title={item.description}>
              {item.description}
            </TableCell>
            <TableCell className="font-medium">{item.client_name}</TableCell>
            <TableCell>{getStatusBadge(item.status)}</TableCell>
            <TableCell className="text-xs text-slate-400">
              {formatDate(item.due_at)}
            </TableCell>
            <TableCell className="text-xs">{item.assignee_name}</TableCell>
            <TableCell>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleViewItem(item)}
                className="h-7 px-2"
              >
                <Clock className="w-3 h-3 mr-1" />
                Ver Tarefa
              </Button>
            </TableCell>
          </TableRow>
        );

      default:
        return (
          <TableRow key={index} className="hover:bg-slate-800/50">
            <TableCell>{item.id}</TableCell>
            <TableCell>{item.name || 'N/A'}</TableCell>
            <TableCell className="text-xs text-slate-400">
              {formatDate(item.created_at)}
            </TableCell>
            <TableCell>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleViewItem(item)}
                className="h-7 px-2"
              >
                <Eye className="w-3 h-3 mr-1" />
                Ver
              </Button>
            </TableCell>
          </TableRow>
        );
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent side="right" className="w-full max-w-4xl bg-slate-900 border-slate-700">
        <SheetHeader className="border-b border-slate-700 pb-4">
          <SheetTitle className="text-slate-100">{title}</SheetTitle>
          <SheetDescription className="text-slate-400">
            Dados detalhados para o período selecionado
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-4">
          {/* Controles */}
          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
            <div className="flex items-center gap-2 flex-1">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  placeholder="Buscar..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10 bg-slate-800 border-slate-600"
                />
              </div>
              
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-40 bg-slate-800 border-slate-600">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-600">
                  <SelectItem value="created_at">Data</SelectItem>
                  <SelectItem value="name">Nome</SelectItem>
                  <SelectItem value="value">Valor</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleExport}
                disabled={exporting}
                className="border-slate-600 text-slate-300"
              >
                <Download className="w-4 h-4 mr-2" />
                {exporting ? 'Exportando...' : 'CSV'}
              </Button>
            </div>
          </div>

          {/* Tabela */}
          <div className="border border-slate-700 rounded-lg overflow-hidden">
            {loading ? (
              <div className="p-6 space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full bg-slate-800" />
                ))}
              </div>
            ) : error ? (
              <div className="p-6 text-center text-red-400">
                Erro ao carregar dados: {error.message}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="border-slate-700">
                    {renderTableHeaders().map((header, index) => (
                      <TableHead key={index} className="text-slate-300">
                        {header}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data && data.length > 0 ? (
                    data.map((item, index) => renderTableRow(item, index))
                  ) : (
                    <TableRow>
                      <TableCell 
                        colSpan={renderTableHeaders().length} 
                        className="text-center py-8 text-slate-400"
                      >
                        Nenhum dado encontrado
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </div>

          {/* Paginação */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <div className="text-sm text-slate-400">
                Mostrando {((page - 1) * pageSize) + 1} - {Math.min(page * pageSize, totalCount || 0)} de {totalCount} registros
              </div>
              
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(page - 1)}
                  disabled={page <= 1}
                  className="border-slate-600"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                
                <div className="text-sm text-slate-300">
                  {page} de {totalPages}
                </div>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(page + 1)}
                  disabled={page >= totalPages}
                  className="border-slate-600"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

