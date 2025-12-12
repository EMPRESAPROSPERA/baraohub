import React, { useState } from 'react';
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Textarea } from "@/core/ui/library/textarea";
import { Separator } from "@/core/ui/library/separator";
import { 
  AlertCircle, 
  CheckCircle, 
  Clock, 
  Download, 
  Eye, 
  Image as ImageIcon,
  Info,
  Music,
  Play,
  RefreshCw,
  Video
} from 'lucide-react';
import { fetchObjectUrl, revokeObjectUrl } from '../utils/fetchObjectUrl';
import { MediaDecryptionService } from '../services/mediaDecryptionService';

interface DebugResult {
  timestamp: string;
  method: string;
  url: string;
  status?: number;
  headers?: Record<string, string>;
  error?: string;
  responseTime?: number;
  objectUrl?: string;
  success?: boolean;
}

export function DebugMedia() {
  const [inputUrl, setInputUrl] = useState('');
  const [results, setResults] = useState<DebugResult[]>([]);
  const [currentObjectUrl, setCurrentObjectUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Limpar results
  const clearResults = () => {
    setResults([]);
    if (currentObjectUrl) {
      revokeObjectUrl(currentObjectUrl);
      setCurrentObjectUrl(null);
    }
  };

  // Adicionar resultado
  const addResult = (result: DebugResult) => {
    setResults(prev => [result, ...prev]);
  };

  // Fazer HEAD request
  const doHeadRequest = async () => {
    if (!inputUrl.trim()) {
      alert('Digite uma URL primeiro');
      return;
    }

    setIsLoading(true);
    const startTime = Date.now();

    try {
      const response = await fetch(inputUrl, {
        method: 'HEAD',
        cache: 'no-store',
        headers: {
          'Range': 'bytes=0-',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Accept': '*/*'
        }
      });

      const endTime = Date.now();
      const headers: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        headers[key] = value;
      });

      addResult({
        timestamp: new Date().toLocaleTimeString(),
        method: 'HEAD',
        url: inputUrl,
        status: response.status,
        headers,
        responseTime: endTime - startTime,
        success: response.ok
      });

    } catch (error) {
      addResult({
        timestamp: new Date().toLocaleTimeString(),
        method: 'HEAD',
        url: inputUrl,
        error: error instanceof Error ? error.message : 'Erro desconhecido',
        responseTime: Date.now() - startTime,
        success: false
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch como BLOB
  const doFetchBlob = async () => {
    if (!inputUrl.trim()) {
      alert('Digite uma URL primeiro');
      return;
    }

    setIsLoading(true);
    const startTime = Date.now();

    try {
      // Detectar tipo de m�dia pela URL
      const mediaKind = inputUrl.includes('audio') || inputUrl.includes('.ogg') || inputUrl.includes('.mp3') 
        ? 'audio' 
        : inputUrl.includes('video') || inputUrl.includes('.mp4') || inputUrl.includes('.webm')
        ? 'video'
        : 'image';

      const result = await fetchObjectUrl(inputUrl, mediaKind);
      const endTime = Date.now();

      // Revogar object URL anterior se houver
      if (currentObjectUrl) {
        revokeObjectUrl(currentObjectUrl);
      }
      
      setCurrentObjectUrl(result.objectUrl);

      addResult({
        timestamp: new Date().toLocaleTimeString(),
        method: 'FETCH_BLOB',
        url: inputUrl,
        status: 200,
        headers: { 'content-type': result.mime },
        responseTime: endTime - startTime,
        objectUrl: result.objectUrl,
        success: true
      });

    } catch (error) {
      addResult({
        timestamp: new Date().toLocaleTimeString(),
        method: 'FETCH_BLOB',
        url: inputUrl,
        error: error instanceof Error ? error.message : 'Erro desconhecido',
        responseTime: Date.now() - startTime,
        success: false
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Testar descriptografia
  const doDecryptTest = async () => {
    if (!inputUrl.trim()) {
      alert('Digite uma URL primeiro');
      return;
    }

    setIsLoading(true);
    const startTime = Date.now();

    try {
      const result = await MediaDecryptionService.decryptMediaUrl(
        inputUrl,
        'ANNAMP', // Inst�ncia padr�o
        {} // Message data mock
      );

      const endTime = Date.now();

      addResult({
        timestamp: new Date().toLocaleTimeString(),
        method: 'DECRYPT',
        url: inputUrl,
        status: result.success ? 200 : 400,
        headers: result.success ? { 'decrypted-url': result.decryptedUrl || 'N/A' } : {},
        error: result.success ? undefined : result.error,
        responseTime: endTime - startTime,
        success: result.success
      });

    } catch (error) {
      addResult({
        timestamp: new Date().toLocaleTimeString(),
        method: 'DECRYPT',
        url: inputUrl,
        error: error instanceof Error ? error.message : 'Erro desconhecido',
        responseTime: Date.now() - startTime,
        success: false
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Detectar se URL precisa descriptografia
  const needsDecryption = (url: string): boolean => {
    try {
      const u = new URL(url);
      const host = u.host.toLowerCase();
      const path = u.pathname;
      
      if (/(^|\.)mmg\.whatsapp\.net$/i.test(host)) return true;
      if (/\/v\/t62\./.test(path) || /\.enc($|[?#])/i.test(path)) return true;
      
      return false;
    } catch {
      return false;
    }
  };

  // URLs de teste pr�-definidas
  const testUrls = [
    {
      name: 'Imagem de teste (HTTPS)',
      url: 'https://picsum.photos/400/300.jpg'
    },
    {
      name: '�udio de teste (Opus)',
      url: 'https://www.soundjay.com/misc/sounds/bell-ringing-05.mp3'
    },
    {
      name: 'URL cifrada exemplo (mmg.whatsapp)',
      url: 'https://mmg.whatsapp.net/v/t62.7118-24/example.enc'
    }
  ];

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">?? Debug de M�dia WhatsApp</h1>
        <p className="text-muted-foreground dark:text-muted-foreground/80">
          Ferramenta de debug para testar carregamento, descriptografia e reprodu��o de m�dia
        </p>
      </div>

      {/* Input de URL */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Info className="w-5 h-5" />
            URL para Teste
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              placeholder="Cole aqui a mediaUrl original ou qualquer URL de m�dia..."
              value={inputUrl}
              onChange={(e) => setInputUrl(e.target.value)}
              className="flex-1"
            />
            <Button variant="outline" onClick={clearResults}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Limpar
            </Button>
          </div>

          {/* URLs de teste r�pido */}
          <div className="flex flex-wrap gap-2">
            <span className="text-sm text-muted-foreground dark:text-muted-foreground/70">Testes r�pidos:</span>
            {testUrls.map((test, index) => (
              <Button
                key={index}
                variant="outline"
                size="sm"
                onClick={() => setInputUrl(test.url)}
              >
                {test.name}
              </Button>
            ))}
          </div>

          {/* Info da URL */}
          {inputUrl && (
            <div className="flex items-center gap-2 text-sm">
              <Badge variant={needsDecryption(inputUrl) ? 'destructive' : 'default'}>
                {needsDecryption(inputUrl) ? '?? Cifrada' : '?? P�blica'}
              </Badge>
              <span className="text-muted-foreground dark:text-muted-foreground/70">
                {inputUrl.length > 60 ? inputUrl.substring(0, 60) + '...' : inputUrl}
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Bot�es de A��o */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Play className="w-5 h-5" />
            A��es de Teste
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Button
              onClick={doHeadRequest}
              disabled={isLoading || !inputUrl}
              variant="outline"
            >
              <Info className="w-4 h-4 mr-2" />
              HEAD Request
            </Button>

            <Button
              onClick={doDecryptTest}
              disabled={isLoading || !inputUrl}
              variant="outline"
            >
              <Eye className="w-4 h-4 mr-2" />
              Descriptografar
            </Button>

            <Button
              onClick={doFetchBlob}
              disabled={isLoading || !inputUrl}
              variant="outline"
            >
              <Download className="w-4 h-4 mr-2" />
              Fetch Blob
            </Button>

            <Button
              disabled={!currentObjectUrl}
              variant="outline"
              onClick={() => {
                if (currentObjectUrl) {
                  window.open(currentObjectUrl, '_blank');
                }
              }}
            >
              <Eye className="w-4 h-4 mr-2" />
              Abrir BLOB
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Players de Teste */}
      {currentObjectUrl && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Play className="w-5 h-5" />
              Preview da M�dia
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Imagem */}
              <div className="space-y-2">
                <h4 className="font-medium flex items-center gap-2">
                  <ImageIcon className="w-4 h-4" />
                  Como Imagem
                </h4>
                <img
                  src={currentObjectUrl}
                  alt="Debug preview"
                  className="w-full max-h-48 object-contain border rounded"
                  onError={() => console.error('Erro ao carregar como imagem')}
                />
              </div>

              {/* �udio */}
              <div className="space-y-2">
                <h4 className="font-medium flex items-center gap-2">
                  <Music className="w-4 h-4" />
                  Como �udio
                </h4>
                <audio
                  src={currentObjectUrl}
                  controls
                  className="w-full"
                  onError={() => console.error('Erro ao carregar como �udio')}
                >
                  Seu navegador n�o suporta �udio HTML5.
                </audio>
              </div>

              {/* V�deo */}
              <div className="space-y-2">
                <h4 className="font-medium flex items-center gap-2">
                  <Video className="w-4 h-4" />
                  Como V�deo
                </h4>
                <video
                  src={currentObjectUrl}
                  controls
                  className="w-full max-h-48"
                  onError={() => console.error('Erro ao carregar como v�deo')}
                >
                  Seu navegador n�o suporta v�deo HTML5.
                </video>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Loading State */}
      {isLoading && (
        <Card className="mb-6">
          <CardContent className="py-8">
            <div className="flex items-center justify-center space-x-2">
              <RefreshCw className="w-5 h-5 animate-spin" />
              <span>Executando teste...</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Resultados */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="w-5 h-5" />
            Resultados dos Testes ({results.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {results.length === 0 ? (
            <p className="text-muted-foreground dark:text-muted-foreground/70 text-center py-8">
              Nenhum teste executado ainda. Digite uma URL e clique em um dos bot�es acima.
            </p>
          ) : (
            <div className="space-y-4">
              {results.map((result, index) => (
                <div key={index} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Badge variant={result.success ? 'default' : 'destructive'}>
                        {result.method}
                      </Badge>
                      <span className="text-sm text-muted-foreground dark:text-muted-foreground/70">
                        {result.timestamp}
                      </span>
                      {result.responseTime && (
                        <Badge variant="outline">
                          <Clock className="w-3 h-3 mr-1" />
                          {result.responseTime}ms
                        </Badge>
                      )}
                    </div>
                    {result.success ? (
                      <CheckCircle className="w-5 h-5 text-green-500" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-red-500" />
                    )}
                  </div>

                  <div className="space-y-2">
                    <div>
                      <strong>URL:</strong>
                      <code className="ml-2 text-sm bg-muted/50 dark:bg-muted/30 px-2 py-1 rounded">
                        {result.url.length > 80 ? result.url.substring(0, 80) + '...' : result.url}
                      </code>
                    </div>

                    {result.status && (
                      <div>
                        <strong>Status:</strong>
                        <Badge 
                          variant={result.status >= 200 && result.status < 300 ? 'default' : 'destructive'}
                          className="ml-2"
                        >
                          {result.status}
                        </Badge>
                      </div>
                    )}

                    {result.error && (
                      <div>
                        <strong>Erro:</strong>
                        <span className="ml-2 text-red-600">{result.error}</span>
                      </div>
                    )}

                    {result.objectUrl && (
                      <div>
                        <strong>Object URL:</strong>
                        <code className="ml-2 text-sm bg-green-100 px-2 py-1 rounded">
                          {result.objectUrl.substring(0, 50)}...
                        </code>
                      </div>
                    )}

                    {result.headers && Object.keys(result.headers).length > 0 && (
                      <div>
                        <strong>Headers relevantes:</strong>
                        <div className="ml-4 mt-1 space-y-1">
                          {Object.entries(result.headers)
                            .filter(([key]) => [
                              'content-type', 
                              'cache-control', 
                              'accept-ranges', 
                              'content-length',
                              'access-control-allow-origin',
                              'decrypted-url'
                            ].includes(key.toLowerCase()))
                            .map(([key, value]) => (
                              <div key={key} className="text-sm">
                                <code className="bg-muted/50 dark:bg-muted/30 px-2 py-1 rounded mr-2">
                                  {key}
                                </code>
                                <span>{value}</span>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default DebugMedia;
