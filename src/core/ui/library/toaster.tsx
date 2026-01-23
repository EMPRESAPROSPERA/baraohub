import { useToast } from "@/core/ui/hooks/useToast"
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/core/ui/library/toast"

export function Toaster() {
  const { toasts } = useToast()

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, ...props }) {
        return (
          <Toast key={id} {...props} className="group pr-8">
            <div className="grid gap-1">
              {title && <ToastTitle>{title}</ToastTitle>}
              {description && (
                <div className="flex items-start gap-2">
                   <ToastDescription className="flex-1">{description}</ToastDescription>
                </div>
              )}
            </div>
            {action}
            <ToastClose />
            {/* Copy Button for Errors */}
            {(props.variant === "destructive" || description) && (
                <button
                    onClick={() => {
                        const text = `${title ? title + ': ' : ''}${description}`;
                        navigator.clipboard.writeText(text);
                    }}
                    className="absolute right-8 top-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-white/20 rounded text-foreground/50 hover:text-foreground"
                    title="Copiar erro"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-copy"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
                </button>
            )}
          </Toast>
        )
      })}
      <ToastViewport />
    </ToastProvider>
  )
}
