// @ts-nocheck
import { Building2, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";

/**
 * NoCompanyAccess
 *
 * Card amigável exibido quando o usuário autenticado ainda não possui
 * vínculo com nenhuma empresa (effectiveCompanyId === null).
 *
 * Substitui a tela genérica de "Erro inesperado" causada por queries que
 * dependem de hub_company_id e quebram quando o ID é nulo.
 *
 * Padrão de cores: verde (Barão das Madeiras).
 */
export function NoCompanyAccess({
  title = "Acesso à empresa não configurado",
  description = "Sua conta ainda não está vinculada a uma empresa. Por favor, entre em contato com o administrador do sistema para liberar o seu acesso.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="flex items-center justify-center w-full h-full min-h-[60vh] p-6">
      <Card className="max-w-lg w-full border-emerald-500/30 bg-emerald-500/5">
        <CardHeader className="flex flex-row items-center gap-3">
          <div className="p-2 rounded-full bg-emerald-500/10">
            <Building2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
          </div>
          <CardTitle className="text-base font-semibold text-foreground">
            {title}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground leading-relaxed">
            {description}
          </p>
          <div className="flex items-start gap-2 p-3 rounded-md bg-muted/40 border border-border/40">
            <AlertCircle className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
            <p className="text-xs text-muted-foreground">
              Se você acredita que isto é um engano, faça logout e entre novamente.
              Se o problema persistir, contate o suporte ou o administrador do grupo.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default NoCompanyAccess;
