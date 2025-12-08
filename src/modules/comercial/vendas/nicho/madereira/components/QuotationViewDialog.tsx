import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/library/dialog";
import { Card, CardContent } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Separator } from "@/core/ui/library/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/core/ui/library/table";
import { Calendar, Mail, Phone, User, Package } from 'lucide-react';

interface QuoteItem {
  id?: string;
  product_name: string;
  description?: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}

interface QuotationViewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quotation: {
    id: string;
    number: string;
    created_at: string;
    valid_until?: string;
    customer_name: string;
    customer_phone?: string;
    customer_email?: string;
    status: string;
    quote_items: QuoteItem[];
    total: number;
    payment_terms?: string;
    notes?: string;
  } | null;
}

export const QuotationViewDialog: React.FC<QuotationViewDialogProps> = ({
  open,
  onOpenChange,
  quotation,
}) => {
  if (!quotation) return null;

  const getStatusBadge = (status: string) => {
    const statusMap = {
      draft: { label: 'Rascunho', variant: 'secondary' as const },
      sent: { label: 'Enviado', variant: 'default' as const },
      approved: { label: 'Aprovado', variant: 'default' as const },
      rejected: { label: 'Rejeitado', variant: 'destructive' as const },
      won: { label: 'Ganho', variant: 'default' as const },
      lost: { label: 'Perdido', variant: 'destructive' as const }
    };
    return statusMap[status as keyof typeof statusMap] || statusMap.draft;
  };

  const statusBadge = getStatusBadge(quotation.status);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-2xl">
              Visualizar Orçamento
            </DialogTitle>
            <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
          </div>
        </DialogHeader>

        <div className="space-y-6">
          {/* Informações do Orçamento */}
          <Card>
            <CardContent className="pt-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Número</p>
                  <p className="text-lg font-bold text-primary">{quotation.number}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    Data de Emissão
                  </p>
                  <p className="text-base">
                    {new Date(quotation.created_at).toLocaleDateString('pt-BR')}
                  </p>
                </div>
                {quotation.valid_until && (
                  <div className="col-span-2">
                    <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      Válido até
                    </p>
                    <p className="text-base">
                      {new Date(quotation.valid_until).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Dados do Cliente */}
          <Card>
            <CardContent className="pt-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <User className="h-5 w-5 text-primary" />
                Dados do Cliente
              </h3>
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Nome</p>
                  <p className="text-base">{quotation.customer_name}</p>
                </div>
                {quotation.customer_phone && (
                  <div>
                    <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                      <Phone className="h-4 w-4" />
                      Telefone
                    </p>
                    <p className="text-base">{quotation.customer_phone}</p>
                  </div>
                )}
                {quotation.customer_email && (
                  <div>
                    <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                      <Mail className="h-4 w-4" />
                      E-mail
                    </p>
                    <p className="text-base">{quotation.customer_email}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Produtos */}
          <Card>
            <CardContent className="pt-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Package className="h-5 w-5 text-primary" />
                Produtos e Serviços
              </h3>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Produto/Serviço</TableHead>
                    <TableHead>Descrição</TableHead>
                    <TableHead className="text-center">Qtd</TableHead>
                    <TableHead className="text-right">Valor Unit.</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {quotation.quote_items.map((item, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-medium">{item.product_name}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {item.description || '-'}
                      </TableCell>
                      <TableCell className="text-center">{item.quantity}</TableCell>
                      <TableCell className="text-right">
                        R$ {item.unit_price.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        R$ {item.total_price.toFixed(2)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <Separator className="my-4" />

              <div className="flex justify-end">
                <div className="bg-primary/10 px-6 py-4 rounded-lg">
                  <p className="text-sm font-medium text-muted-foreground mb-1">
                    VALOR TOTAL
                  </p>
                  <p className="text-3xl font-bold text-primary">
                    R$ {quotation.total.toFixed(2)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Condições de Pagamento */}
          {quotation.payment_terms && (
            <Card>
              <CardContent className="pt-6">
                <h3 className="text-lg font-semibold mb-3">Condições de Pagamento</h3>
                <p className="text-base whitespace-pre-wrap">{quotation.payment_terms}</p>
              </CardContent>
            </Card>
          )}

          {/* Observações */}
          {quotation.notes && (
            <Card>
              <CardContent className="pt-6">
                <h3 className="text-lg font-semibold mb-3">Observações</h3>
                <p className="text-base whitespace-pre-wrap">{quotation.notes}</p>
              </CardContent>
            </Card>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
