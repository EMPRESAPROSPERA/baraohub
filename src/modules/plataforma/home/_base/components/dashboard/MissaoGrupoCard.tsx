import { useState } from "react";
import { Card, CardContent } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Progress } from "@/core/ui/library/progress";
import { Badge } from "@/core/ui/library/badge";
import { Target, Plus, History, TrendingUp } from "lucide-react";
import { COMPANY_IDS } from "@/core/constants/companies";
import {
  useMissaoGrupo,
  formatBRL,
  monthLabel,
} from "@/modules/plataforma/home/_base/hooks/useMissaoGrupo";
import { ManualEntryDialog } from "./ManualEntryDialog";
import { HistoricoMissaoDialog } from "./HistoricoMissaoDialog";

interface Props {
  currentCompanyId?: string | null;
}

export const MissaoGrupoCard = ({ currentCompanyId }: Props) => {
  const { data, isLoading } = useMissaoGrupo();
  const [manualOpen, setManualOpen] = useState(false);
  const [histOpen, setHistOpen] = useState(false);

  const isMoveis = currentCompanyId === COMPANY_IDS.MOVEIS;
  const accent = isMoveis ? "blue" : "green";

  const pctGroup = Math.min(100, data?.pctGroup ?? 0);
  const pctMad = Math.min(100, data?.pctMadeiras ?? 0);
  const pctMov = Math.min(100, data?.pctMoveis ?? 0);
  const restante =
    Math.max(0, (data?.mission?.target_total ?? 0) - (data?.totalGroup ?? 0));

  return (
    <>
      <Card
        className={`glass-card border-l-4 mb-8 ${
          accent === "blue" ? "border-l-blue-500" : "border-l-green-500"
        }`}
      >
        <CardContent className="p-6">
          <div className="flex items-start justify-between flex-wrap gap-3 mb-4">
            <div className="flex items-center gap-3">
              <div
                className={`p-2 rounded-lg ${
                  accent === "blue" ? "bg-blue-500/10" : "bg-green-500/10"
                }`}
              >
                <Target
                  className={`w-6 h-6 ${
                    accent === "blue" ? "text-blue-400" : "text-green-400"
                  }`}
                />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-bold">Missão 550</h3>
                  <Badge variant="outline" className="text-xs">
                    Grupo Barão
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground capitalize">
                  {monthLabel(data?.mission?.year_month ?? "")}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setHistOpen(true)}
              >
                <History className="w-4 h-4 mr-1" />
                Histórico
              </Button>
              <Button
                size="sm"
                onClick={() => setManualOpen(true)}
                className={
                  accent === "blue"
                    ? "bg-blue-600 hover:bg-blue-700"
                    : "bg-green-600 hover:bg-green-700"
                }
              >
                <Plus className="w-4 h-4 mr-1" />
                Lançamento manual
              </Button>
            </div>
          </div>

          {/* Consolidado */}
          <div className="mb-5">
            <div className="flex items-baseline justify-between mb-2">
              <div>
                <span className="text-3xl font-bold">
                  {pctGroup.toFixed(0)}%
                </span>
                <span className="text-sm text-muted-foreground ml-2">
                  {formatBRL(data?.totalGroup ?? 0)} /{" "}
                  {formatBRL(data?.mission?.target_total ?? 550000)}
                </span>
              </div>
              <div className="text-right text-sm">
                <TrendingUp className="w-4 h-4 inline mr-1 text-muted-foreground" />
                <span className="text-muted-foreground">
                  Faltam {formatBRL(restante)}
                </span>
              </div>
            </div>
            <Progress value={pctGroup} className="h-3" />
          </div>

          {/* Detalhe por empresa */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <CompanyBreakdown
              label="Barão das Madeiras"
              value={data?.totalMadeiras ?? 0}
              target={data?.mission?.target_madeiras ?? 350000}
              pct={pctMad}
              color="green"
              highlighted={!isMoveis}
            />
            <CompanyBreakdown
              label="Barão dos Móveis"
              value={data?.totalMoveis ?? 0}
              target={data?.mission?.target_moveis ?? 200000}
              pct={pctMov}
              color="blue"
              highlighted={isMoveis}
            />
          </div>

          {isLoading && (
            <p className="text-xs text-muted-foreground mt-3">Carregando…</p>
          )}
        </CardContent>
      </Card>

      <ManualEntryDialog
        open={manualOpen}
        onOpenChange={setManualOpen}
        defaultCompanyId={currentCompanyId ?? COMPANY_IDS.MADEIRAS}
      />
      <HistoricoMissaoDialog
        open={histOpen}
        onOpenChange={setHistOpen}
        currentCompanyId={currentCompanyId}
      />
    </>
  );
};

interface BreakdownProps {
  label: string;
  value: number;
  target: number;
  pct: number;
  color: "green" | "blue";
  highlighted: boolean;
}

const CompanyBreakdown = ({
  label,
  value,
  target,
  pct,
  color,
  highlighted,
}: BreakdownProps) => {
  const barColor =
    color === "blue" ? "bg-blue-500" : "bg-green-500";
  const textColor = color === "blue" ? "text-blue-400" : "text-green-400";
  const ring = highlighted
    ? color === "blue"
      ? "ring-2 ring-blue-500/40"
      : "ring-2 ring-green-500/40"
    : "";

  return (
    <div className={`p-3 rounded-lg bg-muted/30 ${ring}`}>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-sm font-medium">{label}</span>
        <span className={`text-sm font-bold ${textColor}`}>
          {pct.toFixed(0)}%
        </span>
      </div>
      <div className="text-xs text-muted-foreground mb-2">
        {formatBRL(value)} / {formatBRL(target)}
      </div>
      <div className="h-2 bg-muted rounded-full overflow-hidden">
        <div
          className={`h-full ${barColor} transition-all`}
          style={{ width: `${Math.min(100, pct)}%` }}
        />
      </div>
    </div>
  );
};
