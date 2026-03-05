/**
 * QuotationPreviewDialog
 * Modal for previewing quotation PDF before actions
 */

import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/core/ui/library/dialog';
import { Button } from '@/core/ui/library/button';
import { ScrollArea } from '@/core/ui/library/scroll-area';
import { AlertCircle, Download, FileText, Loader } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/core/ui/library/alert';

interface QuotationPreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pdfUrl: string | null;
  pdfBlob: Blob | null;
  isLoading?: boolean;
  error?: Error | null;
  quotationNumber?: string;
  onDownload?: () => void | Promise<void>;
}

export const QuotationPreviewDialog: React.FC<QuotationPreviewDialogProps> = ({
  open,
  onOpenChange,
  pdfUrl,
  pdfBlob,
  isLoading = false,
  error = null,
  quotationNumber = 'Orçamento',
  onDownload
}) => {
  const handleDownload = async () => {
    if (onDownload) {
      await onDownload();
    } else if (pdfBlob) {
      // Fallback: Download blob directly
      const url = URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${quotationNumber}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Visualizar {quotationNumber}
          </DialogTitle>
          <DialogDescription>
            Pré-visualização do PDF antes de enviar ou aprovar
          </DialogDescription>
        </DialogHeader>

        {/* Content Area */}
        <div className="flex-1 overflow-hidden border rounded-lg bg-muted">
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <div className="flex flex-col items-center gap-2">
                <Loader className="h-8 w-8 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">
                  Gerando PDF...
                </p>
              </div>
            </div>
          ) : error ? (
            <div className="p-6">
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Erro ao gerar PDF</AlertTitle>
                <AlertDescription>
                  {error.message || 'Não foi possível gerar a pré-visualização'}
                </AlertDescription>
              </Alert>
            </div>
          ) : pdfUrl ? (
            <iframe
              src={pdfUrl}
              className="w-full h-full"
              title="PDF Preview"
            />
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              <p>Nenhum PDF para visualizar</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Fechar
          </Button>
          <Button
            onClick={handleDownload}
            disabled={!pdfUrl && !pdfBlob || isLoading}
            className="gap-2"
          >
            <Download className="h-4 w-4" />
            Baixar PDF
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
