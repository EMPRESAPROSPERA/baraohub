import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/core/ui/library/dialog';
import { Button } from '@/core/ui/library/button';
import { Label } from '@/core/ui/library/label';
import { Textarea } from '@/core/ui/library/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/core/ui/library/select';
import { AlertCircle, ThumbsDown } from 'lucide-react';

export interface RejectionData {
  reason: string;
  notes: string;
}

interface RejectionReasonDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (data: RejectionData) => void;
  isLoading?: boolean;
}

const REJECTION_REASONS = [
  { value: 'price', label: 'Preço' },
  { value: 'competition', label: 'Concorrência' },
  { value: 'deadline', label: 'Prazo' },
  { value: 'quality', label: 'Qualidade do produto' },
  { value: 'customer_withdrew', label: 'Cliente desistiu' },
  { value: 'other', label: 'Outro' },
];

export function RejectionReasonDialog({
  open,
  onOpenChange,
  onConfirm,
  isLoading = false,
}: RejectionReasonDialogProps) {
  const [selectedReason, setSelectedReason] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  const handleConfirm = () => {
    if (!selectedReason) return;

    // If "other" is selected, notes are required
    if (selectedReason === 'other' && !notes.trim()) {
      alert('Por favor, detalhe o motivo da rejeição');
      return;
    }

    onConfirm({
      reason: selectedReason,
      notes: notes.trim() || null,
    });

    // Reset form
    setSelectedReason('');
    setNotes('');
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen && !isLoading) {
      setSelectedReason('');
      setNotes('');
    }
    onOpenChange(newOpen);
  };

  const isOtherSelected = selectedReason === 'other';
  const canConfirm = selectedReason && (!isOtherSelected || notes.trim());

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[500px] border-amber-500 border-2">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-amber-600">
            <ThumbsDown className="h-5 w-5" />
            Motivo da Rejeição
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Selecione o motivo pelo qual o orçamento foi rejeitado. Isso nos ajuda a melhorar nossa estratégia comercial.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Reason Select */}
          <div className="space-y-2">
            <Label htmlFor="reason-select" className="text-sm font-medium">
              Motivo da rejeição *
            </Label>
            <Select value={selectedReason} onValueChange={setSelectedReason} disabled={isLoading}>
              <SelectTrigger id="reason-select" className="border-amber-200 focus:border-amber-500">
                <SelectValue placeholder="Selecione um motivo..." />
              </SelectTrigger>
              <SelectContent>
                {REJECTION_REASONS.map((reason) => (
                  <SelectItem key={reason.value} value={reason.value}>
                    {reason.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Notes Textarea */}
          <div className="space-y-2">
            <Label htmlFor="notes-textarea" className="text-sm font-medium">
              {isOtherSelected ? 'Detalhe do motivo *' : 'Detalhes adicionais (opcional)'}
            </Label>
            <Textarea
              id="notes-textarea"
              placeholder={
                isOtherSelected
                  ? 'Descreva o motivo da rejeição...'
                  : 'Adicione informações complementares (ex: motivo específico, feedback do cliente)...'
              }
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={isLoading}
              className="min-h-[100px] border-amber-200 focus:border-amber-500"
              maxLength={500}
            />
            <p className="text-xs text-muted-foreground text-right">
              {notes.length}/500
            </p>
          </div>

          {/* Info Box */}
          <div className="rounded-md border border-amber-200 bg-amber-50 p-3 flex gap-3">
            <AlertCircle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
            <p className="text-xs text-amber-800">
              Este motivo será registrado no banco de dados para análise de padrões de perda de orçamentos.
            </p>
          </div>
        </div>

        <DialogFooter className="flex gap-3">
          <Button
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isLoading}
          >
            Cancelar
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={!canConfirm || isLoading}
            className="bg-amber-600 hover:bg-amber-700"
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                Rejeitando...
              </span>
            ) : (
              'Confirmar Rejeição'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
