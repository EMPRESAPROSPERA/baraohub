import React, { useMemo, useState } from 'react';
import { Badge } from '@/core/ui/library/badge';
import { Button } from '@/core/ui/library/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Input } from '@/core/ui/library/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/core/ui/library/table';
import { Loader2, Mail, MapPin, Phone, Search, User, UserPlus } from 'lucide-react';
import { type Customer, useCustomers } from '@/modules/comercial/crm/nicho/madereira/hooks/useCustomers';
import { NewCustomerModal } from '@/modules/comercial/vendas/nicho/madereira/components/NewCustomerModal';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';

const formatAddress = (customer: Customer) => {
  const street = [customer.street_type, customer.street_name].filter(Boolean).join(' ');
  const number = customer.number ? `, ${customer.number}` : '';
  const district = customer.neighborhood ? ` - ${customer.neighborhood}` : '';
  const city = [customer.city, customer.state].filter(Boolean).join('/');
  const cep = customer.zip_code ? ` CEP ${customer.zip_code}` : '';

  return customer.full_address || [street ? `${street}${number}${district}` : '', city, cep].filter(Boolean).join(' - ');
};

export const MadeirasCustomerManager: React.FC = () => {
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId || null;
  const { data: customers = [], isLoading, error } = useCustomers(companyId || undefined);
  const [search, setSearch] = useState('');
  const [isNewOpen, setIsNewOpen] = useState(false);

  const filteredCustomers = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return customers;

    return customers.filter((customer) => {
      return (
        customer.name?.toLowerCase().includes(term) ||
        customer.document?.toLowerCase().includes(term) ||
        customer.phone?.toLowerCase().includes(term) ||
        customer.email?.toLowerCase().includes(term) ||
        customer.city?.toLowerCase().includes(term)
      );
    });
  }, [customers, search]);

  return (
    <div className="h-full flex flex-col gap-4 p-4 md:p-6 bg-muted/5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2 text-foreground">
            <User className="h-5 w-5 text-primary" />
            Clientes - Barão das Madeiras
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Consulte e cadastre clientes ativos para orçamentos de madeira.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">
            {filteredCustomers.length} {filteredCustomers.length === 1 ? 'cliente' : 'clientes'}
          </Badge>
          <NewCustomerModal
            open={isNewOpen}
            onOpenChange={setIsNewOpen}
            onCustomerCreated={() => setSearch('')}
            companyId={companyId}
          />
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar por nome, documento, telefone, e-mail ou cidade..."
          className="pl-9 h-9 bg-background"
        />
      </div>

      <Card className="flex-1 min-h-0 overflow-hidden border-border">
        <CardHeader className="sr-only">
          <CardTitle>Clientes Barão das Madeiras</CardTitle>
          <CardDescription>Lista de clientes ativos</CardDescription>
        </CardHeader>
        <CardContent className="p-0 h-full">
          <div className="h-full overflow-y-auto custom-scrollbar">
            <Table>
              <TableHeader className="sticky top-0 bg-muted/60 backdrop-blur z-10">
                <TableRow>
                  <TableHead className="w-[28%]">Cliente</TableHead>
                  <TableHead className="w-[16%]">Documento</TableHead>
                  <TableHead className="w-[20%]">Contato</TableHead>
                  <TableHead className="w-[26%]">Endereço</TableHead>
                  <TableHead className="w-[10%] text-right">Tipo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading && (
                  <TableRow>
                    <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                      <Loader2 className="h-5 w-5 animate-spin inline mr-2" />
                      Carregando clientes...
                    </TableCell>
                  </TableRow>
                )}

                {!isLoading && error && (
                  <TableRow>
                    <TableCell colSpan={5} className="h-32 text-center text-destructive">
                      Nao foi possivel carregar os clientes.
                    </TableCell>
                  </TableRow>
                )}

                {!isLoading && !error && filteredCustomers.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                      <div className="flex flex-col items-center gap-3">
                        <UserPlus className="h-8 w-8 opacity-50" />
                        <span>{search ? 'Nenhum cliente encontrado para a busca.' : 'Nenhum cliente cadastrado ainda.'}</span>
                        {!search && (
                          <Button size="sm" onClick={() => setIsNewOpen(true)}>
                            Cadastrar cliente
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                )}

                {!isLoading && !error && filteredCustomers.map((customer) => {
                  const address = formatAddress(customer);

                  return (
                    <TableRow key={customer.id} className="hover:bg-muted/30">
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium text-sm">{customer.name}</span>
                          {customer.email && (
                            <span className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                              <Mail className="h-3 w-3" />
                              {customer.email}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs font-mono">
                        {customer.document || '-'}
                      </TableCell>
                      <TableCell className="text-xs">
                        {customer.phone ? (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="h-3 w-3" />
                            {customer.phone}
                          </span>
                        ) : '-'}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {address ? (
                          <span className="inline-flex items-start gap-1">
                            <MapPin className="h-3 w-3 mt-0.5 flex-shrink-0" />
                            <span className="line-clamp-2">{address}</span>
                          </span>
                        ) : '-'}
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge variant="outline" className="text-[10px]">
                          {customer.customer_type === 'PJ' ? 'PJ' : 'PF'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default MadeirasCustomerManager;
