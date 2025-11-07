
import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/library/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/core/ui/library/table";
import { Badge } from "@/core/ui/library/badge";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { ExcelLead } from '@/modules/crm/comercial/disparo/hooks/useExcelUpload';

interface LeadPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  leads: ExcelLead[];
}

export const LeadPreviewModal: React.FC<LeadPreviewModalProps> = ({
  isOpen,
  onClose,
  leads
}) => {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle>Preview dos Leads Importados</DialogTitle>
          <DialogDescription>
            {leads.length} leads encontrados na planilha
          </DialogDescription>
        </DialogHeader>
        
        <ScrollArea className="h-96">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Telefone</TableHead>
                <TableHead>Produto</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Responsável</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Cidade</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {leads.map((lead, index) => (
                <TableRow key={index}>
                  <TableCell className="font-medium">{lead.NOME}</TableCell>
                  <TableCell>{lead.TELEFONE}</TableCell>
                  <TableCell>{lead.PRODUTO}</TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {lead.STATUS}
                    </Badge>
                  </TableCell>
                  <TableCell>{lead.RESPONSAVEL}</TableCell>
                  <TableCell>{lead.ESTADO}</TableCell>
                  <TableCell>{lead.CIDADE}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};
