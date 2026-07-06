// @ts-nocheck
/**
 * ClientesMoveisPanel
 * Consulta e cadastro de clientes - Barão dos Móveis (azul).
 * Reusa NewCustomerModal e useCustomers já existentes (mesma view sanitizada vw_mod_crm_customers).
 * Escopo: somente quando empresa ativa = MOVEIS.
 */
import React, { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { useCustomers, type Customer } from '@/modules/comercial/crm/nicho/madereira/hooks/useCustomers';
import { NewCustomerModal } from '@/modules/comercial/vendas/nicho/madereira/components/NewCustomerModal';
import { Input } from '@/core/ui/library/input';
import { Button } from '@/core/ui/library/button';
import { Card } from '@/core/ui/library/card';
import { Badge } from '@/core/ui/library/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/core/ui/library/table';
import { Loader2, Search, UserPlus, Users, MapPin, Mail, Phone, Eye, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { CustomerDetailsModal, type CustomerDetailsMode } from './CustomerDetailsModal';
import { supabase } from '@/core/lib/supabase';
import { TABLES } from '@/core/utils/supabase-tables';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/core/ui/library/alert-dialog';

const formatDocument = (doc?: string | null, type?: string | null) => {
  if (!doc) return '—';
  const d = doc.replace(/\D/g, '');
  if (type === 'PJ' || d.length === 14) {
    return d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
  }
  if (d.length === 11) return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  return doc;
};

const formatPhone = (phone?: string | null) => {
  if (!phone) return '—';
  const d = phone.replace(/\D/g, '');
  if (d.length === 11) return d.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
  if (d.length === 10) return d.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
  return phone;
};

export const ClientesMoveisPanel: React.FC = () => {
  const { data: companyScope, isLoading: scopeLoading } = useCompanyScope();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [isNewOpen, setIsNewOpen] = useState(false);
  const [detailsCustomer, setDetailsCustomer] = useState<Customer | null>(null);
  const [detailsMode, setDetailsMode] = useState<CustomerDetailsMode>('view');
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const openDetails = (customer: Customer, mode: CustomerDetailsMode) => {
    setDetailsCustomer(customer);
    setDetailsMode(mode);
    setIsDetailsOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !companyScope?.companyId) return;
    setIsDeleting(true);
    try {
      // Soft delete (is_active=false) — alinhado ao filtro do useCustomers
      // e ao isolamento por hub_company_id (escopo Móveis apenas).
      const { error } = await supabase
        .from(TABLES.CRM_CUSTOMERS)
        .update({ is_active: false })
        .eq('id', deleteTarget.id)
        .eq('hub_company_id', companyScope.companyId);

      if (error) throw error;

      toast.success('Cliente excluído');
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      queryClient.invalidateQueries({ queryKey: ['customers', companyScope.companyId] });
    } catch (err: any) {
      console.error('[ClientesMoveisPanel] Erro ao excluir cliente:', err);
      toast.error(err?.message || 'Não foi possível excluir o cliente');
    } finally {
      setIsDeleting(false);
    }
  };

  const isMoveis = companyScope?.companyCode?.toUpperCase() === 'MOVEIS';

  const { data: customers = [], isLoading } = useCustomers(companyScope?.companyId);

  const filtered = useMemo(() => {
    if (!search.trim()) return customers;
    const q = search.toLowerCase();
    return customers.filter((c: Customer) => {
      return (
        c.name?.toLowerCase().includes(q) ||
        c.document?.toLowerCase().includes(q) ||
        c.phone?.toLowerCase().includes(q) ||
        c.email?.toLowerCase().includes(q) ||
        c.city?.toLowerCase().includes(q)
      );
    });
  }, [customers, search]);

  if (scopeLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!isMoveis) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-center text-muted-foreground max-w-md">
          <Users className="h-10 w-10 mx-auto mb-2 opacity-50" />
          <p className="text-sm">
            Esta tela é exclusiva do Barão dos Móveis. Selecione a empresa correspondente para acessar.
          </p>
        </div>
      </div>
    );
  }

  const onCreated = () => {
    queryClient.invalidateQueries({ queryKey: ['customers'] });
    queryClient.invalidateQueries({ queryKey: ['customers', companyScope?.companyId] });
    toast.success('Cliente cadastrado');
  };

  return (
    <div className="h-full flex flex-col gap-4 p-4 md:p-6 bg-muted/5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2 text-foreground">
            <Users className="h-5 w-5 text-primary" />
            Clientes — Barão dos Móveis
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Consulte, cadastre e gerencie clientes ativos.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">
            {filtered.length} {filtered.length === 1 ? 'cliente' : 'clientes'}
          </Badge>
          <Button
            onClick={() => setIsNewOpen(true)}
            size="sm"
            className="h-9 gap-2 font-semibold"
          >
            <UserPlus className="h-4 w-4" />
            Novo Cliente
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nome, documento, telefone, e-mail ou cidade..."
          className="pl-9 h-9 bg-background"
        />
      </div>

      {/* Table */}
      <Card className="flex-1 min-h-0 overflow-hidden border-border">
        <div className="h-full overflow-y-auto custom-scrollbar">
          <Table>
            <TableHeader className="sticky top-0 bg-muted/60 backdrop-blur z-10">
              <TableRow>
                <TableHead className="w-[24%]">Cliente</TableHead>
                <TableHead className="w-[14%]">Documento</TableHead>
                <TableHead className="w-[18%]">Contato</TableHead>
                <TableHead className="w-[20%]">Localização</TableHead>
                <TableHead className="w-[12%] text-right">Cadastrado em</TableHead>
                <TableHead className="w-[12%] text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                    <Loader2 className="h-5 w-5 animate-spin inline mr-2" />
                    Carregando clientes...
                  </TableCell>
                </TableRow>
              )}
              {!isLoading && filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                    {search ? 'Nenhum cliente encontrado para a busca.' : 'Nenhum cliente cadastrado ainda.'}
                  </TableCell>
                </TableRow>
              )}
              {!isLoading && filtered.map((c: Customer) => (
                <TableRow key={c.id} className="hover:bg-muted/30">
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-medium text-sm">{c.name}</span>
                      <Badge variant="outline" className="w-fit mt-1 text-[10px] py-0 px-1.5">
                        {c.customer_type === 'PJ' ? 'Pessoa Jurídica' : 'Pessoa Física'}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell className="text-xs font-mono">
                    {formatDocument(c.document, c.customer_type)}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-0.5 text-xs">
                      {c.phone && (
                        <span className="flex items-center gap-1 text-muted-foreground">
                          <Phone className="h-3 w-3" />
                          {formatPhone(c.phone)}
                        </span>
                      )}
                      {c.email && (
                        <span className="flex items-center gap-1 text-muted-foreground truncate max-w-[200px]">
                          <Mail className="h-3 w-3 shrink-0" />
                          {c.email}
                        </span>
                      )}
                      {!c.phone && !c.email && <span className="text-muted-foreground">—</span>}
                    </div>
                  </TableCell>
                  <TableCell>
                    {(c.city || c.state) ? (
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin className="h-3 w-3 shrink-0" />
                        {[c.city, c.state].filter(Boolean).join(' / ')}
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right text-xs text-muted-foreground">
                    {c.created_at ? new Date(c.created_at).toLocaleDateString('pt-BR') : '—'}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0"
                        title="Visualizar cliente"
                        onClick={() => openDetails(c, 'view')}
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0 text-primary hover:text-primary"
                        title="Editar cliente"
                        onClick={() => openDetails(c, 'edit')}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                        title="Excluir cliente"
                        onClick={() => setDeleteTarget(c)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Modal Cadastro — reutiliza o existente */}
      <NewCustomerModal
        open={isNewOpen}
        onOpenChange={setIsNewOpen}
        companyId={companyScope?.companyId}
        onCustomerCreated={() => onCreated()}
        onCustomerCreatedFull={() => onCreated()}
      />

      {/* Modal Visualizar / Editar Cliente */}
      <CustomerDetailsModal
        open={isDetailsOpen}
        onOpenChange={setIsDetailsOpen}
        customer={detailsCustomer}
        initialMode={detailsMode}
        companyId={companyScope?.companyId}
      />

      {/* Confirmação de Exclusão */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && !isDeleting && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir cliente?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação removerá <strong>{deleteTarget?.name}</strong> da lista de clientes ativos do
              Barão dos Móveis. O registro será desativado e poderá ser recuperado pelo suporte se necessário.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleConfirmDelete();
              }}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Excluindo...
                </>
              ) : (
                'Excluir'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default ClientesMoveisPanel;
