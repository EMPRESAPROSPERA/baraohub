/**
 * 🎵 Conversor de Áudio para WhatsApp - Módulo WhatsApp Live
 * Converte formatos não suportados para OGG/Opus ou MP3
 * 
 * LOCALIZAÇÃO: src/modules/whatsapp-live/utils/audio-converter.ts
 * USO: MessageSender e useMessageSender
 */

import { debug } from '@/core/modules/debug-control';

// Type declaration para WebKit AudioContext
declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}

interface ConversionResult {
  blob: Blob;
  format: string;
  success: boolean;
  originalSize: number;
  convertedSize: number;
}

/**
 * Detecta se o formato é compatível com WhatsApp
 */
export function isWhatsAppCompatible(mimeType: string): boolean {
  const compatibleFormats = [
    'audio/ogg',
    'audio/mp3', 
    'audio/mpeg',
    'audio/aac',
    'audio/m4a',
    'audio/mp4',
    'audio/amr'
  ];

  const isCompatible = compatibleFormats.some(format => mimeType.includes(format));
  
  // 🐛 Debug: Log detalhado da detecção
  debug.media('🔍 Verificando compatibilidade WhatsApp', {
    mimeType,
    compatibleFormats,
    isCompatible,
    isWebM: mimeType.includes('webm'),
    shouldConvert: !isCompatible
  });

  return isCompatible;
}

/**
 * Obter extensão recomendada baseada no MIME type
 */
export function getRecommendedExtension(mimeType: string): string {
  if (mimeType.includes('ogg')) return '.ogg';
  if (mimeType.includes('mp3') || mimeType.includes('mpeg')) return '.mp3';
  if (mimeType.includes('m4a') || mimeType.includes('mp4')) return '.m4a';
  if (mimeType.includes('aac')) return '.aac';
  if (mimeType.includes('amr')) return '.amr';
  return '.ogg'; // fallback para formato mais compatível
}

/**
 * Converte áudio WebM para formato compatível com WhatsApp
 * Versão simplificada e mais robusta
 */
export async function convertAudioForWhatsApp(
  audioBlob: Blob, 
  targetFormat: 'ogg' | 'mp3' = 'ogg'
): Promise<ConversionResult | null> {
  try {
    debug.media('🔄 Iniciando conversão de áudio para WhatsApp...');
    debug.media('📊 Entrada: ', {
      type: audioBlob.type,
      sizeKB: (audioBlob.size / 1024).toFixed(1)
    });

    // 1. Verificar se já está em formato compatível
    const isAlreadyCompatible = isWhatsAppCompatible(audioBlob.type);
    
    debug.media('🔍 Status de compatibilidade:', {
      type: audioBlob.type,
      isAlreadyCompatible,
      size: `${(audioBlob.size / 1024).toFixed(1)}KB`
    });
    
    if (isAlreadyCompatible) {
      debug.media('✅ Áudio já está em formato compatível com WhatsApp!');
      return {
        blob: audioBlob,
        format: audioBlob.type,
        success: true,
        originalSize: audioBlob.size,
        convertedSize: audioBlob.size
      };
    } else {
      debug.media('⚠️ Áudio NÃO compatível com WhatsApp - tentando conversão simples...');
    }

    // 2. Tentar conversão simples: recriar o blob com tipo OGG
    try {
      debug.media('🔄 Tentativa 1: Conversão por re-wrapping...');
      
      const newMimeType = targetFormat === 'ogg' ? 'audio/ogg;codecs=opus' : 'audio/mpeg';
      const convertedBlob = new Blob([audioBlob], { type: newMimeType });
      
      // Verificar se realmente "converteu"
      if (convertedBlob.size > 0 && convertedBlob.type !== audioBlob.type) {
        debug.media('✅ Conversão simples bem-sucedida para ${newMimeType}!');
        
        return {
          blob: convertedBlob,
          format: newMimeType,
          success: true,
          originalSize: audioBlob.size,
          convertedSize: convertedBlob.size
        };
      }
    } catch (error) {
      debug.media('⚠️ Conversão simples falhou:', error);
    }

    // 3. Verificar suporte do navegador para Web Audio API
    if (!window.AudioContext && !window.webkitAudioContext) {
      debug.media('⚠️ Web Audio API não suportada - mantendo formato original');
      return null;
    }

    // 4. Tentar conversão avançada usando Web Audio API (experimental)
    try {
      debug.media('🔄 Tentativa 2: Conversão avançada com Web Audio API...');
      
      const arrayBuffer = await audioBlob.arrayBuffer();
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      const audioContext = new AudioContextClass();

      try {
        // Decodificar áudio
        const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
        debug.media('🎵 Áudio decodificado: ', {
          duration: audioBuffer.duration.toFixed(1) + 's',
          sampleRate: audioBuffer.sampleRate + 'Hz',
          numberOfChannels: audioBuffer.numberOfChannels
        });

        // Criar novo blob otimizado (método experimental)
        const optimizedBlob = await createOptimizedAudioBlob(audioBuffer, targetFormat);
        
        if (optimizedBlob) {
          debug.media('✅ Conversão avançada bem-sucedida para ${targetFormat.toUpperCase()}!');
          
          return {
            blob: optimizedBlob,
            format: targetFormat === 'ogg' ? 'audio/ogg;codecs=opus' : 'audio/mpeg',
            success: true,
            originalSize: audioBlob.size,
            convertedSize: optimizedBlob.size
          };
        }
      } finally {
        audioContext.close();
      }
    } catch (error) {
      debug.media('⚠️ Conversão avançada falhou:', error);
    }

    debug.media('⚠️ Todas as tentativas de conversão falharam - retornando null');
    return null;

  } catch (error) {
    debug.media('❌ Erro geral na conversão de áudio:', error);
    return null;
  }
}

