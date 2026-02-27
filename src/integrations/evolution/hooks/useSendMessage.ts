import { useMutation } from "@tanstack/react-query";
import { sendMedia, sendText } from "../messages";
import { queryClient } from "@/app/queryClient";

export function useSendMessage() {
  return useMutation({
    mutationFn: sendText,
    onSuccess: (res, vars) => {
      // Invalida mensagens da instância para atualizar a UI
      queryClient.invalidateQueries({ queryKey: ["evo", "messages", vars.instance] });
    },
  });
}

export function useSendMediaMessage() {
  return useMutation({
    mutationFn: sendMedia,
    onSuccess: (res, vars) => {
      // Invalida mensagens da instância para atualizar a UI
      queryClient.invalidateQueries({ queryKey: ["evo", "messages", vars.instance] });
    },
  });
}
