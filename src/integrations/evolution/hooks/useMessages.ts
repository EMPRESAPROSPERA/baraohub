import { useQuery } from "@tanstack/react-query";
import { fetchMessages } from "../messages";

export function useMessages(
  instance: string, 
  params: {
    where: {
      key: {
        remoteJid: string;
      };
    };
    limit?: number;
  },
  enabled = true
) {
  return useQuery({
    queryKey: ["evo", "messages", instance, params],
    queryFn: () => fetchMessages(instance, params),
    enabled: !!instance && enabled,
    placeholderData: (previousData) => previousData,
    select: (d) => d.messages, // Devolve só o que interessa
  });
}
