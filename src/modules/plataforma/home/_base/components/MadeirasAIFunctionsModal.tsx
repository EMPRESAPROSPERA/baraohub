import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bot,
  Copy,
  History,
  MessageSquarePlus,
  RotateCcw,
  Send,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  User,
  X,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { useToast } from "@/core/ui/library/use-toast";
import {
  FALLBACK_ANSWER,
  KnowledgeEntry,
  OFF_TOPIC_ANSWER,
  QUICK_SUGGESTIONS,
  TOO_SHORT_ANSWER,
  classifyQuery,
  findAnswer,
  knowledge,
  searchKnowledge,
} from "../data/madeirasHelpKnowledge";
import {
  AIMessageRow,
  useMadeirasAIChat,
} from "../hooks/useMadeirasAIChat";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  hubCompanyId?: string | null;
}

interface UIMessage {
  id: string; // id local OU id persistido
  dbId?: string; // id do banco quando persistido
  role: "user" | "assistant";
  content: string;
  title?: string | null;
  entryId?: string | null;
  /** sugestões clicáveis (somente assistente) */
  suggestions?: { id: string; title: string }[];
  /** pergunta original do usuário associada (para feedback) */
  question?: string;
}

const INTRO: UIMessage = {
  id: "intro",
  role: "assistant",
  title: "Assistente Operacional Madeiras",
  content:
    "Olá! Sou o assistente de funções do Barão das Madeiras. Pergunte sobre orçamentos, estoque, DOF, financeiro, produção, RH ou qualquer módulo do sistema. Use as sugestões abaixo para começar rapidamente.",
};

const PLACEHOLDERS = [
  "Como criar um orçamento?",
  "Como cadastrar um lote DOF?",
  "Como lançar uma despesa?",
];

function RichContent({ text }: { text: string }) {
  const blocks = useMemo(() => {
    const lines = text.split("\n");
    type Block =
      | { type: "p"; text: string }
      | { type: "ol"; items: string[] }
      | { type: "ul"; items: string[] }
      | { type: "spacer" };
    const out: Block[] = [];
    let buf: Block | null = null;
    const flush = () => {
      if (buf) out.push(buf);
      buf = null;
    };
    for (const raw of lines) {
      const line = raw.trimEnd();
      if (!line.trim()) {
        flush();
        out.push({ type: "spacer" });
        continue;
      }
      const ol = line.match(/^\s*(\d+)\.\s+(.*)$/);
      const ul = line.match(/^\s*[•\-]\s+(.*)$/);
      if (ol) {
        if (!buf || buf.type !== "ol") {
          flush();
          buf = { type: "ol", items: [] };
        }
        buf.items.push(ol[2]);
      } else if (ul) {
        if (!buf || buf.type !== "ul") {
          flush();
          buf = { type: "ul", items: [] };
        }
        buf.items.push(ul[1]);
      } else {
        flush();
        out.push({ type: "p", text: line });
      }
    }
    flush();
    return out;
  }, [text]);

  return (
    <div className="space-y-2 text-[14.5px] leading-7">
      {blocks.map((b, i) => {
        if (b.type === "spacer") return <div key={i} className="h-1" />;
        if (b.type === "p") return <p key={i}>{b.text}</p>;
        if (b.type === "ol")
          return (
            <ol
              key={i}
              className="list-decimal pl-5 space-y-1 marker:text-primary marker:font-semibold"
            >
              {b.items.map((it, j) => (
                <li key={j}>{it}</li>
              ))}
            </ol>
          );
        return (
          <ul key={i} className="list-disc pl-5 space-y-1 marker:text-primary">
            {b.items.map((it, j) => (
              <li key={j}>{it}</li>
            ))}
          </ul>
        );
      })}
    </div>
  );
}

function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    const today = new Date();
    const diffDays = Math.floor((today.getTime() - d.getTime()) / 86400000);
    if (diffDays === 0)
      return d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    if (diffDays === 1) return "Ontem";
    if (diffDays < 7) return `${diffDays} dias atrás`;
    return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
  } catch {
    return "";
  }
}

