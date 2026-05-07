import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Factory, Loader2 } from "lucide-react";
import { Button } from "@/core/ui/library/button";
import { Card, CardContent } from "@/core/ui/library/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Label } from "@/core/ui/library/label";
import { ModularLayout } from "@/core/ui/Layout/ModularLayout";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useMoveisProductionOrders } from "../hooks/useMoveisProductionOrders";
import { MoveisProductionCard } from "../components/MoveisProductionCard";

export default function ProducaoMoveis() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;
  const { data: orders = [], isLoading } = useMoveisProductionOrders(companyId);

  const filtered = orders.filter((o) => statusFilter === "all" || o.status === statusFilter);
  const refresh = () => qc.invalidateQueries({ queryKey: ["moveis-production-orders"] });

  return (
    <ModularLayout>
      <div className="h-[calc(100vh-7rem)] mx-4 mb-4 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-blue-100 bg-white">
        <div className="px-4 py-3 border-b border-blue-100 bg-gradient-to-r from-blue-50 to-white flex items-center gap-3">
          <Button variant="ghost" size="icon" className="rounded-full h-8 w-8" onClick={() => navigate("/home")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="p-1.5 bg-blue-100 rounded-lg">
            <Factory className="h-5 w-5 text-blue-700" />
          </div>
          <div>
            <h1 className="text-sm font-semibold text-slate-900 leading-none">Produção</h1>
            <span className="text-xs text-slate-500">Barão dos Móveis Rústicos</span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
          <div className="flex items-center gap-3">
            <Label>Status:</Label>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-56 bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="aguardando">Aguardando</SelectItem>
                <SelectItem value="pending">Pendente</SelectItem>
                <SelectItem value="produzindo">Em Produção</SelectItem>
                <SelectItem value="quality_check">Aguardando Qualidade</SelectItem>
                <SelectItem value="finalizado">Finalizado</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-12 text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin mr-2" /> Carregando ordens…
            </div>
          ) : filtered.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-slate-500">
                <Factory className="h-12 w-12 mx-auto mb-3 text-slate-300" />
                Nenhuma ordem de produção encontrada.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {filtered.map((o) => (
                <MoveisProductionCard key={o.id} order={o} onRefresh={refresh} />
              ))}
            </div>
          )}
        </div>
      </div>
    </ModularLayout>
  );
}
