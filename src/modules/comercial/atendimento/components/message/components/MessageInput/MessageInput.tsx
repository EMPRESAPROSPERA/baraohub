import React, { useState, useRef, useCallback } from 'react';
import { Button } from '@/core/ui/library/button';
import { Textarea } from '@/core/ui/library/textarea';
import { 
  Send, 
  Paperclip, 
  Image, 
  Video, 
  Mic, 
  X,
  Square
} from 'lucide-react';
import { useAudioRecorder } from '../../../../hooks/useAudioRecorder';
import { toast } from 'sonner';
import { isWhatsAppCompatible } from '../../../../whatsapp-live/utils/audio-converter';
import { MessageInputProps } from '../../utils/types';
import styles from './MessageInput.module.css';

export const MessageInput: React.FC<MessageInputProps> = ({
  message,
  onChange,
  onSend,
  onAttachmentAdd,
  attachments,
  onAttachmentRemove,
  isLoading = false
}) => {
  // v2.0.1 - Cache invalidation fix
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  
  // Hook para gravação de áudio
  const {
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
    error: audioError
  } = useAudioRecorder();

  // Remover handleKeyPress - permitir quebra automática de linha
  // Enter agora quebra linha naturalmente

  const handleFileSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files) {
      const newFiles = Array.from(files);
      
      // Validar tamanho dos arquivos (10MB max)
      const maxSize = 10 * 1024 * 1024;
      const invalidFiles = newFiles.filter(file => file.size > maxSize);
      
      if (invalidFiles.length > 0) {
        toast.error(`Arquivo(s) muito grande(s). Máximo 10MB por arquivo.`);
        return;
      }
      
      onAttachmentAdd(newFiles);
    }
    // Reset input
    event.target.value = '';
  }, [onAttachmentAdd]);

  const getFileIcon = (file: File) => {
    if (file.type.startsWith('image/')) return '🖼️';
    if (file.type.startsWith('video/')) return '🎥';
    if (file.type.startsWith('audio/')) return '🔊';
    return '📄';
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatRecordingTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleStartRecording = useCallback(async () => {
    try {
      await startRecording();
    } catch (error) {
      console.error('Erro ao iniciar gravação:', error);
      toast.error('Erro ao acessar microfone');
    }
  }, [startRecording]);

  const handleStopRecording = useCallback(() => {
    stopRecording();
    // Audio será adicionado pelo useEffect abaixo - evitar duplicação
  }, [stopRecording]);

  // 🎙️ Processar áudio gravado com conversão automática para WhatsApp
  React.useEffect(() => {
    if (audioBlob && !isRecording) {
      const processAudioForWhatsApp = async () => {
        const timestamp = Date.now();
        const blobType = audioBlob.type;
        
        console.log(`🎙️ Processando áudio gravado:`, {
          tipo: blobType,
          tamanho: `${(audioBlob.size / 1024).toFixed(1)}KB`,
          compativel: isWhatsAppCompatible(blobType) ? 'SIM' : 'NÃO'
        });

        const finalBlob = audioBlob;
        const finalType = blobType;

        // 🔄 Conversão desativada - migrada para whatsapp-live
        console.log('⚠️ Componente MessageInput não é mais usado - conversão no whatsapp-live');

        // 📝 Criar arquivo final simples (sem conversão)
        const extension = finalType.includes('ogg') ? '.ogg' : '.webm';
        const fileName = `audio-${timestamp}${extension}`;
        const audioFile = new File([finalBlob], fileName, { type: finalType });
        
        console.log(`🎵 Áudio preparado (sem conversão):`, {
          nome: audioFile.name,
          tipo: audioFile.type,
          tamanho: `${(audioFile.size / 1024).toFixed(1)}KB`
        });
        
        onAttachmentAdd([audioFile]);
        resetRecording();
      };

      processAudioForWhatsApp();
    }
  }, [audioBlob, isRecording, onAttachmentAdd, resetRecording]);

  return (
    <div className={styles.container}>
      {/* Preview de anexos */}
      {attachments.length > 0 && (
        <div className={styles.attachmentsPreview}>
          <div className={styles.attachmentsLabel}>
            {attachments.length} arquivo(s) anexado(s):
          </div>
          <div className={styles.attachmentsList}>
            {attachments.map((file, index) => (
              <div
                key={index}
                className={styles.attachmentItem}
              >
                <span>{getFileIcon(file)}</span>
                <span className={styles.attachmentName}>{file.name}</span>
                <span className={styles.attachmentSize}>
                  ({formatFileSize(file.size)})
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className={styles.removeAttachmentButton}
                  onClick={() => onAttachmentRemove(index)}
                >
                  <X className={styles.removeAttachmentIcon} />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Área de input */}
      <div className={styles.inputArea}>
        {/* Botões de anexo */}
        <div className={styles.toolsGroup}>
          <Button
            variant="ghost"
            size="sm"
            className={styles.toolButton}
            onClick={() => fileInputRef.current?.click()}
            title="Anexar arquivo"
          >
            <Paperclip className={styles.toolIcon} />
          </Button>
          
          <Button
            variant="ghost"
            size="sm"
            className={styles.toolButton}
            onClick={() => imageInputRef.current?.click()}
            title="Anexar imagem"
          >
            <Image className={styles.toolIcon} />
          </Button>
          
          <Button
            variant="ghost"
            size="sm"
            className={styles.toolButton}
            onClick={() => videoInputRef.current?.click()}
            title="Anexar vídeo"
          >
            <Video className={styles.toolIcon} />
          </Button>
          
          <Button
            variant={isRecording ? "destructive" : "ghost"}
            size="sm"
            className={styles.toolButtonRecording}
            onClick={isRecording ? handleStopRecording : handleStartRecording}
            title={isRecording ? "Parar gravação" : "Gravar áudio"}
          >
            {isRecording ? <Square className={styles.toolIcon} /> : <Mic className={styles.toolIcon} />}
          </Button>
        </div>

        {/* Área de texto */}
        <div className={styles.textareaWrapper}>
          <Textarea
            value={message}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Digite sua mensagem... (Enter quebra linha, use o botão para enviar)"
            className="min-h-[40px] max-h-32 resize-none"
            disabled={isLoading}
          />
        </div>

        {/* Botão de envio */}
        <Button
          onClick={onSend}
          disabled={(!message.trim() && attachments.length === 0) || isLoading}
          className={styles.sendButton}
        >
          <Send className={styles.sendIcon} />
        </Button>
      </div>

      {/* Inputs de arquivo ocultos */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className={styles.hiddenInput}
        onChange={handleFileSelect}
        accept=".pdf,.doc,.docx,.txt,.xls,.xlsx"
      />
      
      <input
        ref={imageInputRef}
        type="file"
        multiple
        className={styles.hiddenInput}
        onChange={handleFileSelect}
        accept="image/*"
      />
      
      <input
        ref={videoInputRef}
        type="file"
        multiple
        className={styles.hiddenInput}
        onChange={handleFileSelect}
        accept="video/*"
      />

      {/* Status de gravação */}
      {isRecording && (
        <div className={styles.recordingStatus}>
          <div className={styles.recordingIndicator}></div>
          <span>Gravando... {formatRecordingTime(recordingTime)}</span>
          {isPaused && <span className={styles.recordingPaused}>(Pausado)</span>}
        </div>
      )}

      {/* Erro de áudio */}
      {audioError && (
        <div className={styles.audioError}>
          Erro: {audioError}
        </div>
      )}

      {/* Dica de atalho atualizada */}
      <div className={styles.hint}>
        <kbd className={styles.hintKey}>Enter</kbd> quebra linha • Use o botão <Send className={styles.hintIcon} /> para enviar
      </div>
    </div>
  );
};