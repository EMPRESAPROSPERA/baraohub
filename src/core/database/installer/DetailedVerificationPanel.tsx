/**
 * Painel de Verificação Detalhada
 * 
 * Exibe resultados completos da verificação:
 * - RLS e Policies
 * - Índices
 * - Triggers
 * - Funções
 * - Types/ENUMs
 * - Grants
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Shield, Database, Zap, Code, FileType, Key, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { ModuleVerificationResult } from './useModuleInstallation';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/core/ui/library/accordion";

interface DetailedVerificationPanelProps {
  verification: ModuleVerificationResult;
}

export const DetailedVerificationPanel: React.FC<DetailedVerificationPanelProps> = ({ verification }) => {
  const {
    rlsStatus,
    indexesStatus,
    triggersStatus,
    functionsStatus,
    typesStatus,
    grantsStatus
  } = verification;

  // Se não tem verificação detalhada, não renderizar
  const hasDetailedVerification = (
    rlsStatus || indexesStatus || triggersStatus || 
    functionsStatus || typesStatus || grantsStatus
  );

  if (!hasDetailedVerification) {
    return null;
  }

  return (
    <Card className="border-border/60 dark:border-border/40 bg-card dark:bg-card/50">
      <CardHeader>
        <CardTitle className="text-base text-foreground dark:text-foreground flex items-center gap-2">
          <Database className="h-4 w-4 text-primary" />
          Verificação Detalhada
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Accordion type="multiple" className="w-full">
          
          {/* RLS e Policies */}
          {rlsStatus && (
            <AccordionItem value="rls">
              <AccordionTrigger className="text-sm">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4" />
                  <span>RLS e Policies</span>
                  {rlsStatus.tablesWithoutRLS.length === 0 && rlsStatus.policiesMissing.length === 0 ? (
                    <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-500" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-orange-600 dark:text-orange-500" />
                  )}
                </div>
              </AccordionTrigger>
              <AccordionContent className="space-y-3">
                {/* RLS Status */}
                <div>
                  <div className="text-xs font-medium text-muted-foreground mb-2">Row Level Security</div>
                  <div className="flex flex-wrap gap-2">
                    {rlsStatus.tablesWithRLS.map(table => (
                      <Badge key={table} variant="outline" className="text-xs border-green-600 dark:border-green-700 text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-950/30">
                        ✅ {table}
                      </Badge>
                    ))}
                    {rlsStatus.tablesWithoutRLS.map(table => (
                      <Badge key={table} variant="outline" className="text-xs border-orange-600 dark:border-orange-700 text-orange-700 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/30">
                        ⚠️ {table}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Policies */}
                {(rlsStatus.policiesFound.length > 0 || rlsStatus.policiesMissing.length > 0) && (
                  <div>
                    <div className="text-xs font-medium text-muted-foreground mb-2">Policies</div>
                    <div className="space-y-1">
                      {rlsStatus.policiesFound.map((p, idx) => (
                        <div key={idx} className="text-xs text-green-700 dark:text-green-400">
                          ✅ {p.table}: {p.policy}
                        </div>
                      ))}
                      {rlsStatus.policiesMissing.map((p, idx) => (
                        <div key={idx} className="text-xs text-orange-700 dark:text-orange-400">
                          ⚠️ {p.table}: {p.expected}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </AccordionContent>
            </AccordionItem>
          )}

          {/* Índices */}
          {indexesStatus && (
            <AccordionItem value="indexes">
              <AccordionTrigger className="text-sm">
                <div className="flex items-center gap-2">
                  <Database className="h-4 w-4" />
                  <span>Índices</span>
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

          {/* Funções */}
          {functionsStatus && (
            <AccordionItem value="functions">
              <AccordionTrigger className="text-sm">
                <div className="flex items-center gap-2">
                  <Code className="h-4 w-4" />
                  <span>Funções PostgreSQL</span>
                  <Badge variant="secondary" className="text-xs">
                    {functionsStatus.functionsFound.length}/{functionsStatus.functionsFound.length + functionsStatus.functionsMissing.length}
                  </Badge>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="flex flex-wrap gap-2">
                  {functionsStatus.functionsFound.map(fn => (
                    <Badge key={fn} variant="outline" className="text-xs border-green-600 dark:border-green-700 text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-950/30">
                      ✅ {fn}()
                    </Badge>
                  ))}
                  {functionsStatus.functionsMissing.map(fn => (
                    <Badge key={fn} variant="outline" className="text-xs border-orange-600 dark:border-orange-700 text-orange-700 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/30">
                      ⚠️ {fn}()
                    </Badge>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          )}

          {/* Types/ENUMs */}
          {typesStatus && (
            <AccordionItem value="types">
              <AccordionTrigger className="text-sm">
                <div className="flex items-center gap-2">
                  <FileType className="h-4 w-4" />
                  <span>Types e ENUMs</span>
                  <Badge variant="secondary" className="text-xs">
                    {typesStatus.typesFound.length}/{typesStatus.typesFound.length + typesStatus.typesMissing.length}
                  </Badge>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="flex flex-wrap gap-2">
                  {typesStatus.typesFound.map(type => (
                    <Badge key={type} variant="outline" className="text-xs border-green-600 dark:border-green-700 text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-950/30">
                      ✅ {type}
                    </Badge>
                  ))}
                  {typesStatus.typesMissing.map(type => (
                    <Badge key={type} variant="outline" className="text-xs border-orange-600 dark:border-orange-700 text-orange-700 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/30">
                      ⚠️ {type}
                    </Badge>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          )}

          {/* Grants */}
          {grantsStatus && (
            <AccordionItem value="grants">
              <AccordionTrigger className="text-sm">
                <div className="flex items-center gap-2">
                  <Key className="h-4 w-4" />
                  <span>Grants (Permissões)</span>
                  {grantsStatus.missingPrivileges.length === 0 ? (
                    <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-500" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-orange-600 dark:text-orange-500" />
                  )}
                </div>
              </AccordionTrigger>
              <AccordionContent className="space-y-2">
                <div className="text-xs text-muted-foreground mb-2">
                  Permissões para role <code className="bg-muted px-1 rounded">authenticated</code>
                </div>
                
                {/* Tabelas com grants OK */}
                {grantsStatus.tablesWithGrants.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-green-700 dark:text-green-400">✅ Permissões Completas</div>
                    {grantsStatus.tablesWithGrants.map(table => (
                      <div key={table} className="text-xs text-green-700 dark:text-green-400 pl-4 font-mono">
                        • {table}
                      </div>
                    ))}
                  </div>
                )}
                
                {/* Tabelas com grants faltando */}
                {grantsStatus.tablesWithoutGrants.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-orange-700 dark:text-orange-400">⚠️ Permissões Incompletas</div>
                    {grantsStatus.tablesWithoutGrants.map(table => {
                      const missingForTable = grantsStatus.missingPrivileges.filter(p => p.table === table);
                      return (
                        <div key={table} className="text-xs pl-4">
                          <div className="font-mono text-orange-700 dark:text-orange-400">• {table}</div>
                          <div className="pl-4 text-orange-600 dark:text-orange-500 text-xs">
                            Faltando: {missingForTable.map(p => p.privilege).join(', ')}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </AccordionContent>
            </AccordionItem>
          )}
        </Accordion>
      </CardContent>
    </Card>
  );
};

