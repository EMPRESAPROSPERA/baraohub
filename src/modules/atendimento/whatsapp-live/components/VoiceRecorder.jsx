import React, { useState, useRef, useEffect } from 'react';
import AudioRecorder from '../utils/audio-recorder.js';

/**
 * VoiceRecorder - Componente React para gravação de áudio compatível com WhatsApp
 * 
 * Props:
 * - onAudioReady: callback quando áudio está pronto para envio
 * - onError: callback para tratamento de erros
 * - disabled: desabilita o componente
 * - maxDuration: duração máxima em segundos (padrão: 300 = 5 minutos)
 */
const VoiceRecorder = ({ 
  onAudioReady, 
  onError, 
  disabled = false, 
  maxDuration = 300,
  className = ""
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [duration, setDuration] = useState(0);
  const [audioFormat, setAudioFormat] = useState(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  
  const recorderRef = useRef(null);
  const intervalRef = useRef(null);

  useEffect(() => {
    // Verifica suporte do navegador
    if (!AudioRecorder.isSupported()) {
      console.error('Gravação de áudio não suportada neste navegador');
      if (onError) {
        onError(new Error('Gravação de áudio não suportada neste navegador'));
      }
    }

    return () => {
      // Cleanup
      if (recorderRef.current) {
        recorderRef.current.cleanup();
      }
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [onError]);

  const startRecording = async () => {
    try {
      setPermissionDenied(false);
      
      recorderRef.current = new AudioRecorder();
      
      // Configurar callbacks
      recorderRef.current.onStart = (format) => {
        setIsRecording(true);
        setAudioFormat(format);
        setDuration(0);
        
        // Timer de duração
        intervalRef.current = setInterval(() => {
          setDuration(prev => {
            const newDuration = prev + 1;
            
            // Para automaticamente se atingir duração máxima
            if (newDuration >= maxDuration) {
              stopRecording();
            }
            
            return newDuration;
          });
        }, 1000);
      };

      recorderRef.current.onStop = () => {
        setIsRecording(false);
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
      };

      recorderRef.current.onConversionStart = () => {
        setIsProcessing(true);
      };

      recorderRef.current.onConversionEnd = () => {
        setIsProcessing(false);
      };

      recorderRef.current.onData = (audioData) => {
        console.log('🎵 Áudio processado:', {
          fileName: audioData.fileName,
          mimeType: audioData.mimeType,
          size: `${(audioData.size / 1024).toFixed(1)} KB`,
          duration: `${(audioData.duration / 1000).toFixed(1)}s`
        });

        if (onAudioReady) {
          onAudioReady({
            file: audioData.blob,
            fileName: audioData.fileName,
            mimeType: audioData.mimeType,
            size: audioData.size,
            duration: Math.floor(audioData.duration / 1000)
          });
        }
      };

      recorderRef.current.onError = (error) => {
        console.error('Erro na gravação:', error);
        setIsRecording(false);
        setIsProcessing(false);
        
        // Verifica se é erro de permissão
        if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
          setPermissionDenied(true);
        }
        
        if (onError) {
          onError(error);
        }
        
        cleanup();
      };

      await recorderRef.current.startRecording();

    } catch (error) {
      console.error('Erro ao iniciar gravação:', error);
      
      if (error.name === 'NotAllowedError') {
        setPermissionDenied(true);
      }
      
      if (onError) {
        onError(error);
      }
      
      cleanup();
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && isRecording) {
      recorderRef.current.stopRecording();
    }
  };

  const cleanup = () => {
    if (recorderRef.current) {
      recorderRef.current.cleanup();
      recorderRef.current = null;
    }
    
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    
    setIsRecording(false);
    setIsProcessing(false);
    setDuration(0);
    setAudioFormat(null);
  };

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getDurationColor = () => {
    const percentage = (duration / maxDuration) * 100;
    if (percentage >= 90) return 'text-red-500';
    if (percentage >= 75) return 'text-yellow-500';
    return 'text-gray-600';
  };

  return (
    <div className={`flex items-center space-x-4 ${className}`}>
      {/* Botão de gravação */}
      <button
        onClick={isRecording ? stopRecording : startRecording}
        disabled={disabled || isProcessing}
        className={`
          relative flex items-center justify-center w-12 h-12 rounded-full
          transition-all duration-200 transform hover:scale-105
          ${isRecording 
            ? 'bg-red-500 hover:bg-red-600 animate-pulse' 
            : 'bg-blue-500 hover:bg-blue-600'
          }
          ${disabled || isProcessing ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
          ${isProcessing ? 'animate-spin' : ''}
        `}
        title={isRecording ? 'Parar gravação' : 'Iniciar gravação'}
      >
        {isProcessing ? (
          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
        ) : isRecording ? (
          <div className="w-4 h-4 bg-white rounded-sm" />
        ) : (
          <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z" />
            <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z" />
          </svg>
        )}
      </button>

      {/* Informações de status */}
      <div className="flex-1">
        {permissionDenied ? (
          <div className="text-red-500 text-sm">
            ❌ Permissão negada. Permita acesso ao microfone e recarregue a página.
          </div>
        ) : isProcessing ? (
          <div className="text-blue-500 text-sm">
            🔄 Processando áudio... (convertendo para formato compatível)
          </div>
        ) : isRecording ? (
          <div className="flex items-center space-x-2">
            <div className="flex items-center space-x-1">
              <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
              <span className={`text-sm font-mono ${getDurationColor()}`}>
                {formatDuration(duration)}
              </span>
              <span className="text-xs text-gray-500">/ {formatDuration(maxDuration)}</span>
            </div>
            {audioFormat && (
              <div className="text-xs text-gray-500">
                {audioFormat.needsConversion ? '(requer conversão)' : '(formato otimizado)'}
              </div>
            )}
          </div>
        ) : (
          <div className="text-gray-500 text-sm">
            🎤 Clique para gravar uma mensagem de voz
          </div>
        )}
      </div>

      {/* Debug info - apenas em desenvolvimento */}
      {process.env.NODE_ENV === 'development' && (
        <details className="text-xs text-gray-400">
          <summary>Debug</summary>
          <div className="mt-1 space-y-1">
            <div>Formatos suportados:</div>
            {AudioRecorder.getSupportedFormats().map(format => (
              <div key={format}>• {format}</div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
};

export default VoiceRecorder;
