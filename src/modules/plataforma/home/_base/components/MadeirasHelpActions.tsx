import { useState } from "react";
import { Download, FileText, Sparkles } from "lucide-react";
import { Button } from "@/core/ui/library/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/library/dialog";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { MadeirasAIFunctionsModal } from "./MadeirasAIFunctionsModal";

const PDF_HREF = "/manual-operacional-barao-das-madeiras.pdf";

export function MadeirasHelpActions() {
  const [aiOpen, setAiOpen] = useState(false);
  const [pdfOpen, setPdfOpen] = useState(false);
  const { effectiveCompanyId } = useCompanyScope();

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => setPdfOpen(true)}
          className="gap-2 border-primary/40 bg-primary/5 text-primary hover:bg-primary/10 hover:text-primary"
        >
          <FileText className="h-4 w-4" />
          Manual de Instruções PDF
        </Button>

        <Button
          type="button"
          onClick={() => setAiOpen(true)}
          className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90 shadow-md"
        >
          <Sparkles className="h-4 w-4" />
          IA de Funções
        </Button>
      </div>

      {/* Popup de visualização do PDF */}
      <Dialog open={pdfOpen} onOpenChange={setPdfOpen}>
        <DialogContent className="max-w-5xl p-0 overflow-hidden gap-0">
          <DialogHeader className="px-6 pt-5 pb-4 border-b bg-gradient-to-br from-primary/10 via-primary/5 to-transparent">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <DialogTitle className="text-lg flex items-center gap-2">
                  <FileText className="h-5 w-5 text-primary" />
                  Manual de Instruções — Barão das Madeiras
                </DialogTitle>
                <DialogDescription className="text-xs mt-1">
                  Consulte o manual operacional completo. Use o botão à direita para baixar uma cópia.
                </DialogDescription>
              </div>
              <Button asChild size="sm" className="gap-2 shrink-0">
                <a
                  href={PDF_HREF}
                  download="manual-operacional-barao-das-madeiras.pdf"
                >
                  <Download className="h-4 w-4" />
                  Baixar PDF
                </a>
              </Button>
            </div>
          </DialogHeader>

          <div className="bg-muted/30">
            <iframe
              src={`${PDF_HREF}#view=FitH`}
              title="Manual Operacional Barão das Madeiras"
              className="w-full h-[80vh] border-0"
            />
          </div>
        </DialogContent>
      </Dialog>

      <MadeirasAIFunctionsModal
        open={aiOpen}
        onOpenChange={setAiOpen}
        hubCompanyId={effectiveCompanyId ?? null}
      />
    </>
  );
}
