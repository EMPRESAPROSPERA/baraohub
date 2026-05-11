import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { Button } from "@/core/ui/library/button";
import { Download, Printer } from "lucide-react";
import { useReactToPrint } from "react-to-print";
import { useRef } from "react";

interface Props {
  content: string;
}

export function ManualMarkdownViewer({ content }: Props) {
  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = useReactToPrint({
    content: () => printRef.current,
    documentTitle: 'Manual Operacional - Barão dos Móveis',
  });

  return (
    <div className="flex flex-col h-full bg-white dark:bg-neutral-900">
      <div className="flex items-center justify-end gap-2 p-2 border-b bg-muted/30">
        <Button
          variant="outline"
          size="sm"
          onClick={handlePrint}
          className="gap-2"
        >
          <Printer className="h-4 w-4" />
          Imprimir / Salvar PDF
        </Button>
      </div>
      <div className="flex-1 overflow-y-auto p-6 sm:p-10">
        <div 
          ref={printRef}
          className="prose prose-blue dark:prose-invert max-w-none prose-headings:font-bold prose-h1:text-3xl prose-h2:text-2xl prose-h3:text-xl prose-p:text-base prose-li:text-base print:p-8"
        >
          <ReactMarkdown 
            remarkPlugins={[remarkGfm]} 
            rehypePlugins={[rehypeRaw]}
          >
            {content}
          </ReactMarkdown>
        </div>
      </div>
    </div>
  );
}
