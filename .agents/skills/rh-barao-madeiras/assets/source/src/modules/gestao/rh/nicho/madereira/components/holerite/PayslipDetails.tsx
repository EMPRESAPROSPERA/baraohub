import { useQuery } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { PAYSLIP_EVENT_LABELS } from "../../utils/payslipRules";
import { formatDateTime, type Payslip, type PayslipEvent } from "./payslipApi";

/** Comprovante da assinatura + histórico completo do holerite (gestor e funcionário). */
export function PayslipDetails({ payslip, showTrace = false }: { payslip: Payslip; showTrace?: boolean }) {
  const { data: events = [], isLoading } = useQuery({
    queryKey: ["rh-holerite-eventos", payslip.id, payslip.status],
    queryFn: async () => {
      const { data, error } = await supabase.from(TABLES.RH_PAYSLIP_EVENTS).select("*").eq("payslip_id", payslip.id).order("created_at");
      if (error) throw error;
      return (data ?? []) as PayslipEvent[];
    },
  });

  return (
    <div className="space-y-4">
      {payslip.status === "signed" && payslip.signature && (
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm">
          <p className="mb-2 flex items-center gap-2 font-semibold text-primary"><ShieldCheck className="h-4 w-4" /> Comprovante de assinatura eletrônica</p>
          <dl className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">
            <div><dt className="text-muted-foreground">Assinado por</dt><dd className="font-medium">{payslip.signature.signer_name}</dd></div>
            <div><dt className="text-muted-foreground">CPF</dt><dd className="font-medium">{payslip.signature.signer_cpf || "Não informado no cadastro"}</dd></div>
            <div><dt className="text-muted-foreground">Data e hora (Brasília)</dt><dd className="font-medium">{formatDateTime(payslip.signed_at)}</dd></div>
            <div><dt className="text-muted-foreground">Código de conferência</dt><dd className="font-mono font-medium">{payslip.signature.code}</dd></div>
            <div><dt className="text-muted-foreground">Confirmação</dt><dd className="font-medium">Senha de acesso pessoal</dd></div>
            <div><dt className="text-muted-foreground">Endereço de internet (IP)</dt><dd className="font-medium">{payslip.signature.ip || "-"}</dd></div>
            <div className="sm:col-span-2"><dt className="text-muted-foreground">Identificação do arquivo assinado (SHA-256)</dt><dd className="break-all font-mono text-xs">{payslip.signature.file_sha256}</dd></div>
            <div className="sm:col-span-2"><dt className="text-muted-foreground">Declaração</dt><dd>{payslip.signature.statement}</dd></div>
          </dl>
        </div>
      )}

      <div>
        <p className="mb-2 text-sm font-semibold">Histórico</p>
        {isLoading ? <p className="text-sm text-muted-foreground">Carregando...</p> : (
          <ol className="space-y-3 border-l pl-4">
            {events.map((event) => (
              <li key={event.id} className="text-sm">
                <p className="font-medium">{PAYSLIP_EVENT_LABELS[event.event_type] ?? event.event_type}</p>
                <p className="text-xs text-muted-foreground">
                  {formatDateTime(event.created_at)} • {event.actor_name || "-"}{event.actor_role === "gestor" ? " (gestor)" : event.actor_role === "funcionario" ? " (funcionário)" : ""}
                  {showTrace && event.ip ? ` • IP ${event.ip}` : ""}
                </p>
                {event.message && <p className="mt-1 whitespace-pre-wrap rounded-md bg-muted px-3 py-2">{event.message}</p>}
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
