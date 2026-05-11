import { useState } from "react";
import { Download, FileText, Sparkles, HelpCircle } from "lucide-react";
import { Button } from "@/core/ui/library/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/library/dialog";
import { MoveisAIFunctionsModal } from "./MoveisAIFunctionsModal";
import { ManualMarkdownViewer } from "./ManualMarkdownViewer";
import { MANUAL_MOVEIS_CONTENT } from "../data/manualContent";

const PDF_HREF = "/manual-operacional-barao-dos-moveis.pdf";

export function MoveisHelpActions() {
  const [aiOpen, setAiOpen] = useState(false);
  const [pdfOpen, setPdfOpen] = useState(false);

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => setPdfOpen(true)}
          className="gap-2 border-blue-600/40 bg-blue-600/5 text-blue-700 dark:text-blue-300 hover:bg-blue-600/10 hover:text-blue-700 dark:hover:text-blue-200"
        >
          <FileText className="h-4 w-4" />
          Manual de Instruções PDF
        </Button>

        <Button
          type="button"
          onClick={() => setAiOpen(true)}
          className="gap-2 bg-blue-600 text-white hover:bg-blue-700 shadow-md"
        >
          <Sparkles className="h-4 w-4" />
          IA de Funções
        </Button>
      </div>

      {/* Popup PDF */}
      <Dialog open={pdfOpen} onOpenChange={setPdfOpen}>
        <DialogContent className="max-w-5xl p-0 overflow-hidden gap-0 h-[90vh]">
          <DialogHeader className="px-6 pt-5 pb-4 border-b bg-gradient-to-br from-blue-600/10 via-blue-500/5 to-transparent">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <DialogTitle className="text-lg flex items-center gap-2">
                  <FileText className="h-5 w-5 text-blue-600" />
                  Manual de Instruções — Barão dos Móveis
                </DialogTitle>
                <DialogDescription className="text-xs mt-1">
                  Consulte o manual operacional atualizado. Esta versão digital reflete os fluxos validados mais recentes.
                </DialogDescription>
              </div>
              <div className="flex gap-2">
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="gap-2 shrink-0 border-blue-200"
                >
                  <a
                    href={PDF_HREF}
                    download="manual-operacional-barao-dos-moveis-antigo.pdf"
                  >
                    <Download className="h-4 w-4" />
                    Baixar PDF (Legado)
                  </a>
                </Button>
              </div>
            </div>
          </DialogHeader>

          <div className="flex-1 overflow-hidden">
            <ManualMarkdownViewer content={MANUAL_MOVEIS_CONTENT} />
          </div>
        </DialogContent>
      </Dialog>

      <MoveisAIFunctionsModal open={aiOpen} onOpenChange={setAiOpen} />
    </>
  );
}
