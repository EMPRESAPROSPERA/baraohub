import { useEffect, useMemo, useRef, useState } from "react";
import { Bot, Copy, RotateCcw, Send, Sparkles, User } from "lucide-react";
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
  OFF_TOPIC_ANSWER,
  QUICK_SUGGESTIONS,
  TOO_SHORT_ANSWER,
  classifyQuery,
  findAnswer,
} from "../data/madeirasHelpKnowledge";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  title?: string;
}

const INTRO: Message = {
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

/**
 * Renderiza o conteúdo da resposta convertendo:
 *  - linhas que começam com "1." "2." em <ol>
 *  - linhas que começam com "•" ou "-" em <ul>
 *  - demais linhas em <p>
 */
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
            <ol key={i} className="list-decimal pl-5 space-y-1 marker:text-primary marker:font-semibold">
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

export function MadeirasAIFunctionsModal({ open, onOpenChange }: Props) {
  const [messages, setMessages] = useState<Message[]>([INTRO]);
  const [input, setInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [placeholderIdx, setPlaceholderIdx] = useState(0);
  const { toast } = useToast();
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Reset histórico ao fechar
  useEffect(() => {
    if (!open) {
      setMessages([INTRO]);
      setInput("");
      setIsThinking(false);
    }
  }, [open]);

  // Rotaciona placeholder
  useEffect(() => {
    if (!open) return;
    const t = setInterval(() => {
      setPlaceholderIdx((i) => (i + 1) % PLACEHOLDERS.length);
    }, 3500);
    return () => clearInterval(t);
  }, [open]);

  // Auto-scroll real (div nativo)
  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      requestAnimationFrame(() => {
        el.scrollTop = el.scrollHeight;
      });
    }
  }, [messages, isThinking]);

  const ask = (question: string) => {
    const q = question.trim();
    if (!q || isThinking) return;

    const userMsg: Message = {
      id: `u-${Date.now()}`,
      role: "user",
      content: q,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsThinking(true);

    // Pequeno delay para feedback visual de "processando"
    window.setTimeout(() => {
      const classification = classifyQuery(q);
      let assistantMsg: Message;

      if (classification.kind === "empty") {
        assistantMsg = {
          id: `a-${Date.now()}`,
          role: "assistant",
          title: "Reformule a pergunta",
          content: TOO_SHORT_ANSWER,
        };
      } else if (classification.kind === "off_topic") {
        assistantMsg = {
          id: `a-${Date.now()}`,
          role: "assistant",
          title: "Fora do escopo",
          content: OFF_TOPIC_ANSWER,
        };
      } else {
        const result = findAnswer(q);
        assistantMsg = result
          ? {
              id: `a-${Date.now()}`,
              role: "assistant",
              title: result.entry.title,
              content: result.entry.answer,
            }
          : {
              id: `a-${Date.now()}`,
              role: "assistant",
              title: "Não encontrei",
              content: FALLBACK_ANSWER,
            };
      }

      setMessages((prev) => [...prev, assistantMsg]);
      setIsThinking(false);
      requestAnimationFrame(() => inputRef.current?.focus());
    }, 280);
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: "Resposta copiada" });
    } catch {
      toast({ title: "Não foi possível copiar", variant: "destructive" });
    }
  };

  const reset = () => {
    setMessages([INTRO]);
    setInput("");
    setIsThinking(false);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const showSuggestionsPanel = messages.length === 1 && !isThinking;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl p-0 overflow-hidden gap-0">
        <DialogHeader className="px-6 pt-5 pb-4 border-b bg-gradient-to-br from-primary/15 via-primary/5 to-transparent">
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
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={reset}
              className="hidden sm:inline-flex gap-1.5 text-xs"
              title="Nova conversa"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Nova
            </Button>
          </div>
        </DialogHeader>

        <div className="flex flex-col h-[78vh] max-h-[80vh]">
          {/* Histórico — div nativa rolável (auto-scroll funciona aqui) */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-4"
          >
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex gap-3 ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {m.role === "assistant" && (
                  <div className="h-9 w-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center flex-shrink-0 shadow-sm">
                    <Bot className="h-4.5 w-4.5" />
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
                    <p className="text-[14.5px] leading-7 whitespace-pre-wrap">{m.content}</p>
                  )}
                  {m.role === "assistant" && m.id !== "intro" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="mt-2 h-7 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground"
                      onClick={() => copy(m.content)}
                    >
                      <Copy className="h-3 w-3" />
                      Copiar
                    </Button>
                  )}
                </div>
                {m.role === "user" && (
                  <div className="h-9 w-9 rounded-xl bg-foreground/10 text-foreground flex items-center justify-center flex-shrink-0">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            ))}

            {isThinking && (
              <div className="flex gap-3 justify-start">
                <div className="h-9 w-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center flex-shrink-0">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="bg-muted/50 border border-border/50 rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-primary/70 animate-bounce" style={{ animationDelay: "0ms" }} />
                  <span className="h-2 w-2 rounded-full bg-primary/70 animate-bounce" style={{ animationDelay: "120ms" }} />
                  <span className="h-2 w-2 rounded-full bg-primary/70 animate-bounce" style={{ animationDelay: "240ms" }} />
                </div>
              </div>
            )}

            {/* Painel grande de sugestões — só na intro */}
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

          {/* Chips compactos — sempre visíveis após primeira interação */}
          {!showSuggestionsPanel && (
            <div className="px-4 sm:px-6 py-2 border-t bg-muted/20">
              <div className="flex gap-1.5 overflow-x-auto scrollbar-thin pb-1">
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

          {/* Input */}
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
      </DialogContent>
    </Dialog>
  );
}
