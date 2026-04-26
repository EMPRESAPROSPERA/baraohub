import { useState } from "react";
import { FileText, Sparkles } from "lucide-react";
import { Button } from "@/core/ui/library/button";
import { MadeirasAIFunctionsModal } from "./MadeirasAIFunctionsModal";

const PDF_HREF = "/manual-operacional-barao-das-madeiras.pdf";

export function MadeirasHelpActions() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          asChild
          variant="outline"
          className="gap-2 border-primary/40 bg-primary/5 text-primary hover:bg-primary/10 hover:text-primary"
        >
          <a
            href={PDF_HREF}
            target="_blank"
            rel="noopener noreferrer"
            download="manual-operacional-barao-das-madeiras.pdf"
          >
            <FileText className="h-4 w-4" />
            Manual de Instruções PDF
          </a>
        </Button>

        <Button
          type="button"
          onClick={() => setOpen(true)}
          className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90 shadow-md"
        >
          <Sparkles className="h-4 w-4" />
          IA de Funções
        </Button>
      </div>

      <MadeirasAIFunctionsModal open={open} onOpenChange={setOpen} />
    </>
  );
}
