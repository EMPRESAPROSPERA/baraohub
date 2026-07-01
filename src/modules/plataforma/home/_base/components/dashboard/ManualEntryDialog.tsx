import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/ui/library/select";
import { useToast } from "@/core/hooks/use-toast";
import { COMPANY_IDS } from "@/core/constants/companies";
import { useCreateManualEntry } from "@/modules/plataforma/home/_base/hooks/useMissaoGrupo";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  defaultCompanyId: string;
}

const today = () => new Date().toISOString().slice(0, 10);

export const ManualEntryDialog = ({
  open,
  onOpenChange,
  defaultCompanyId,
}: Props) => {
  const { toast } = useToast();
  const create = useCreateManualEntry();
  const [companyId, setCompanyId] = useState(defaultCompanyId);
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [entryDate, setEntryDate] = useState(today());

  const reset = () => {
    setAmount("");
    setDescription("");
    setEntryDate(today());
    setCompanyId(defaultCompanyId);
  };

  const handleSubmit = async () => {
    const value = Number(amount.replace(",", "."));
    if (!value || value <= 0) {
      toast({
        title: "Valor inválido",
        description: "Informe um valor maior que zero.",
        variant: "destructive",
      });
      return;
    }
    if (!description.trim()) {
      toast({
        title: "Descrição obrigatória",
        description: "Explique a origem do lançamento.",
        variant: "destructive",
      });
      return;
    }
    try {
      await create.mutateAsync({
        hub_company_id: companyId,
        amount: value,
        description: description.trim(),
        entry_date: entryDate,
      });
      toast({ title: "Lançamento registrado na Missão 550" });
      reset();
      onOpenChange(false);
    } catch (e: any) {
      toast({
        title: "Erro ao registrar",
        description: e?.message ?? "Falha inesperada",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Lançamento manual — Missão 550</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div>
            <Label>Empresa</Label>
            <Select value={companyId} onValueChange={setCompanyId}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={COMPANY_IDS.MADEIRAS}>
                  Barão das Madeiras
                </SelectItem>
                <SelectItem value={COMPANY_IDS.MOVEIS}>
                  Barão dos Móveis
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Valor (R$)</Label>
              <Input
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0,00"
              />
            </div>
            <div>
              <Label>Data</Label>
              <Input
                type="date"
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
              />
            </div>
          </div>
          <div>
            <Label>Descrição</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex.: Venda balcão nº 1234 — Cliente João"
              rows={3}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Vendas registradas em orçamentos "ganhos" e receitas pagas no
            Financeiro são somadas automaticamente. Use este formulário apenas
            para lançamentos que não passaram por esses fluxos.
          </p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={create.isPending}>
            {create.isPending ? "Salvando…" : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
