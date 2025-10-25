import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/core/ui/library/tabs';
import { Button } from '@/core/ui/library/button';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import { Copy, ExternalLink, Info } from 'lucide-react';
import { MIGRATIONS } from './migrations';

export function ManualInstallationGuide() {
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
    <Card className="border-slate-200/60 shadow-md">
      <CardHeader className="bg-gradient-to-r from-blue-50/50 via-white to-purple-50/50 border-b border-slate-200/60">
        <CardTitle className="flex items-center gap-2 text-base">
          <ExternalLink className="h-4 w-4 text-blue-600" />
          Instalação Manual via SQL Editor
        </CardTitle>
        <CardDescription>
          Copie e execute cada migration no Supabase SQL Editor na ordem apresentada
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-6">
        {/* Alert com instruções */}
        <Alert className="mb-6 border-blue-200 bg-blue-50">
          <Info className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-800">
            <strong>Como usar:</strong>
            <ol className="list-decimal list-inside mt-2 space-y-1 text-sm">
              <li>Abra o <strong>Supabase Dashboard</strong> → <strong>SQL Editor</strong></li>
              <li>Para cada migration abaixo, clique em "Copiar SQL"</li>
              <li>Cole o SQL no editor e clique em "Run"</li>
              <li>Aguarde a confirmação de sucesso</li>
              <li>Repita para a próxima migration</li>
              <li>Após executar todas, volte à aba "Verificar Status" e clique em "Verificar"</li>
            </ol>
          </AlertDescription>
        </Alert>

        {/* Link para Supabase SQL Editor */}
        <div className="mb-6">
          <Button
            variant="outline"
            className="w-full bg-gradient-to-r from-blue-50 to-purple-50 hover:from-blue-100 hover:to-purple-100 border-slate-300"
            onClick={() => window.open('https://supabase.com/dashboard/project/_/sql/new', '_blank')}
          >
            <ExternalLink className="h-4 w-4 mr-2" />
            Abrir Supabase SQL Editor
          </Button>
        </div>

        {/* Tabs para cada migration */}
        <Tabs defaultValue="001" className="w-full">
          <TabsList className="grid w-full grid-cols-6 bg-gradient-to-r from-slate-100 to-slate-200 border border-slate-300/60 shadow-sm h-auto rounded-xl p-1">
            {MIGRATIONS.map((migration) => (
              <TabsTrigger
                key={migration.id}
                value={migration.id}
                className="text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200 py-2"
              >
                {migration.id}
              </TabsTrigger>
            ))}
          </TabsList>

          {MIGRATIONS.map((migration) => (
            <TabsContent key={migration.id} value={migration.id} className="mt-4">
              <Card className="border-slate-200 shadow-sm">
                <CardHeader className="pb-3 bg-gradient-to-r from-slate-50 to-white border-b">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-sm font-semibold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                        Migration {migration.id}: {migration.name}
                      </CardTitle>
                      <CardDescription className="text-xs mt-1">
                        {migration.description}
                      </CardDescription>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      className="bg-green-50 hover:bg-green-100 border-green-300 text-green-700"
                      onClick={() => copyToClipboard(migration.sql, migration.id)}
                    >
                      {copiedId === migration.id ? (
                        <>✓ Copiado!</>
                      ) : (
                        <>
                          <Copy className="h-3 w-3 mr-1" />
                          Copiar SQL
                        </>
                      )}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <pre className="bg-slate-900 text-slate-100 p-4 rounded-b-lg overflow-x-auto text-xs font-mono leading-relaxed max-h-[400px] overflow-y-auto">
                    <code>{migration.sql.trim()}</code>
                  </pre>
                </CardContent>
              </Card>
            </TabsContent>
          ))}
        </Tabs>

        {/* Nota sobre ordem */}
        <Alert className="mt-6 border-orange-200 bg-orange-50">
          <Info className="h-4 w-4 text-orange-600" />
          <AlertDescription className="text-orange-800 text-xs">
            <strong>⚠️ Importante:</strong> Execute as migrations <strong>na ordem numérica</strong> (001, 002, 003...).
            Não pule nenhuma migration, pois elas têm dependências entre si.
          </AlertDescription>
        </Alert>

        {/* Dica sobre verificação */}
        <Alert className="mt-4 border-green-200 bg-green-50">
          <Info className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800 text-xs">
            <strong>✅ Após executar todas:</strong> Volte à aba "Verificar Status" e clique em "Verificar"
            para confirmar que tudo foi instalado corretamente.
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
}

