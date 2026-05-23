import { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { Button } from '@/core/ui/library/button';

interface SqlViewerProps {
  sql: string;
  title?: string;
}

/**
 * SqlViewer — exibe SQL PostgreSQL puro, blindado contra tradução automática
 * do navegador (Google Translate, Edge Translate, etc.), com botão de cópia.
 *
 * Atributos de proteção:
 * - translate="no"            (HTML5 padrão)
 * - className="notranslate"   (Google Translate)
 * - lang="en"                 (evita detecção de idioma pt-BR)
 * - data-no-translation       (Microsoft Edge)
 */
export function SqlViewer({ sql, title }: SqlViewerProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(sql);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
      const ta = document.createElement('textarea');
      ta.value = sql;
      ta.setAttribute('translate', 'no');
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className="rounded-lg border bg-muted/30 overflow-hidden"
      translate="no"
      lang="en"
      data-no-translation
    >
      <div className="flex items-center justify-between px-4 py-2 border-b bg-muted/50">
        <span
          className="text-xs font-mono text-muted-foreground notranslate"
          translate="no"
          lang="en"
        >
          {title ?? 'PostgreSQL'}
        </span>
        <Button
          size="sm"
          variant="ghost"
          onClick={handleCopy}
          className="h-7 gap-1.5 text-xs"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5" />
              <span translate="no" lang="en">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span translate="no" lang="en">Copy</span>
            </>
          )}
        </Button>
      </div>
      <pre
        className="notranslate p-4 text-xs font-mono leading-relaxed overflow-x-auto whitespace-pre"
        translate="no"
        lang="en"
        data-no-translation
        style={{ tabSize: 2 }}
      >
        <code translate="no" lang="en" className="notranslate">
          {sql}
        </code>
      </pre>
    </div>
  );
}

export default SqlViewer;