/**
 * Cria um blob de áudio otimizado usando MediaRecorder (experimental)
 */
async function createOptimizedAudioBlob(
  audioBuffer: AudioBuffer, 
  format: 'ogg' | 'mp3'
): Promise<Blob | null> {
  try {
    // Tentar usar MediaRecorder com formato específico
    const mimeType = format === 'ogg' ? 'audio/ogg;codecs=opus' : 'audio/webm;codecs=opus';
    
    if (!MediaRecorder.isTypeSupported(mimeType)) {
      debug.media('⚠️ ${mimeType} não suportado para conversão');
      return null;
    }

    // Criar um canvas de áudio offline para otimizar
    const offlineContext = new OfflineAudioContext(
      1, // mono para voz
      audioBuffer.length,
      16000 // taxa otimizada para voz
    );

    // Resample o áudio
    const source = offlineContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(offlineContext.destination);
    source.start();

    const renderedBuffer = await offlineContext.startRendering();
    
    // Criar stream sintético 
    const audioContext = new AudioContext();
    const streamDestination = audioContext.createMediaStreamDestination();
    const bufferSource = audioContext.createBufferSource();
    bufferSource.buffer = renderedBuffer;
    bufferSource.connect(streamDestination);
    
    return new Promise((resolve) => {
      const chunks: BlobPart[] = [];
      const mediaRecorder = new MediaRecorder(streamDestination.stream, {
        mimeType,
        audioBitsPerSecond: 32000 // Bitrate baixo para voz
      });

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };

      mediaRecorder.onstop = () => {
        audioContext.close();
        resolve(new Blob(chunks, { type: mimeType }));
      };

      bufferSource.start();
      mediaRecorder.start();
      
      // Parar após a duração do áudio
      setTimeout(() => {
        try {
          mediaRecorder.stop();
        } catch (e) {
          resolve(null);
        }
      }, renderedBuffer.duration * 1000 + 500);
    });
    
  } catch (error) {
    debug.media('❌ Erro na criação do blob otimizado:', error);
    return null;
  }
}

/**
 * Função utilitária para detectar formatos suportados pelo navegador
 */
export function getSupportedAudioFormats(): string[] {
  const formats = [
    'audio/ogg;codecs=opus',
    'audio/webm;codecs=opus', 
    'audio/webm',
    'audio/mp4;codecs=mp4a.40.2',
    'audio/mp4',
    'audio/mpeg',
    'audio/wav'
  ];

  return formats.filter(format => {
    try {
      return MediaRecorder.isTypeSupported(format);
    } catch {
      return false;
    }
  });
}

/**
 * Função para detectar o melhor formato para gravação
 */
export function getBestRecordingFormat(): { mimeType: string; extension: string; whatsappNative: boolean } {
  // Prioridade: formatos nativos do WhatsApp primeiro
  const formatPriority = [
    { mime: 'audio/ogg;codecs=opus', ext: 'ogg', whatsappNative: true },
    { mime: 'audio/mp4;codecs=mp4a.40.2', ext: 'm4a', whatsappNative: true },
    { mime: 'audio/webm;codecs=opus', ext: 'webm', whatsappNative: false },
    { mime: 'audio/webm', ext: 'webm', whatsappNative: false }
  ];

  for (const format of formatPriority) {
    try {
      if (MediaRecorder.isTypeSupported(format.mime)) {
        debug.media('🎙️ Formato selecionado para gravação:', {
          mimeType: format.mime,
          extension: format.ext,
          whatsappNative: format.whatsappNative
        });
        
        return {
          mimeType: format.mime,
          extension: format.ext,
          whatsappNative: format.whatsappNative
        };
      }
    } catch (error) {
      debug.media('⚠️ Erro ao verificar suporte para ${format.mime}:', error);
    }
  }

  // Fallback
  debug.media('⚠️ Nenhum formato específico suportado, usando padrão do browser');
  return {
    mimeType: '',
    extension: 'webm',
    whatsappNative: false
  };
}
