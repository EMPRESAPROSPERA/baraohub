import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/library/dialog";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Trash2 } from "lucide-react";
import { COMPANY_IDS } from "@/core/constants/companies";
import {
  useMissaoGrupo,
  formatBRL,
  useDeleteManualEntry,
} from "@/modules/plataforma/home/_base/hooks/useMissaoGrupo";
import { useToast } from "@/core/hooks/use-toast";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

const sourceLabel: Record<string, string> = {
  quote_won: "Orçamento ganho",
  cash_entry: "Financeiro",
  manual: "Manual",
};

export const HistoricoMissaoDialog = ({ open, onOpenChange }: Props) => {
  const { data, isLoading } = useMissaoGrupo();
  const del = useDeleteManualEntry();
  const { toast } = useToast();

  const rows = data?.entries ?? [];

  const handleDelete = async (id: string) => {
    if (!confirm("Excluir este lançamento manual?")) return;
    try {
      await del.mutateAsync(id);
      toast({ title: "Lançamento removido" });
    } catch (e: any) {
      toast({
        title: "Erro ao remover",
        description: e?.message,
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Histórico — Missão 550</DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <p className="text-sm text-muted-foreground">Carregando…</p>
        ) : rows.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">
            Nenhum lançamento neste mês.
          </p>
        ) : (
          <div className="space-y-2">
            {rows.map((r) => {
              const isMoveis = r.hub_company_id === COMPANY_IDS.MOVEIS;
              return (
                <div
                  key={r.id}
                  className="flex items-start justify-between gap-3 p-3 rounded-lg border bg-muted/20"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge
                        variant="outline"
                        className={
                          isMoveis
                            ? "border-blue-500/50 text-blue-400"
                            : "border-green-500/50 text-green-400"
                        }
                      >
                        {isMoveis ? "Móveis" : "Madeiras"}
                      </Badge>
                      <Badge variant="secondary" className="text-xs">
                        {sourceLabel[r.source] ?? r.source}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {new Date(r.entry_date + "T00:00:00").toLocaleDateString(
                          "pt-BR"
                        )}
                      </span>
                    </div>
                    <p className="text-sm mt-1 truncate">
                      {r.description || "(sem descrição)"}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-bold">{formatBRL(Number(r.amount))}</div>
                    {r.source === "manual" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-400 hover:text-red-500 h-7 px-2"
                        onClick={() => handleDelete(r.id)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
