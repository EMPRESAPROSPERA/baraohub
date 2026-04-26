/**
 * Hook de persistência da IA de Funções (Barão das Madeiras).
 * - Conversas, mensagens e feedback (👍/👎) por usuário/empresa.
 * - Não toca em base de conhecimento nem em fluxos do Móveis.
 */
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface AIConversation {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface AIMessageRow {
  id: string;
  conversation_id: string;
  role: "user" | "assistant";
  content: string;
  title: string | null;
  entry_id: string | null;
  created_at: string;
}

interface AppendMessageInput {
  role: "user" | "assistant";
  content: string;
  title?: string | null;
  entry_id?: string | null;
}

export function useMadeirasAIChat(params: {
  enabled: boolean;
  hubCompanyId: string | null | undefined;
}) {
  const { enabled, hubCompanyId } = params;
  const [userId, setUserId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<AIConversation[]>([]);
  const [loadingConversations, setLoadingConversations] = useState(false);

  // Resolve userId
  useEffect(() => {
    let alive = true;
    supabase.auth.getUser().then(({ data }) => {
      if (alive) setUserId(data.user?.id ?? null);
    });
    return () => {
      alive = false;
    };
  }, []);

  const canPersist = Boolean(enabled && userId && hubCompanyId);

  const loadConversations = useCallback(async () => {
    if (!canPersist) return;
    setLoadingConversations(true);
    const { data, error } = await supabase
      .from("madeiras_ai_conversations")
      .select("id,title,created_at,updated_at")
      .eq("user_id", userId!)
      .eq("hub_company_id", hubCompanyId!)
      .order("updated_at", { ascending: false })
      .limit(50);
    setLoadingConversations(false);
    if (!error && data) setConversations(data as AIConversation[]);
  }, [canPersist, userId, hubCompanyId]);

  useEffect(() => {
    if (canPersist) loadConversations();
  }, [canPersist, loadConversations]);

  const loadMessages = useCallback(
    async (conversationId: string): Promise<AIMessageRow[]> => {
      if (!canPersist) return [];
      const { data, error } = await supabase
        .from("madeiras_ai_messages")
        .select("id,conversation_id,role,content,title,entry_id,created_at")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true });
      if (error || !data) return [];
      return data as AIMessageRow[];
    },
    [canPersist],
  );

  const createConversation = useCallback(
    async (firstQuestion: string): Promise<string | null> => {
      if (!canPersist) return null;
      const title = firstQuestion.trim().slice(0, 60) || "Nova conversa";
      const { data, error } = await supabase
        .from("madeiras_ai_conversations")
        .insert({
          user_id: userId!,
          hub_company_id: hubCompanyId!,
          title,
        })
        .select("id,title,created_at,updated_at")
        .single();
      if (error || !data) return null;
      setConversations((prev) => [data as AIConversation, ...prev]);
      return data.id;
    },
    [canPersist, userId, hubCompanyId],
  );

  const appendMessage = useCallback(
    async (
      conversationId: string,
      msg: AppendMessageInput,
    ): Promise<string | null> => {
      if (!canPersist) return null;
      const { data, error } = await supabase
        .from("madeiras_ai_messages")
        .insert({
          conversation_id: conversationId,
          role: msg.role,
          content: msg.content,
          title: msg.title ?? null,
          entry_id: msg.entry_id ?? null,
        })
        .select("id")
        .single();
      if (error || !data) return null;
      // Atualiza ordem local da conversa
      setConversations((prev) => {
        const idx = prev.findIndex((c) => c.id === conversationId);
        if (idx < 0) return prev;
        const copy = [...prev];
        const [item] = copy.splice(idx, 1);
        return [{ ...item, updated_at: new Date().toISOString() }, ...copy];
      });
      return data.id as string;
    },
    [canPersist],
  );

  const sendFeedback = useCallback(
    async (input: {
      messageId: string;
      rating: "up" | "down";
      question: string;
      entryId?: string | null;
    }): Promise<boolean> => {
      if (!canPersist) return false;
      const { error } = await supabase
        .from("madeiras_ai_feedback")
        .upsert(
          {
            message_id: input.messageId,
            user_id: userId!,
            hub_company_id: hubCompanyId!,
            rating: input.rating,
            question: input.question,
            entry_id: input.entryId ?? null,
          },
          { onConflict: "message_id,user_id" },
        );
      return !error;
    },
    [canPersist, userId, hubCompanyId],
  );

  const deleteConversation = useCallback(
    async (conversationId: string): Promise<boolean> => {
      if (!canPersist) return false;
      const { error } = await supabase
        .from("madeiras_ai_conversations")
        .delete()
        .eq("id", conversationId);
      if (!error) {
        setConversations((prev) => prev.filter((c) => c.id !== conversationId));
      }
      return !error;
    },
    [canPersist],
  );

  return {
    userId,
    canPersist,
    conversations,
    loadingConversations,
    loadConversations,
    loadMessages,
    createConversation,
    appendMessage,
    sendFeedback,
    deleteConversation,
  };
}
