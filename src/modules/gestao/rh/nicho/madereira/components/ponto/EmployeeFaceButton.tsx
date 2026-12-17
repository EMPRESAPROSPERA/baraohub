import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ScanFace } from "lucide-react";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { FaceEnrollDialog } from "./FaceEnrollDialog";

export const useFaceEnrollments = (companyId?: string | null) =>
  useQuery({
    queryKey: ["rh-rostos", companyId],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase.from(TABLES.RH_FACES).select("employee_id").eq("hub_company_id", companyId);
      if (error) throw error;
      return new Set((data ?? []).map((row: { employee_id: string }) => row.employee_id));
    },
  });

/** Selo + botão de cadastro de rosto na lista de funcionários (somente Madeiras). */
export function EmployeeFaceButton({ employee, companyId }: { employee: { id: string; name: string }; companyId: string }) {
  const queryClient = useQueryClient();
  const { data: enrolledIds } = useFaceEnrollments(companyId);
  const [open, setOpen] = useState(false);
  const enrolled = !!enrolledIds?.has(employee.id);

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <ScanFace className="h-4 w-4 mr-2" />
        {enrolled ? "Refazer rosto" : "Cadastrar rosto"}
      </Button>
      <Badge variant={enrolled ? "default" : "secondary"} className="self-center">
        {enrolled ? "Rosto cadastrado" : "Sem rosto"}
      </Badge>
      <FaceEnrollDialog
        open={open}
        onOpenChange={setOpen}
        employee={employee}
        companyId={companyId}
        enrolled={enrolled}
        onDone={() => queryClient.invalidateQueries({ queryKey: ["rh-rostos", companyId] })}
      />
    </>
  );
}
