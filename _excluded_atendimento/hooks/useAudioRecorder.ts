import { useState, useRef, useCallback } from 'react';
import { debug } from '@/core/modules/debug-control';

export interface AudioRecording {
  blob: Blob;
  url: string;
  duration: number;
}

export interface UseAudioRecorderReturn {
  isRecording: boolean;
  isPaused: boolean;
  recordingTime: number;
  audioBlob: Blob | null;
  audioUrl: string | null;
  startRecording: () => Promise<void>;
  stopRecording: () => void;
  pauseRecording: () => void;
  resumeRecording: () => void;
  resetRecording: () => void;
  error: string | null;
}

export const useAudioRecorder = (): UseAudioRecorderReturn => {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const startTimer = useCallback(() => {
    timerRef.current = setInterval(() => {
      setRecordingTime(prev => prev + 1);
    }, 1000);
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startRecording = useCallback(async () => {
    try {
      setError(null);
      
      // Solicitar permissão para microfone
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 44100
        } 
      });
      
      streamRef.current = stream;
      chunksRef.current = [];

      // 🎙️ Selecionar melhor formato de gravação
      const selectBestFormat = useCallback(() => {
        const formats = [
          { name: 'OGG/Opus', mime: 'audio/ogg;codecs=opus', whatsappNative: true },
          { name: 'MP4/AAC', mime: 'audio/mp4;codecs=mp4a.40.2', whatsappNative: true },
          { name: 'WebM/Opus', mime: 'audio/webm;codecs=opus', whatsappNative: false },
          { name: 'WebM', mime: 'audio/webm', whatsappNative: false }
        ];

        for (const format of formats) {
          if (MediaRecorder.isTypeSupported(format.mime)) {
            debug.media('🎙️ Formato selecionado para gravação', { 
              name: format.name, 
              mime: format.mime,
              whatsappNative: format.whatsappNative 
            });
            
            if (format.whatsappNative) {
              debug.media('✅ Formato nativo do WhatsApp - compatibilidade garantida');
            } else {
              debug.media('⚠️ Formato não nativo - pode ter problemas de compatibilidade');
            }
            
            return format;
          }
        }

        // Fallback
        const fallback = { name: 'WebM', mime: 'audio/webm', whatsappNative: false };
        debug.media('⚠️ Usando formato fallback', fallback);
        return fallback;
      }, []);

      const selectedFormat = selectBestFormat();

      const mediaRecorder = selectedFormat.mime 
        ? new MediaRecorder(stream, { mimeType: selectedFormat.mime })
        : new MediaRecorder(stream); // Sem especificar MIME, deixa o browser decidir

      mediaRecorderRef.current = mediaRecorder;

      // Event handlers
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { 
          type: mediaRecorder.mimeType 
        });
        
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        
        // Limpar stream
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
          streamRef.current = null;
        }
      };

      // Iniciar gravação
      mediaRecorder.start(1000); // Coleta dados a cada 1s
      setIsRecording(true);
      setRecordingTime(0);
      startTimer();

    } catch (err) {
      console.error('Erro ao iniciar gravação:', err);
      setError(err instanceof Error ? err.message : 'Erro ao acessar microfone');
    }
  }, [startTimer]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setIsPaused(false);
      stopTimer();
    }
  }, [isRecording, stopTimer]);

  const pauseRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording && !isPaused) {
      mediaRecorderRef.current.pause();
      setIsPaused(true);
      stopTimer();
    }
  }, [isRecording, isPaused, stopTimer]);

  const resumeRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording && isPaused) {
      mediaRecorderRef.current.resume();
      setIsPaused(false);
      startTimer();
    }
  }, [isRecording, isPaused, startTimer]);

  const resetRecording = useCallback(() => {
    // Parar gravação se estiver ativa
    if (isRecording) {
      stopRecording();
    }

    // Limpar URLs
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }

    // Reset state
    setAudioBlob(null);
    setAudioUrl(null);
    setRecordingTime(0);
    setError(null);
    chunksRef.current = [];
  }, [isRecording, stopRecording, audioUrl]);

  return {
    isRecording,
    isPaused,
    recordingTime,
    audioBlob,
    audioUrl,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    resetRecording,
    error
  };
};