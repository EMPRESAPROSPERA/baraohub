import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Button } from "@/core/ui/library/button";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { CheckCircle, Copy, ExternalLink, Info } from 'lucide-react';
import { MIGRATIONS } from './migrations';

interface Migration {
  id: string;
  name: string;
  description: string;
  sql: string;
}

interface ManualInstallationGuideProps {
  migrations?: Migration[]; // Array de migrations customizado (padr�o: MIGRATIONS do Core)
  moduleName?: string; // Nome do m�dulo/sistema (padr�o: "Core Database")
}

export function ManualInstallationGuide({ 
  migrations = MIGRATIONS.map(m => ({ id: m.id, name: m.name, description: m.description, sql: m.sql })),
  moduleName = "Core Database"
}: ManualInstallationGuideProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyToClipboard = async (sql: string, id: string) => {
    try {
      await navigator.clipboard.writeText(sql);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (error) {
      console.error('Erro ao copiar:', error);
    }
  };

  return (
    <div className="w-full min-w-0">
      <Card className="border-border/60 dark:border-border/40 bg-card dark:bg-card/50 shadow-md w-full min-w-0">
        <CardHeader className="bg-gradient-to-r from-muted/50 via-background to-muted/50 dark:from-muted/40 dark:via-card dark:to-muted/40 border-b border-border/60 dark:border-border/40">
          <CardTitle className="flex items-center gap-2 text-base font-bold text-foreground dark:text-foreground">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-primary-gradient flex items-center justify-center shadow-md flex-shrink-0">
              <ExternalLink className="h-5 w-5 text-white" />
            </div>
            Instala��o Manual via SQL Editor
          </CardTitle>
          <CardDescription className="text-sm text-muted-foreground dark:text-muted-foreground/80 mt-2">
            Copie e execute cada migration no Supabase SQL Editor na ordem apresentada
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6 space-y-6 w-full min-w-0">
        {/* Alert com instru��es */}
        <Alert className="border-border/60 dark:border-border/40 bg-muted/30 dark:bg-muted/20">
          <Info className="h-4 w-4 text-primary dark:text-primary" />
          <AlertDescription className="text-foreground dark:text-foreground/90 text-sm">
            <strong className="font-bold">Como usar:</strong>
            <ol className="list-decimal list-inside mt-2 space-y-1 text-sm">
              <li>Abra o <strong>Supabase Dashboard</strong> ? <strong>SQL Editor</strong></li>
              <li>Para cada migration abaixo, clique em "Copiar SQL"</li>
              <li>Cole o SQL no editor e clique em "Run"</li>
              <li>Aguarde a confirma��o de sucesso</li>
              <li>Repita para a pr�xima migration</li>
              <li>Ap�s executar todas, volte � aba "Verificar Status" e clique em "Verificar"</li>
            </ol>
          </AlertDescription>
        </Alert>

        {/* Link para Supabase SQL Editor */}
        <Button
          variant="outline"
          className="w-full border-border dark:border-border/60 bg-background dark:bg-card hover:bg-gradient-to-r hover:from-primary hover:to-primary-gradient hover:text-white hover:border-transparent hover:shadow-md transition-all duration-200"
          onClick={() => window.open('https://supabase.com/dashboard/project/_/sql/new', '_blank')}
        >
          <ExternalLink className="h-4 w-4 mr-2" />
          Abrir Supabase SQL Editor
        </Button>

          {/* Tabs para cada migration */}
          <Tabs defaultValue={migrations[0]?.id} className="w-full min-w-0">
            <TabsList 
              className="grid w-full bg-muted/70 dark:bg-muted/40 border border-border/60 dark:border-border/40 shadow-sm h-auto rounded-xl p-1"
              style={{ gridTemplateColumns: `repeat(${migrations.length}, 1fr)` }}
            >
          {migrations.map((migration) => (
            <TabsTrigger
              key={migration.id}
              value={migration.id}
              className="text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-primary-gradient data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg py-2 font-medium transition-all duration-200 text-foreground/70 dark:text-foreground/90"
            >
              {migration.id}
            </TabsTrigger>
          ))}
        </TabsList>

            {migrations.map((migration) => (
              <TabsContent key={migration.id} value={migration.id} className="mt-3 w-full min-w-0">
                <Card className="border-border/60 dark:border-border/40 bg-card dark:bg-card/50 w-full min-w-0">
              <CardHeader className="pb-3 bg-gradient-to-r from-muted/50 via-background to-muted/50 dark:from-muted/40 dark:via-card dark:to-muted/40 border-b border-border/60 dark:border-border/40">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-sm font-bold bg-gradient-to-r from-primary to-primary-gradient bg-clip-text text-transparent">
                      Migration {migration.id}: {migration.name}
                    </CardTitle>
                    <CardDescription className="text-xs mt-1 text-muted-foreground dark:text-muted-foreground/80">
                      {migration.description}
                    </CardDescription>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-border dark:border-border/60 bg-background dark:bg-card hover:bg-gradient-to-r hover:from-green-600 hover:to-green-500 hover:text-white hover:border-transparent hover:shadow-md transition-all duration-200"
                    onClick={() => copyToClipboard(migration.sql, migration.id)}
                  >
                    {copiedId === migration.id ? (
                      <>
                        <CheckCircle className="h-3.5 w-3.5 mr-1" />
                        Copiado!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 mr-1" />
                        Copiar SQL
                        </>
                      )}
                    </Button>
                  </div>
                </CardHeader>
                  <CardContent className="p-0">
                    <pre className="bg-slate-900 dark:bg-slate-950 text-slate-100 dark:text-slate-200 p-4 text-xs font-mono leading-relaxed max-h-[400px] overflow-y-auto border-t-2 border-slate-700 dark:border-slate-800 m-0 whitespace-pre-wrap break-all w-full">
                      <code className="whitespace-pre-wrap break-all">{migration.sql.trim()}</code>
                    </pre>
                  </CardContent>
              </Card>
              </TabsContent>
            ))}
          </Tabs>

          {/* Nota sobre ordem */}
          <Alert className="border-orange-200 dark:border-orange-800/50 bg-orange-50 dark:bg-orange-950/30">
            <Info className="h-4 w-4 text-orange-600 dark:text-orange-500" />
            <AlertDescription className="text-orange-800 dark:text-orange-300 text-xs font-medium">
              <strong className="font-bold">?? Importante:</strong> Execute as migrations na ordem num�rica. 
              N�o pule nenhuma, pois elas t�m depend�ncias entre si.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    </div>
  );
}

