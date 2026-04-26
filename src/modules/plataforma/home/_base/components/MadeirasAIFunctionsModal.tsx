import { useEffect, useRef, useState } from "react";
import { Bot, Copy, Send, Sparkles, User } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { ScrollArea } from "@/core/ui/library/scroll-area";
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
    "Olá! Sou o assistente de funções do Barão das Madeiras. Pergunte sobre orçamentos, estoque, DOF, financeiro ou qualquer módulo do sistema. Use as sugestões abaixo para começar.",
};

export function MadeirasAIFunctionsModal({ open, onOpenChange }: Props) {
  const [messages, setMessages] = useState<Message[]>([INTRO]);
  const [input, setInput] = useState("");
  const { toast } = useToast();
  const scrollRef = useRef<HTMLDivElement>(null);

  // Reset histórico ao fechar
  useEffect(() => {
    if (!open) {
      setMessages([INTRO]);
      setInput("");
    }
  }, [open]);

  // Auto-scroll
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const ask = (question: string) => {
    const q = question.trim();
    if (!q) return;

    const userMsg: Message = {
      id: `u-${Date.now()}`,
      role: "user",
      content: q,
    };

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
            content: FALLBACK_ANSWER,
          };
    }

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setInput("");
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: "Resposta copiada", description: "Conteúdo enviado para a área de transferência." });
    } catch {
      toast({ title: "Não foi possível copiar", variant: "destructive" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-3 border-b bg-gradient-to-br from-primary/10 via-primary/5 to-transparent">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shadow-md">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <DialogTitle className="text-lg">Assistente Operacional Madeiras</DialogTitle>
              <DialogDescription className="text-xs">
                Tire dúvidas sobre como operar o Barão das Madeiras.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex flex-col h-[60vh]">
          <ScrollArea className="flex-1 px-6 py-4">
            <div ref={scrollRef} className="space-y-4">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex gap-3 ${m.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  {m.role === "assistant" && (
                    <div className="h-8 w-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center flex-shrink-0">
                      <Bot className="h-4 w-4" />
                    </div>
                  )}
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm ${
                      m.role === "user"
                        ? "bg-primary text-primary-foreground rounded-br-sm"
                        : "bg-muted/60 text-foreground rounded-bl-sm border border-border/40"
                    }`}
                  >
                    {m.title && (
                      <p className="text-xs font-bold uppercase tracking-wide text-primary mb-1.5">
                        {m.title}
                      </p>
                    )}
                    <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                    {m.role === "assistant" && m.id !== "intro" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="mt-2 h-7 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground"
                        onClick={() => copy(m.content)}
                      >
                        <Copy className="h-3 w-3" />
                        Copiar resposta
                      </Button>
                    )}
                  </div>
                  {m.role === "user" && (
                    <div className="h-8 w-8 rounded-lg bg-foreground/10 text-foreground flex items-center justify-center flex-shrink-0">
                      <User className="h-4 w-4" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </ScrollArea>

          {/* Sugestões rápidas */}
          <div className="px-6 py-2 border-t bg-muted/20">
            <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground mb-2">
              Sugestões rápidas
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => ask(s)}
                  className="text-xs px-3 py-1.5 rounded-full bg-background border border-border/60 hover:bg-primary/10 hover:border-primary/40 hover:text-primary transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
            className="px-6 py-3 border-t bg-background flex items-center gap-2"
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Pergunte algo, ex: Como criar um orçamento?"
              className="flex-1"
              autoFocus
            />
            <Button type="submit" size="icon" disabled={!input.trim()}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
