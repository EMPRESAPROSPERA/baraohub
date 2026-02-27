/**
 * DetailedVerificationPanel - Painel detalhado de verificação do Core Database
 * 
 * Mostra o status completo: Tabelas, RLS, Functions, Types, Indexes, Triggers, Policies
 */

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/core/ui/library/alert";
import { Button } from "@/core/ui/library/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/core/ui/library/accordion";
import { Badge } from "@/core/ui/library/badge";
import {
  Code,
  Database,
  FileKey,
  ListOrdered,
  Shield,
  Type,
  Zap,
} from 'lucide-react';
import type { VerificationResult } from './types';

interface DetailedVerificationPanelProps {
  verification: VerificationResult | null;
}

export const DetailedVerificationPanel: React.FC<DetailedVerificationPanelProps> = ({ verification }) => {
  if (!verification) return null;

  const {
    isInstalled,
    tablesFound,
    tablesMissing,
    rlsStatus,
    functionsStatus,
    typesStatus,
    indexesStatus,
    triggersStatus,
    policiesStatus
  } = verification;

  return (
    <Accordion type="multiple" className="space-y-2">
      {/* Tabelas */}
      <AccordionItem value="tables">
        <AccordionTrigger className="text-sm">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            <span>Tabelas</span>
            <Badge variant="secondary" className="text-xs">
              {tablesFound.length}/{tablesFound.length + tablesMissing.length}
            </Badge>
          </div>
        </AccordionTrigger>
        <AccordionContent>
          <div className="space-y-1">
            {tablesFound.map((table, i) => (
              <div key={i} className="text-xs text-green-700 dark:text-green-400 font-mono">
                ✅ {table}
              </div>
            ))}
            {tablesMissing.map((table, i) => (
              <div key={i} className="text-xs text-orange-700 dark:text-orange-400 font-mono">
                ⚠️ {table}
              </div>
            ))}
          </div>
        </AccordionContent>
      </AccordionItem>

      {/* RLS Policies */}
      {rlsStatus && (
        <AccordionItem value="rls">
          <AccordionTrigger className="text-sm">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              <span>Row Level Security</span>
              <Badge variant="secondary" className="text-xs">
                {rlsStatus.rlsEnabled.length}/{rlsStatus.rlsEnabled.length + rlsStatus.rlsDisabled.length}
              </Badge>
            </div>
          </AccordionTrigger>
          <AccordionContent>
            <div className="space-y-1">
              {rlsStatus.rlsEnabled.map((table, i) => (
                <div key={i} className="text-xs text-green-700 dark:text-green-400 font-mono">
                  ✅ {table} (RLS ativado)
                </div>
              ))}
              {rlsStatus.rlsDisabled.map((table, i) => (
                <div key={i} className="text-xs text-red-700 dark:text-red-400 font-mono">
                  ❌ {table} (RLS desativado)
                </div>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>
      )}

      {/* Functions */}
      {functionsStatus && (
        <AccordionItem value="functions">
          <AccordionTrigger className="text-sm">
            <div className="flex items-center gap-2">
              <Code className="h-4 w-4" />
              <span>Functions</span>
              <Badge variant="secondary" className="text-xs">
                {functionsStatus.functionsFound.length}/{functionsStatus.functionsFound.length + functionsStatus.functionsMissing.length}
              </Badge>
            </div>
          </AccordionTrigger>
          <AccordionContent>
            <div className="space-y-1">
              {functionsStatus.functionsFound.map((fn, i) => (
                <div key={i} className="text-xs text-green-700 dark:text-green-400 font-mono">
                  ✅ {fn}
                </div>
              ))}
              {functionsStatus.functionsMissing.map((fn, i) => (
                <div key={i} className="text-xs text-orange-700 dark:text-orange-400 font-mono">
                  ⚠️ {fn}
                </div>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>
      )}

      {/* Types */}
      {typesStatus && (
        <AccordionItem value="types">
          <AccordionTrigger className="text-sm">
            <div className="flex items-center gap-2">
              <Type className="h-4 w-4" />
              <span>ENUMs & Types</span>
              <Badge variant="secondary" className="text-xs">
                {typesStatus.typesFound.length}/{typesStatus.typesFound.length + typesStatus.typesMissing.length}
              </Badge>
            </div>
          </AccordionTrigger>
          <AccordionContent>
            <div className="space-y-1">
              {typesStatus.typesFound.map((type, i) => (
                <div key={i} className="text-xs text-green-700 dark:text-green-400 font-mono">
                  ✅ {type}
                </div>
              ))}
              {typesStatus.typesMissing.map((type, i) => (
                <div key={i} className="text-xs text-orange-700 dark:text-orange-400 font-mono">
                  ⚠️ {type}
                </div>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>
      )}

      {/* Indexes */}
      {indexesStatus && (
        <AccordionItem value="indexes">
          <AccordionTrigger className="text-sm">
            <div className="flex items-center gap-2">
              <ListOrdered className="h-4 w-4" />
              <span>Indexes</span>
              <Badge variant="secondary" className="text-xs">
                {indexesStatus.indexesFound.length}/{indexesStatus.indexesFound.length + indexesStatus.indexesMissing.length}
              </Badge>
            </div>
          </AccordionTrigger>
          <AccordionContent>
            <div className="space-y-1">
              {indexesStatus.indexesFound.map((idx, i) => (
                <div key={i} className="text-xs text-green-700 dark:text-green-400 font-mono">
                  ✅ {typeof idx === 'string' ? idx : `${idx.table}.${idx.name}`}
                </div>
              ))}
              {indexesStatus.indexesMissing.map((idx, i) => (
                <div key={i} className="text-xs text-orange-700 dark:text-orange-400 font-mono">
                  ⚠️ {typeof idx === 'string' ? idx : `${idx.table}.${idx.name}`}
                </div>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>
      )}

      {/* Triggers */}
      {triggersStatus && (
        <AccordionItem value="triggers">
          <AccordionTrigger className="text-sm">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4" />
              <span>Triggers</span>
              <Badge variant="secondary" className="text-xs">
                {triggersStatus.triggersFound.length}/{triggersStatus.triggersFound.length + triggersStatus.triggersMissing.length}
              </Badge>
            </div>
          </AccordionTrigger>
          <AccordionContent>
            <div className="space-y-1">
              {triggersStatus.triggersFound.map((trg, i) => (
                <div key={i} className="text-xs text-green-700 dark:text-green-400 font-mono">
                  ✅ {typeof trg === 'string' ? trg : `${trg.table}.${trg.name}`}
                </div>
              ))}
              {triggersStatus.triggersMissing.map((trg, i) => (
                <div key={i} className="text-xs text-orange-700 dark:text-orange-400 font-mono">
                  ⚠️ {typeof trg === 'string' ? trg : `${trg.table}.${trg.name}`}
                </div>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>
      )}

      {/* Policies */}
      {policiesStatus && (
        <AccordionItem value="policies">
          <AccordionTrigger className="text-sm">
            <div className="flex items-center gap-2">
              <FileKey className="h-4 w-4" />
              <span>Policies</span>
              <Badge variant="secondary" className="text-xs">
                {policiesStatus.policiesFound.length}/{policiesStatus.policiesFound.length + policiesStatus.policiesMissing.length}
              </Badge>
            </div>
          </AccordionTrigger>
          <AccordionContent>
            <div className="space-y-1">
              {policiesStatus.policiesFound.map((pol, i) => (
                <div key={i} className="text-xs text-green-700 dark:text-green-400 font-mono">
                  ✅ {typeof pol === 'string' ? pol : `${pol.table}.${pol.policy}`}
                </div>
              ))}
              {policiesStatus.policiesMissing.map((pol, i) => (
                <div key={i} className="text-xs text-orange-700 dark:text-orange-400 font-mono">
                  ⚠️ {typeof pol === 'string' ? pol : `${pol.table}.${pol.expected}`}
                </div>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>
      )}
    </Accordion>
  );
};
