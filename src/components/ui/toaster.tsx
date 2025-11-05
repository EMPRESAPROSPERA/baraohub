import { useToast } from "@/hooks/use-toast";
import { Toast, ToastClose, ToastDescription, ToastProvider, ToastTitle, ToastViewport } from "@/components/ui/toast";
import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Toaster() {
  const { toasts, toast } = useToast();

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: '✅ Copiado!',
      description: 'Conteúdo copiado para a área de transferência.',
      duration: 2000,
    });
  };

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, variant, ...props }) {
        const isDestructive = variant === 'destructive';
        const fullText = `${title || ''}\n${description || ''}`.trim();
        
        return (
          <Toast key={id} variant={variant} {...props}>
            <div className="grid gap-1 flex-1">
              {title && <ToastTitle>{title}</ToastTitle>}
              {description && (
                <ToastDescription className={isDestructive ? "whitespace-pre-wrap font-mono text-xs" : ""}>
                  {description}
                </ToastDescription>
              )}
            </div>
            {action}
            {isDestructive && fullText && (
              <Button
                size="sm"
                variant="ghost"
                className="absolute right-10 top-2 h-6 w-6 p-0 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-destructive-foreground/10"
                onClick={() => copyToClipboard(fullText)}
              >
                <Copy className="h-3.5 w-3.5" />
              </Button>
            )}
            <ToastClose />
          </Toast>
        );
      })}
      <ToastViewport />
    </ToastProvider>
  );
}
