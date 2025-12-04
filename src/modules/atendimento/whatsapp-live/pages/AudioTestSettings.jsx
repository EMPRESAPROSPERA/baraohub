import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/core/ui/library/tabs';
import { Badge } from '@/core/ui/library/badge';
import { Button } from '@/core/ui/library/button';
// TestAudioRecorder removido - componente não existe
// Use o componente MessageSender do módulo whatsapp-live para testes de áudio

/**
 * AudioTestPage - Página para testar funcionalidades de áudio
 * 
 * Esta página permite testar as funcionalidades de áudio em diferentes níveis:
 * 1. Teste básico de gravação
 * 2. Teste completo com WhatsApp
 * 3. Diagnósticos técnicos
 */
const AudioTestPage = () => {
  const [diagnostics, setDiagnostics] = useState(null);

  /**
   * Executa diagnósticos técnicos do browser
   */
  const runDiagnostics = async () => {
    const results = {
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      mediaDevices: !!navigator.mediaDevices,
      getUserMedia: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
      MediaRecorder: !!window.MediaRecorder,
      supportedMimeTypes: [],
      audioContext: !!window.AudioContext || !!window.webkitAudioContext,
      permissions: null,
      ffmpegAvailable: false
    };

    // Testa tipos MIME suportados
    const mimeTypes = [
      'audio/webm',
      'audio/webm;codecs=opus',
      'audio/ogg;codecs=opus',
      'audio/mp4',
      'audio/wav',
      'audio/mpeg'
    ];

    if (window.MediaRecorder) {
      results.supportedMimeTypes = mimeTypes.filter(type => 
        MediaRecorder.isTypeSupported(type)
      );
    }

    // Testa permissões
    try {
      if (navigator.permissions) {
        const micPermission = await navigator.permissions.query({ name: 'microphone' });
        results.permissions = {
          microphone: micPermission.state
        };
      }
    } catch (error) {
      results.permissions = { error: error.message };
    }

    // Testa se ffmpeg está disponível - Import dinâmico opcional
    // Nota: FFmpeg não é uma dependência obrigatória, apenas opcional para conversão avançada
    try {
      // Usar Function constructor para criar import completamente dinâmico
      // Isso evita que o Vite tente resolver o módulo em build time
      const loadFFmpeg = new Function('moduleName', 'return import(moduleName)');
      const ffmpegModule = await loadFFmpeg('@ffmpeg/ffmpeg').catch(() => null);
      
      if (ffmpegModule && ffmpegModule.FFmpeg) {
        results.ffmpegAvailable = true;
        results.ffmpegNote = "FFmpeg disponível";
      } else {
        results.ffmpegAvailable = false;
        results.ffmpegNote = "FFmpeg não instalado (opcional)";
      }
    } catch (error) {
      results.ffmpegAvailable = false;
      results.ffmpegError = error.message;
      results.ffmpegNote = "FFmpeg não disponível (opcional)";
    }

    setDiagnostics(results);
  };

  /**
   * Copia diagnósticos para clipboard
   */
  const copyDiagnostics = () => {
    if (diagnostics) {
      navigator.clipboard.writeText(JSON.stringify(diagnostics, null, 2));
      alert('Diagnósticos copiados para clipboard!');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              🎤 Teste de Funcionalidades de Áudio
              <Badge variant="outline">Desenvolvimento</Badge>
            </CardTitle>
            <CardDescription>
              Página para testar gravação, conversão e envio de áudio para WhatsApp.
              Use as abas abaixo para diferentes níveis de teste.
            </CardDescription>
          </CardHeader>
        </Card>

        {/* Tabs de teste */}
        <Tabs defaultValue="basic-test" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="basic-test">Teste Básico</TabsTrigger>
            <TabsTrigger value="whatsapp-test">Teste WhatsApp</TabsTrigger>
            <TabsTrigger value="diagnostics">Diagnósticos</TabsTrigger>
          </TabsList>

          {/* Teste Básico */}
          <TabsContent value="basic-test">
            <Card>
              <CardHeader>
                <CardTitle>Teste Básico de Gravação</CardTitle>
                <CardDescription>
                  Teste apenas a funcionalidade de gravação de áudio, sem integração com WhatsApp.
                  Ideal para verificar se o microfone e MediaRecorder estão funcionando.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <h4 className="font-medium text-blue-800 mb-2">ℹ️ Componente de Teste</h4>
                  <p className="text-sm text-blue-700 mb-2">
                    Para testar gravação de áudio, use o componente MessageSender do módulo whatsapp-live.
                  </p>
                  <p className="text-sm text-blue-700">
                    O componente TestAudioRecorder foi removido. Use a funcionalidade de gravação integrada no MessageSender.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Teste WhatsApp */}
          <TabsContent value="whatsapp-test">
            <Card>
              <CardHeader>
                <CardTitle>Teste Completo - WhatsApp</CardTitle>
                <CardDescription>
                  Teste completo incluindo gravação, conversão de formato e envio via Edge Function.
                  Certifique-se de configurar as variáveis de ambiente antes de testar.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="mb-4 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                  <h4 className="font-medium text-amber-800 mb-2">⚠️ Configuração Necessária</h4>
                  <ul className="text-sm text-amber-700 space-y-1">
                    <li>• REACT_APP_SUPABASE_URL</li>
                    <li>• REACT_APP_SUPABASE_ANON_KEY</li>
                    <li>• REACT_APP_WHATSAPP_INSTANCE</li>
                  </ul>
                </div>
                
                {/* Funcionalidade migrada para whatsapp-live */}
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <h4 className="font-medium text-blue-800 mb-2">ℹ️ Funcionalidade Migrada</h4>
                  <p className="text-sm text-blue-700 mb-2">
                    O exemplo WhatsAppVoiceChat foi removido. Para usar funcionalidade de áudio:
                  </p>
                  <ul className="text-sm text-blue-700 space-y-1">
                    <li>• Use o módulo <code>whatsapp-live</code></li>
                    <li>• Componente: <code>MessageSender</code></li>
                    <li>• Hook: <code>useMessageSender</code></li>
                    <li>• Conversão: <code>audio-converter.ts</code></li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Diagnósticos */}
          <TabsContent value="diagnostics">
            <Card>
              <CardHeader>
                <CardTitle>Diagnósticos Técnicos</CardTitle>
                <CardDescription>
                  Informações técnicas sobre o suporte do browser para funcionalidades de áudio.
                  Use para diagnosticar problemas de compatibilidade.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button onClick={runDiagnostics} className="w-full">
                  Executar Diagnósticos
                </Button>

                {diagnostics && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <h4 className="font-medium">Resultados:</h4>
                      <Button onClick={copyDiagnostics} variant="outline" size="sm">
                        Copiar para Clipboard
                      </Button>
                    </div>

                    {/* Resumo visual */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="p-3 bg-gray-50 rounded">
                        <div className="text-sm font-medium">MediaDevices</div>
                        <Badge variant={diagnostics.mediaDevices ? "success" : "destructive"}>
                          {diagnostics.mediaDevices ? "✅ Suportado" : "❌ Não suportado"}
                        </Badge>
                      </div>
                      
                      <div className="p-3 bg-gray-50 rounded">
                        <div className="text-sm font-medium">getUserMedia</div>
                        <Badge variant={diagnostics.getUserMedia ? "success" : "destructive"}>
                          {diagnostics.getUserMedia ? "✅ Suportado" : "❌ Não suportado"}
                        </Badge>
                      </div>
                      
                      <div className="p-3 bg-gray-50 rounded">
                        <div className="text-sm font-medium">MediaRecorder</div>
                        <Badge variant={diagnostics.MediaRecorder ? "success" : "destructive"}>
                          {diagnostics.MediaRecorder ? "✅ Suportado" : "❌ Não suportado"}
                        </Badge>
                      </div>
                      
                      <div className="p-3 bg-gray-50 rounded">
                        <div className="text-sm font-medium">FFmpeg</div>
                        <Badge variant={diagnostics.ffmpegAvailable ? "success" : "destructive"}>
                          {diagnostics.ffmpegAvailable ? "✅ Carregado" : "❌ Erro"}
                        </Badge>
                      </div>
                    </div>

                    {/* Tipos MIME */}
                    <div>
                      <h5 className="font-medium mb-2">Tipos MIME Suportados:</h5>
                      <div className="flex flex-wrap gap-2">
                        {diagnostics.supportedMimeTypes.length > 0 ? (
                          diagnostics.supportedMimeTypes.map(type => (
                            <Badge key={type} variant="outline">{type}</Badge>
                          ))
                        ) : (
                          <Badge variant="destructive">Nenhum tipo suportado</Badge>
                        )}
                      </div>
                    </div>

                    {/* Permissões */}
                    {diagnostics.permissions && (
                      <div>
                        <h5 className="font-medium mb-2">Permissões:</h5>
                        <div className="p-3 bg-gray-50 rounded">
                          <code className="text-sm">
                            Microfone: {diagnostics.permissions.microphone || diagnostics.permissions.error}
                          </code>
                        </div>
                      </div>
                    )}

                    {/* Browser Info */}
                    <div>
                      <h5 className="font-medium mb-2">Informações do Browser:</h5>
                      <div className="p-3 bg-gray-50 rounded">
                        <code className="text-xs break-all">
                          {diagnostics.userAgent}
                        </code>
                      </div>
                    </div>

                    {/* JSON completo */}
                    <details className="border rounded">
                      <summary className="p-3 cursor-pointer font-medium">
                        Ver JSON completo
                      </summary>
                      <div className="p-3 border-t bg-gray-50">
                        <pre className="text-xs overflow-x-auto">
                          {JSON.stringify(diagnostics, null, 2)}
                        </pre>
                      </div>
                    </details>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Footer com instruções */}
        <Card>
          <CardHeader>
            <CardTitle>Instruções de Teste</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-gray-600">
            <div>
              <h4 className="font-medium text-gray-800 mb-2">🔧 Para desenvolvedores:</h4>
              <ul className="space-y-1 list-disc list-inside">
                <li>Execute os diagnósticos primeiro para verificar compatibilidade</li>
                <li>Teste básico deve funcionar em todos os browsers modernos</li>
                <li>Teste WhatsApp requer configuração do Supabase e Edge Functions</li>
                <li>Verifique o console do browser (F12) para logs detalhados</li>
                <li>Use HTTPS em produção (necessário para MediaRecorder)</li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-medium text-gray-800 mb-2">🚀 Para colocar em produção:</h4>
              <ul className="space-y-1 list-disc list-inside">
                <li>Configure as variáveis de ambiente no Vercel/Netlify</li>
                <li>Teste em diferentes browsers e dispositivos</li>
                <li>Monitore logs da Edge Function no Supabase Dashboard</li>
                <li>Configure CSP headers adequados se necessário</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AudioTestPage;


