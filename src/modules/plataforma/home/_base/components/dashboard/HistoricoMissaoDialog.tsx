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
import { toast } from "sonner";
import { useState } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/core/ui/library/tabs";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  currentCompanyId?: string | null;
}

const sourceLabel: Record<string, string> = {
  quote_won: "Orçamento ganho",
  cash_entry: "Financeiro",
  manual: "Manual",
};

export const HistoricoMissaoDialog = ({
  open,
  onOpenChange,
  currentCompanyId,
}: Props) => {
  const { data, isLoading } = useMissaoGrupo();
  const del = useDeleteManualEntry();
  const [filter, setFilter] = useState<"all" | "madeiras" | "moveis">(
    currentCompanyId === COMPANY_IDS.MOVEIS
      ? "moveis"
      : currentCompanyId === COMPANY_IDS.MADEIRAS
      ? "madeiras"
      : "all"
  );

  const allRows = data?.entries ?? [];
  const rows = allRows.filter((r) =>
    filter === "all"
      ? true
      : filter === "moveis"
      ? r.hub_company_id === COMPANY_IDS.MOVEIS
      : r.hub_company_id === COMPANY_IDS.MADEIRAS
  );
  const countMad = allRows.filter(
    (r) => r.hub_company_id === COMPANY_IDS.MADEIRAS
  ).length;
  const countMov = allRows.filter(
    (r) => r.hub_company_id === COMPANY_IDS.MOVEIS
  ).length;
  const filteredTotal = rows.reduce((s, r) => s + Number(r.amount || 0), 0);

  const handleDelete = async (id: string) => {
    if (!confirm("Excluir este lançamento manual?")) return;
    try {
      await del.mutateAsync(id);
      toast.success("Lançamento removido");
    } catch (e: any) {
      toast.error("Erro ao remover", { description: e?.message });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Histórico — Missão 550</DialogTitle>
        </DialogHeader>

        <Tabs value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="all">Todas ({allRows.length})</TabsTrigger>
            <TabsTrigger value="madeiras">Madeiras ({countMad})</TabsTrigger>
            <TabsTrigger value="moveis">Móveis ({countMov})</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex items-center justify-between text-sm px-1">
          <span className="text-muted-foreground">
            {rows.length} lançamento(s)
          </span>
          <span className="font-semibold">{formatBRL(filteredTotal)}</span>
        </div>

        {isLoading ? (
          <p className="text-sm text-muted-foreground">Carregando…</p>
        ) : rows.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">
            Nenhum lançamento desta empresa neste mês.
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