export function MadeirasAIFunctionsModal({ open, onOpenChange, hubCompanyId }: Props) {
  const [messages, setMessages] = useState<UIMessage[]>([INTRO]);
  const [input, setInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [placeholderIdx, setPlaceholderIdx] = useState(0);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [feedbackMap, setFeedbackMap] = useState<Record<string, "up" | "down">>({});
  const [historyOpen, setHistoryOpen] = useState(false);
  const { toast } = useToast();
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const chat = useMadeirasAIChat({ enabled: open, hubCompanyId });

  // Reset ao fechar
  useEffect(() => {
    if (!open) {
      setMessages([INTRO]);
      setInput("");
      setIsThinking(false);
      setConversationId(null);
      setFeedbackMap({});
      setHistoryOpen(false);
    }
  }, [open]);

  // Placeholder rotativo
  useEffect(() => {
    if (!open) return;
    const t = setInterval(() => {
      setPlaceholderIdx((i) => (i + 1) % PLACEHOLDERS.length);
    }, 3500);
    return () => clearInterval(t);
  }, [open]);

  // Auto-scroll
  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      requestAnimationFrame(() => {
        el.scrollTop = el.scrollHeight;
      });
    }
  }, [messages, isThinking]);

  const buildAssistantResponse = (q: string): UIMessage => {
    const classification = classifyQuery(q);
    const baseId = `a-${Date.now()}`;

    if (classification.kind === "empty") {
      return {
        id: baseId,
        role: "assistant",
        title: "Reformule a pergunta",
        content: TOO_SHORT_ANSWER,
        question: q,
      };
    }
    if (classification.kind === "off_topic") {
      return {
        id: baseId,
        role: "assistant",
        title: "Fora do escopo",
        content: OFF_TOPIC_ANSWER,
        question: q,
      };
    }

    const result = findAnswer(q);
    if (result) {
      return {
        id: baseId,
        role: "assistant",
        title: result.entry.title,
        content: result.entry.answer,
        entryId: result.entry.id,
        question: q,
      };
    }

    // Sem match exato — busca permissiva
    const suggestions = searchKnowledge(q, 3);
    if (suggestions.length > 0) {
      return {
        id: baseId,
        role: "assistant",
        title: "Não achei correspondência exata",
        content:
          "Talvez você queira saber sobre uma destas funções. Clique para ver o passo a passo:",
        suggestions: suggestions.map((s) => ({ id: s.id, title: s.title })),
        question: q,
      };
    }

    return {
      id: baseId,
      role: "assistant",
      title: "Não encontrei",
      content: FALLBACK_ANSWER,
      question: q,
    };
  };

  const persist = async (
    userMsg: UIMessage,
    assistantMsg: UIMessage,
  ): Promise<{ userDbId?: string; assistantDbId?: string }> => {
    if (!chat.canPersist) return {};
    let convId = conversationId;
    if (!convId) {
      convId = await chat.createConversation(userMsg.content);
      if (convId) setConversationId(convId);
    }
    if (!convId) return {};
    const userDbId = await chat.appendMessage(convId, {
      role: "user",
      content: userMsg.content,
    });
    const assistantDbId = await chat.appendMessage(convId, {
      role: "assistant",
      content: assistantMsg.content,
      title: assistantMsg.title ?? null,
      entry_id: assistantMsg.entryId ?? null,
    });
    return {
      userDbId: userDbId ?? undefined,
      assistantDbId: assistantDbId ?? undefined,
    };
  };

  const ask = (question: string) => {
    const q = question.trim();
    if (!q || isThinking) return;

    const userMsg: UIMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: q,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsThinking(true);

    window.setTimeout(async () => {
      const assistantMsg = buildAssistantResponse(q);
      setMessages((prev) => [...prev, assistantMsg]);
      setIsThinking(false);
      requestAnimationFrame(() => inputRef.current?.focus());

      // Persistência (não bloqueia UI)
      const { userDbId, assistantDbId } = await persist(userMsg, assistantMsg);
      if (userDbId || assistantDbId) {
        setMessages((prev) =>
          prev.map((m) => {
            if (m.id === userMsg.id && userDbId) return { ...m, dbId: userDbId };
            if (m.id === assistantMsg.id && assistantDbId)
              return { ...m, dbId: assistantDbId };
            return m;
          }),
        );
      }
    }, 280);
  };

  const askFromSuggestion = (entryId: string) => {
    const entry = knowledge.find((e) => e.id === entryId);
    if (!entry) return;
    // Dispara como se o usuário tivesse perguntado o título da entrada
    ask(entry.title);
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: "Resposta copiada" });
    } catch {
      toast({ title: "Não foi possível copiar", variant: "destructive" });
    }
  };

  const newConversation = () => {
    setMessages([INTRO]);
    setInput("");
    setIsThinking(false);
    setConversationId(null);
    setFeedbackMap({});
    setHistoryOpen(false);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const openConversation = async (id: string) => {
    setHistoryOpen(false);
    const rows = await chat.loadMessages(id);
    if (!rows.length) {
      setMessages([INTRO]);
      setConversationId(id);
      return;
    }
    const ui: UIMessage[] = rows.map((r: AIMessageRow) => ({
      id: r.id,
      dbId: r.id,
      role: r.role,
      content: r.content,
      title: r.title,
      entryId: r.entry_id,
    }));
    setMessages(ui);
    setConversationId(id);
    setFeedbackMap({});
  };

  const handleDeleteConversation = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const ok = await chat.deleteConversation(id);
    if (ok) {
      toast({ title: "Conversa removida" });
      if (id === conversationId) newConversation();
    }
  };

  const handleFeedback = async (m: UIMessage, rating: "up" | "down") => {
    if (!m.dbId || !m.question) {
      toast({
        title: "Feedback indisponível",
        description: "Esta conversa não foi salva. Faça login para registrar.",
      });
      return;
    }
    setFeedbackMap((prev) => ({ ...prev, [m.id]: rating }));
    const ok = await chat.sendFeedback({
      messageId: m.dbId,
      rating,
      question: m.question,
      entryId: m.entryId ?? null,
    });
    if (ok) {
      toast({
        title: rating === "up" ? "Obrigado pelo feedback!" : "Vamos melhorar",
        description:
          rating === "up"
            ? "Vamos manter este conteúdo."
            : "Sua avaliação ajuda a melhorar as respostas.",
      });
    } else {
      // reverte
      setFeedbackMap((prev) => {
        const c = { ...prev };
        delete c[m.id];
        return c;
      });
      toast({ title: "Não foi possível registrar", variant: "destructive" });
    }
  };

  const showSuggestionsPanel =
    messages.length === 1 && messages[0].id === "intro" && !isThinking;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl p-0 overflow-hidden gap-0">
        <DialogHeader className="px-4 sm:px-6 pt-5 pb-4 border-b bg-gradient-to-br from-primary/15 via-primary/5 to-transparent">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shadow-md shrink-0">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <DialogTitle className="text-base sm:text-lg truncate">
                  Assistente Operacional Madeiras
                </DialogTitle>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/15 text-primary border border-primary/30">
                  Madeiras
                </span>
              </div>
              <DialogDescription className="text-xs mt-0.5">
                Tire dúvidas sobre como operar o Barão das Madeiras.
              </DialogDescription>
            </div>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setHistoryOpen((v) => !v)}
                className="gap-1.5 text-xs lg:hidden"
                title="Histórico"
              >
                <History className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={newConversation}
                className="gap-1.5 text-xs"
                title="Nova conversa"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Nova</span>
              </Button>
            </div>
          </div>
        </DialogHeader>

        <div className="flex h-[78vh] max-h-[80vh]">
          {/* Aside histórico — desktop sempre visível, mobile via toggle */}
          <aside
            className={`${historyOpen ? "flex" : "hidden"} lg:flex absolute lg:relative inset-0 lg:inset-auto z-20 lg:z-auto bg-background lg:bg-muted/20 w-full lg:w-64 flex-col border-r`}
          >
            <div className="flex items-center justify-between px-3 py-2 border-b">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Conversas
              </p>
              <div className="flex items-center gap-1">
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 px-2 text-xs gap-1"
                  onClick={newConversation}
                  title="Nova conversa"
                >
                  <MessageSquarePlus className="h-3.5 w-3.5" />
                  Nova
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 w-7 p-0 lg:hidden"
                  onClick={() => setHistoryOpen(false)}
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {!chat.canPersist && (
                <p className="text-[11px] text-muted-foreground px-2 py-3 leading-relaxed">
                  Faça login e selecione a empresa Barão das Madeiras para salvar
                  suas conversas.
                </p>
              )}
              {chat.canPersist && chat.conversations.length === 0 && (
                <p className="text-[11px] text-muted-foreground px-2 py-3">
                  Nenhuma conversa ainda. Faça uma pergunta para começar.
                </p>
              )}
              {chat.conversations.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => openConversation(c.id)}
                  className={`w-full text-left px-2.5 py-2 rounded-lg text-xs transition-colors group flex items-start gap-2 ${
                    c.id === conversationId
                      ? "bg-primary/15 text-primary"
                      : "hover:bg-muted"
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <p className="truncate font-medium">{c.title}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {formatDate(c.updated_at)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteConversation(c.id, e)}
                    className="opacity-0 group-hover:opacity-100 hover:text-destructive transition-opacity p-1"
                    title="Excluir"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </button>
              ))}
            </div>
          </aside>

          {/* Main */}
          <div className="flex-1 flex flex-col min-w-0">
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-4"
            >
              {messages.map((m) => {
                const fb = feedbackMap[m.id];
                const canFeedback =
                  m.role === "assistant" &&
                  m.id !== "intro" &&
                  Boolean(m.dbId) &&
                  Boolean(m.question);
                return (
                  <div
                    key={m.id}
                    className={`flex gap-3 ${m.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    {m.role === "assistant" && (
                      <div className="h-9 w-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center flex-shrink-0 shadow-sm">
                        <Bot className="h-4 w-4" />
                      </div>
                    )}
                    <div
                      className={`max-w-[88%] rounded-2xl px-4 py-3 ${
                        m.role === "user"
                          ? "bg-primary text-primary-foreground rounded-br-sm shadow-sm"
                          : "bg-muted/50 text-foreground rounded-bl-sm border border-border/50"
                      }`}
                    >
                      {m.title && m.role === "assistant" && (
                        <p className="text-[11px] font-bold uppercase tracking-wider text-primary mb-2 pb-2 border-b border-primary/15">
                          {m.title}
                        </p>
                      )}
                      {m.role === "assistant" ? (
                        <RichContent text={m.content} />
                      ) : (
                        <p className="text-[14.5px] leading-7 whitespace-pre-wrap">
                          {m.content}
                        </p>
                      )}

                      {/* Sugestões clicáveis */}
                      {m.suggestions && m.suggestions.length > 0 && (
                        <div className="mt-3 space-y-1.5">
                          {m.suggestions.map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => askFromSuggestion(s.id)}
                              className="w-full text-left text-sm px-3 py-2 rounded-lg bg-background border border-border hover:border-primary/50 hover:bg-primary/5 transition-all flex items-center gap-2"
                            >
                              <Sparkles className="h-3.5 w-3.5 text-primary shrink-0" />
                              <span className="truncate">{s.title}</span>
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Ações da resposta */}
                      {m.role === "assistant" && m.id !== "intro" && (
                        <div className="mt-2 flex items-center gap-1 flex-wrap">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground"
                            onClick={() => copy(m.content)}
                          >
                            <Copy className="h-3 w-3" />
                            Copiar
                          </Button>
                          {canFeedback && (
                            <>
                              <div className="h-4 w-px bg-border mx-1" />
                              <button
                                type="button"
                                onClick={() => handleFeedback(m, "up")}
                                className={`h-7 px-2 text-xs rounded-md flex items-center gap-1 transition-colors ${
                                  fb === "up"
                                    ? "bg-primary/15 text-primary"
                                    : "text-muted-foreground hover:text-primary hover:bg-primary/5"
                                }`}
                                title="Resposta útil"
                              >
                                <ThumbsUp className="h-3 w-3" />
                                Útil
                              </button>
                              <button
                                type="button"
                                onClick={() => handleFeedback(m, "down")}
                                className={`h-7 px-2 text-xs rounded-md flex items-center gap-1 transition-colors ${
                                  fb === "down"
                                    ? "bg-destructive/15 text-destructive"
                                    : "text-muted-foreground hover:text-destructive hover:bg-destructive/5"
                                }`}
                                title="Melhorar resposta"
                              >
                                <ThumbsDown className="h-3 w-3" />
                                Melhorar
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                    {m.role === "user" && (
                      <div className="h-9 w-9 rounded-xl bg-foreground/10 text-foreground flex items-center justify-center flex-shrink-0">
                        <User className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                );
              })}

              {isThinking && (
                <div className="flex gap-3 justify-start">
                  <div className="h-9 w-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center flex-shrink-0">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div className="bg-muted/50 border border-border/50 rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 rounded-full bg-primary/70 animate-bounce"
                      style={{ animationDelay: "0ms" }}
                    />
                    <span
                      className="h-2 w-2 rounded-full bg-primary/70 animate-bounce"
                      style={{ animationDelay: "120ms" }}
                    />
                    <span
                      className="h-2 w-2 rounded-full bg-primary/70 animate-bounce"
                      style={{ animationDelay: "240ms" }}
                    />
                  </div>
                </div>
              )}

              {showSuggestionsPanel && (
                <div className="pt-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-3 px-1">
                    Comece por uma dessas perguntas
                  </p>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {QUICK_SUGGESTIONS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => ask(s)}
                        className="group text-left text-sm px-4 py-3 rounded-xl bg-background border border-border hover:border-primary/50 hover:bg-primary/5 hover:shadow-sm transition-all flex items-center gap-2"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-primary opacity-60 group-hover:opacity-100 shrink-0" />
                        <span className="truncate">{s}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Chips compactos após primeira interação */}
            {!showSuggestionsPanel && (
              <div className="px-4 sm:px-6 py-2 border-t bg-muted/20">
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {QUICK_SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => ask(s)}
                      disabled={isThinking}
                      className="text-xs px-3 py-1.5 rounded-full bg-background border border-border/60 hover:bg-primary/10 hover:border-primary/40 hover:text-primary transition-colors whitespace-nowrap disabled:opacity-50"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                ask(input);
              }}
              className="px-4 sm:px-6 py-3 border-t bg-background flex items-center gap-2"
            >
              <Input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={PLACEHOLDERS[placeholderIdx]}
                className="flex-1"
                autoFocus
                disabled={isThinking}
              />
              <Button type="submit" size="icon" disabled={!input.trim() || isThinking}>
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
