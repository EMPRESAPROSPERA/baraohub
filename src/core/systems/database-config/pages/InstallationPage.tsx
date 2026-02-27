/**
 * Página de Instalação - Configuração Inicial do Sistema
 * 
 * Wizard de instalação para configurar o banco de dados
 */

import React from 'react';
import { DatabaseConfigUI } from '../components';
import { DatabaseConfig } from '../types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { Badge } from "@/core/ui/library/badge";
import { Database, Info, Rocket } from 'lucide-react';
import { supabase } from '@/core/lib/supabase';

/**
 * Configuração padrão do Supabase
 */
const supabaseConfig: DatabaseConfig = {
  type: 'supabase',
  credentials: {
    url: import.meta.env.VITE_SUPABASE_URL || '',
    apiKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
  },
  testConnection: async (credentials) => {
    try {
      // Testar conexão com Supabase
      const { error } = await supabase.from('vw_core_profiles').select('count').limit(1);
      
      if (error && error.code !== 'PGRST116') { // PGRST116 = sem resultados (ok)
        throw error;
      }
      
      return {
        success: true,
        message: 'Conexão estabelecida com sucesso! Banco de dados está acessível.',
      };
    } catch (error: unknown) {
      return {
        success: false,
        message: `Falha na conexão: ${error.message || 'Erro desconhecido'}`,
      };
    }
  },
};

/**
 * Página de Instalação - Configuração Inicial do Barão Hub
 */
export function InstallationPage() {
  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Cabeçalho */}
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-gradient-to-r from-blue-500 to-cyan-500 flex items-center justify-center">
              <Rocket className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">Instalação do Barão Hub</h1>
              <p className="text-muted-foreground">
                Configure a conexão com o banco de dados para começar
              </p>
            </div>
          </div>
        </div>

        {/* Informações do sistema */}
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>
            <strong>Bem-vindo ao assistente de instalação!</strong> 
            <br />
            Configure as credenciais do Supabase abaixo. As variáveis de ambiente 
            serão usadas como valores iniciais.
          </AlertDescription>
        </Alert>

        {/* Status das variáveis de ambiente */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Database className="h-4 w-4" />
              Status das Variáveis de Ambiente
            </CardTitle>
            <CardDescription>
              Verifique se as variáveis de ambiente estão configuradas corretamente
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm">VITE_SUPABASE_URL</span>
              <Badge variant={import.meta.env.VITE_SUPABASE_URL ? 'default' : 'destructive'}>
                {import.meta.env.VITE_SUPABASE_URL ? 'Configurado' : 'Não configurado'}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">VITE_SUPABASE_ANON_KEY</span>
              <Badge variant={import.meta.env.VITE_SUPABASE_ANON_KEY ? 'default' : 'destructive'}>
                {import.meta.env.VITE_SUPABASE_ANON_KEY ? 'Configurado' : 'Não configurado'}
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Configurador de banco de dados */}
        <Card>
          <CardContent className="pt-6">
            <DatabaseConfigUI
              initialConfig={supabaseConfig}
              configKey="supabase"
              title="Configuração do Supabase"
              description="Configure a conexão principal com o banco de dados Supabase"
            />
          </CardContent>
        </Card>

        {/* Próximos passos */}
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>
            <strong>Próximos passos:</strong>
            <ol className="list-decimal list-inside mt-2 space-y-1">
              <li>Configure as credenciais do Supabase acima</li>
              <li>Clique em "Testar Conexão" para verificar se está funcionando</li>
              <li>Salve a configuração</li>
              <li>Acesse o <a href="/dashboard" className="text-primary underline">Dashboard</a> para começar a usar o sistema</li>
            </ol>
          </AlertDescription>
        </Alert>
      </div>
    </div>
  );
}





