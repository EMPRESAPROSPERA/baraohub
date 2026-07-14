import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { COMPANY_IDS } from "@/core/constants/companies";

export type EntrySource = "quote_won" | "cash_entry" | "manual";

export interface GroupMission {
  id: string;
  year_month: string;
  target_madeiras: number;
  target_moveis: number;
  target_total: number;
}

export interface GroupEntry {
  id: string;
  hub_company_id: string;
  year_month: string;
  entry_date: string;
  amount: number;
  source: EntrySource;
  source_ref: string;
  description: string | null;
  created_by: string | null;
  created_at: string;
}

export interface MissaoGrupoData {
  mission: GroupMission | null;
  entries: GroupEntry[];
  totalMadeiras: number;
  totalMoveis: number;
  totalGroup: number;
  pctMadeiras: number;
  pctMoveis: number;
  pctGroup: number;
}

const DEFAULT_MISSION: Omit<GroupMission, "id"> = {
  year_month: "",
  target_madeiras: 350000,
  target_moveis: 200000,
  target_total: 550000,
};

function currentYearMonth(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
}

export function useMissaoGrupo(yearMonth?: string) {
  const ym = yearMonth || currentYearMonth();

  return useQuery<MissaoGrupoData>({
    queryKey: ["missao-grupo", ym],
    staleTime: 30_000,
    queryFn: async () => {
      const [missionRes, entriesRes] = await Promise.all([
        supabase
          .from("vw_group_missions" as any)
          .select("*")
          .eq("year_month", ym)
          .maybeSingle(),
        supabase
          .from("vw_group_entries" as any)
          .select("*")
          .eq("year_month", ym)
          .order("entry_date", { ascending: false }),
      ]);

      const mission = (missionRes.data as GroupMission | null) ?? {
        id: "default",
        ...DEFAULT_MISSION,
        year_month: ym,
      };
      const entries = (entriesRes.data as GroupEntry[] | null) ?? [];

      const totalMadeiras = entries
        .filter((e) => e.hub_company_id === COMPANY_IDS.MADEIRAS)
        .reduce((s, e) => s + Number(e.amount || 0), 0);
      const totalMoveis = entries
        .filter((e) => e.hub_company_id === COMPANY_IDS.MOVEIS)
        .reduce((s, e) => s + Number(e.amount || 0), 0);
      const totalGroup = totalMadeiras + totalMoveis;

      return {
        mission,
        entries,
        totalMadeiras,
        totalMoveis,
        totalGroup,
        pctMadeiras: mission.target_madeiras
          ? (totalMadeiras / Number(mission.target_madeiras)) * 100
          : 0,
        pctMoveis: mission.target_moveis
          ? (totalMoveis / Number(mission.target_moveis)) * 100
          : 0,
        pctGroup: mission.target_total
          ? (totalGroup / Number(mission.target_total)) * 100
          : 0,
      };
    },
  });
}

export interface CreateManualEntryInput {
  hub_company_id: string;
  amount: number;
  description: string;
  entry_date: string; // yyyy-mm-dd
}

export function useCreateManualEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateManualEntryInput) => {
      const { data: userData } = await supabase.auth.getUser();
      const uid = userData.user?.id;
      if (!uid) throw new Error("Usuário não autenticado");

      const yearMonth = `${input.entry_date.slice(0, 7)}-01`;
      const sourceRef = `manual:${crypto.randomUUID()}`;

      const { error } = await supabase
        .schema("mod_group_goals" as any)
        .from("entries")
        .insert({
          hub_company_id: input.hub_company_id,
          year_month: yearMonth,
          entry_date: input.entry_date,
          amount: input.amount,
          source: "manual",
          source_ref: sourceRef,
          description: input.description,
          created_by: uid,
        } as any);
      if (error) throw error;
    },
    onSuccess: (_data, vars) => {
      const ym = `${vars.entry_date.slice(0, 7)}-01`;
      qc.invalidateQueries({ queryKey: ["missao-grupo", ym] });
    },
  });
}

export function useDeleteManualEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .schema("mod_group_goals" as any)
        .from("entries")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["missao-grupo"] });
    },
  });
}

export const formatBRL = (v: number) =>
  (Number.isFinite(v) ? v : 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  });

export const monthLabel = (ym: string) => {
  if (!/^\d{4}-\d{2}(?:-\d{2})?$/.test(ym)) return "Mês atual";

  const normalized = ym.length === 7 ? `${ym}-01` : ym;
  const d = new Date(`${normalized}T00:00:00`);
  if (Number.isNaN(d.getTime())) return "Mês atual";

  return d.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
};
