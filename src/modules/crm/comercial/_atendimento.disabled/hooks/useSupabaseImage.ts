import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export const useSupabaseImage = (url: string | null | undefined) => {
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!url) {
      setSignedUrl(null);
      return;
    }

    // Se não for URL do Supabase, usar diretamente
    if (!url.includes('.supabase.co/storage/v1/')) {
      setSignedUrl(url);
      return;
    }

    const getSignedUrl = async () => {
      try {
        setLoading(true);
        setError(null);

        // Extrair o caminho do arquivo da URL
        const urlParts = url.split('/storage/v1/object/public/');
        if (urlParts.length !== 2) {
          throw new Error('URL de storage inválida');
        }

        const pathParts = urlParts[1].split('/');
        const bucket = pathParts[0];
        const filePath = pathParts.slice(1).join('/');

        console.log('🔐 Obtendo URL assinada:', { bucket, filePath, originalUrl: url });

        // Tentar obter URL assinada diretamente (pular teste de URL pública)
        const { data: signedData, error: signedError } = await supabase.storage
          .from(bucket)
          .createSignedUrl(filePath, 3600); // 1 hora

        if (signedError) {
          console.error('❌ Erro ao criar URL assinada:', signedError);
          throw signedError;
        }

        if (signedData?.signedUrl) {
          console.log('✅ URL assinada obtida:', signedData.signedUrl);
          
          // Testar se a URL assinada realmente funciona
          try {
            const testResponse = await fetch(signedData.signedUrl, { method: 'HEAD' });
            console.log('🧪 Teste da URL assinada:', {
              url: signedData.signedUrl,
              status: testResponse.status,
              ok: testResponse.ok,
              headers: {
                contentType: testResponse.headers.get('content-type'),
                contentLength: testResponse.headers.get('content-length'),
                cacheControl: testResponse.headers.get('cache-control'),
                etag: testResponse.headers.get('etag')
              }
            });
            
            const contentType = testResponse.headers.get('content-type');
            console.log('🔍 Análise do arquivo:', {
              isImageContentType: contentType?.startsWith('image/'),
              contentType,
              sizeInKB: Math.round((parseInt(testResponse.headers.get('content-length') || '0')) / 1024)
            });
            
            if (testResponse.ok) {
              setSignedUrl(signedData.signedUrl);
            } else {
              throw new Error(`Arquivo não encontrado: ${testResponse.status} ${testResponse.statusText}`);
            }
          } catch (fetchError) {
            console.error('❌ Erro ao testar URL assinada:', fetchError);
            throw new Error(`Arquivo inacessível: ${fetchError instanceof Error ? fetchError.message : 'Erro desconhecido'}`);
          }
        } else {
          throw new Error('Falha ao obter URL assinada');
        }
      } catch (err) {
        console.error('❌ Erro ao obter URL da imagem:', err);
        setError(err instanceof Error ? err.message : 'Erro desconhecido');
        setSignedUrl(null);
      } finally {
        setLoading(false);
      }
    };

    getSignedUrl();
  }, [url]);

  return { signedUrl, loading, error };
};
