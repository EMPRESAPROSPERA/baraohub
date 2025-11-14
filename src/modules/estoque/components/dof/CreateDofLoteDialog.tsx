import { useState } from 'react';
import { Plus } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/core/ui/library/dialog';
import { Button } from '@/core/ui/library/button';

// Compatível com usos controlados (Estoque.tsx) e não controlados (DofLotesPage)
export type CreateDofLoteDialogProps = {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  companyId?: string;
};

export function CreateDofLoteDialog({ open, onOpenChange, companyId }: CreateDofLoteDialogProps) {
  // Controle interno quando não for controlado externamente
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = typeof open === 'boolean';

  const effectiveOpen = isControlled ? open! : internalOpen;
  const setOpen = (value: boolean) => {
    if (isControlled) onOpenChange?.(value);
    else setInternalOpen(value);
  };

  return (
    <Dialog open={effectiveOpen} onOpenChange={setOpen}>
      {!isControlled && (
        <DialogTrigger asChild>
          <Button className="bg-[hsl(var(--barao-madeiras))] hover:bg-[hsl(var(--barao-madeiras))]/90">
            <Plus className="h-4 w-4 mr-2" />
            Registrar Nova Carga (DOF)
          </Button>
        </DialogTrigger>
      )}

      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-[hsl(var(--barao-madeiras))]">
            Registrar Nova Carga DOF
          </DialogTitle>
          <DialogDescription>
            Formulário simplificado para registro de carga DOF. Empresa: {companyId || 'não definida'}
          </DialogDescription>
        </DialogHeader>

        {/* Placeholder mínimo para evitar dependências que podem quebrar o build
            Substitua pelo formulário real quando necessário */}
        <div className="space-y-3 text-sm text-muted-foreground">
          <p>Esta é uma versão compatível do diálogo apenas para desbloquear o carregamento do módulo.</p>
          <p>Quando quiser, podemos reintroduzir o formulário completo (produtos, fornecedores, validações etc.).</p>
          <div className="pt-2">
            <Button onClick={() => setOpen(false)} variant="secondary">Fechar</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default CreateDofLoteDialog;

