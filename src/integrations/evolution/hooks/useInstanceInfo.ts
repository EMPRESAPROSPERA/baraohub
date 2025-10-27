import { useQuery } from "@tanstack/react-query";
import { getInformation } from "../instances";

export function useInstanceInfo(instance: string, enabled = true) {
  return useQuery({
    queryKey: ["evo", "instance", instance],
    queryFn: () => getInformation(instance),
    enabled: !!instance && enabled,
  });
}
