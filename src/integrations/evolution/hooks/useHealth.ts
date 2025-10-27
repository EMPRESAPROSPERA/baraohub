import { useQuery } from "@tanstack/react-query";
import { getHealth } from "../health";

export function useHealth() {
  return useQuery({
    queryKey: ["evo", "health"],
    queryFn: getHealth,
    refetchInterval: 30000, // 30s
  });
}
