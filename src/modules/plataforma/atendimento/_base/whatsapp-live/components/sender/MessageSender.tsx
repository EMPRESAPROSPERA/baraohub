import React, { useEffect, useRef, useState } from "react";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { FileText, Image, Mic, Music, Paperclip, Send, Video, X } from "lucide-react";
import { useMessageSender } from "../../hooks";
import { MessageSendData } from "../../types";
import { SafeImage } from "@/core/ui/library/SafeImage";
import { toast } from "sonner";
import { debug } from '@/core/modules/debug-control';
import { convertAudioForWhatsApp, getBestRecordingFormat, getRecommendedExtension, isWhatsAppCompatible } from "../../utils/audio-converter";

interface MessageSenderProps {
  selectedJid: string;
  instance: string;
  instanceId?: string; // 🆕 ID da instância para N8N
  onMessageSent?: () => void;
  onMessageSuccess?: (messageData: unknown, success: boolean) => void;
  disabled?: boolean;
  className?: string;
}

export function MessageSender({ 
  selectedJid, 
  instance, 
  instanceId, // 🆕
  onMessageSent, 
  onMessageSuccess,
  disabled = false,
  className = "" 
}: MessageSenderProps) {
  // Estados locais
  const [message, setMessage] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isPTT, setIsPTT] = useState<boolean>(false);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [recordingMs, setRecordingMs] = useState<number>(0);
  const [micError, setMicError] = useState<string | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [recordedMime, setRecordedMime] = useState<string>('audio/webm');
  const [recordedExt, setRecordedExt] = useState<'ogg' | 'webm'>('webm');
  const [level, setLevel] = useState<number>(0);
  
  // Refs
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordingTimerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const dataArrayRef = useRef<Uint8Array | null>(null);
  const levelRafRef = useRef<number | null>(null);
  
  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) {
        window.clearInterval(recordingTimerRef.current);
      }
      try {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      } catch {}
      try {
        mediaStreamRef.current?.getTracks().forEach(t => t.stop());
      } catch {}
      try {
        if (audioCtxRef.current) audioCtxRef.current.close();
      } catch {}
      if (levelRafRef.current) cancelAnimationFrame(levelRafRef.current);
    };
  }, []);

  const pickAudioMime = (): { mimeType: string; ext: string } => {
    // Usar o sistema otimizado de detec��o de formato
    const bestFormat = getBestRecordingFormat();
    console.log(`??? Formato otimizado selecionado:`, bestFormat);
    return {
      mimeType: bestFormat.mimeType,
      ext: bestFormat.extension
    };
  };

  const startLevelMeter = (stream: MediaStream) => {
    try {
      const ctx = new (window.AudioContext || (window as unknown).webkitAudioContext)();
      audioCtxRef.current = ctx as AudioContext;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      analyserRef.current = analyser;
      source.connect(analyser);
      dataArrayRef.current = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        if (!analyserRef.current || !dataArrayRef.current) return;
        analyserRef.current.getByteTimeDomainData(dataArrayRef.current);
        // Compute RMS level 0..1
        let sum = 0;
        for (let i = 0; i < dataArrayRef.current.length; i++) {
          const v = (dataArrayRef.current[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / dataArrayRef.current.length);
        setLevel(Math.min(1, rms * 2));
        levelRafRef.current = requestAnimationFrame(tick);
      };
      levelRafRef.current = requestAnimationFrame(tick);
    } catch {}
  };

  const stopLevelMeter = () => {
    if (levelRafRef.current) cancelAnimationFrame(levelRafRef.current);
    levelRafRef.current = null;
    try { audioCtxRef.current?.close(); } catch {}
    audioCtxRef.current = null;
    analyserRef.current = null;
    dataArrayRef.current = null;
    setLevel(0);
  };

  const startRecording = async () => {
    try {
      setMicError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      const { mimeType, ext } = pickAudioMime();
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      mediaRecorderRef.current = recorder;
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) chunks.push(ev.data); };
      recorder.onstop = () => {
        const type = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunks, { type });
        const url = URL.createObjectURL(blob);
        setRecordedUrl(url);
        setRecordedMime(type);
        setRecordedExt((ext as 'ogg' | 'webm'));
        setSelectedFile(null); // aguardar confirma��o do usu�rio
        // Padr�o: N�O enviar como PTT. Usu�rio decide no toggle.
        setIsPTT(false);
        try { mediaStreamRef.current?.getTracks().forEach(t => t.stop()); } catch {}
        mediaStreamRef.current = null;
        stopLevelMeter();
      };
      recorder.start();
      setIsRecording(true);
      setIsPaused(false);
      setRecordingMs(0);
      const startAt = Date.now();
      recordingTimerRef.current = window.setInterval(() => setRecordingMs(Date.now() - startAt), 200) as unknown as number;
      startLevelMeter(stream);
    } catch (e: unknown) {
      setMicError(e?.message || 'Falha ao acessar microfone');
      setIsRecording(false);
    }
  };

  const stopRecording = () => {
    try {
      if (recordingTimerRef.current) {
        window.clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
      mediaRecorderRef.current?.stop();
    } catch {}
    setIsRecording(false);
    setIsPaused(false);
  };

  const toggleRecording = async () => {
    if (isRecording) return stopRecording();
    await startRecording();
  };

  const pauseRecording = () => {
    try { mediaRecorderRef.current?.pause(); setIsPaused(true); } catch {}
  };
  const resumeRecording = () => {
    try { mediaRecorderRef.current?.resume(); setIsPaused(false); } catch {}
  };
  const discardRecording = () => {
    if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    setRecordedUrl(null);
    setRecordedMime('audio/webm');
    setRecordedExt('webm');
    setRecordingMs(0);
    setIsPTT(false);
  };
  const acceptRecording = async () => {
    if (!recordedUrl) return;
    
    try {
      console.log('??? Processando �udio gravado para WhatsApp...');
      const blob = await fetch(recordedUrl).then(r => r.blob());
      
      console.log(`?? �udio original:`, {
        tipo: recordedMime,
        extensao: recordedExt,
        tamanho: `${(blob.size / 1024).toFixed(1)}KB`,
        compativel: isWhatsAppCompatible(recordedMime) ? 'SIM' : 'N�O'
      });

      let finalBlob = blob;
      let finalMime = recordedMime;
      let finalExt = recordedExt;

      // ?? Tentar convers�o se n�o for compat�vel com WhatsApp
      if (!isWhatsAppCompatible(recordedMime)) {
        console.log('?? Formato n�o compat�vel com WhatsApp - iniciando convers�o...');
        toast.info('Convertendo �udio para formato compat�vel...');
        
        try {
          const conversionResult = await convertAudioForWhatsApp(blob, 'ogg');
          
          if (conversionResult && conversionResult.success) {
            finalBlob = conversionResult.blob;
            finalMime = conversionResult.format;
            finalExt = getRecommendedExtension(finalMime).replace('.', '') as 'ogg' | 'webm';
            
            const reductionPercent = ((1 - conversionResult.convertedSize / conversionResult.originalSize) * 100).toFixed(1);
            console.log(`? Convers�o bem-sucedida!`, {
              formatoOriginal: recordedMime,
              formatoFinal: finalMime,
              tamanhoOriginal: `${(conversionResult.originalSize / 1024).toFixed(1)}KB`,
              tamanhoFinal: `${(conversionResult.convertedSize / 1024).toFixed(1)}KB`,
              reducao: `${reductionPercent}%`
            });
            
            toast.success('�udio convertido para formato compat�vel com WhatsApp!');
          } else {
            console.warn('?? Convers�o falhou - usando formato original');
            toast.warning('N�o foi poss�vel converter. Tentando enviar formato original...');
          }
        } catch (error) {
          console.error('? Erro na convers�o:', error);
          toast.warning('Erro na convers�o. Usando formato original...');
        }
      } else {
        console.log('? Formato j� compat�vel com WhatsApp!');
      }

      // ?? Criar arquivo final
      const name = `voice-${new Date().toISOString().replace(/[:.]/g, '-')}.${finalExt}`;
      const file = new File([finalBlob], name, { type: finalMime });
      
      console.log(`?? �udio final preparado:`, {
        nome: file.name,
        tipo: file.type,
        tamanho: `${(file.size / 1024).toFixed(1)}KB`,
        whatsappCompativel: isWhatsAppCompatible(file.type) ? '? SIM' : '?? N�O'
      });
      
      setSelectedFile(file);
      discardRecording();
    } catch (error) {
      console.error('? Erro ao processar �udio:', error);
      toast.error('Erro ao processar �udio gravado');
      discardRecording();
    }
  };
  
  // Hook de envio
  const { isSending, error, sendMessage, reset } = useMessageSender();

  // Handlers
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      
      // Criar preview para imagens
      if (file.type.startsWith('image/')) {
        const url = URL.createObjectURL(file);
        setPreviewUrl(url);
      } else {
        setPreviewUrl(null);
      }
      // Padr�o: N�O enviar como PTT automaticamente
      setIsPTT(false);
      
      reset(); // Limpar erros anteriores
    }
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    if (audioInputRef.current) {
      audioInputRef.current.value = '';
    }
  };

  const handleAudioSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      // �udio n�o tem preview de imagem
      setPreviewUrl(null);
      // Padr�o: N�O enviar como PTT automaticamente
      setIsPTT(false);
      reset();
    }
  };

  const handleSend = async () => {
    if ((!message.trim() && !selectedFile) || isSending || disabled) {
      return;
    }

    // Validate instance and JID before sending
    if (!instance || !selectedJid) {
      toast.error("?? Inst�ncia ou conversa n�o selecionada. Selecione uma conversa ativa para enviar mensagens.");
      return;
    }

    if (!selectedJid.includes('@')) {
      toast.error("?? JID inv�lido. Verifique se a conversa est� corretamente carregada.");
      return;
    }

    debug.messagesSender('?? Iniciando envio de mensagem', {
      hasText: Boolean(message.trim()),
      hasFile: Boolean(selectedFile),
      fileType: selectedFile?.type,
      fileSize: selectedFile ? `${(selectedFile.size / 1024).toFixed(1)}KB` : null,
      isPTT,
      instance,
      jid: selectedJid.substring(0, 8) + '***' // Mascarar por privacidade
    });

    const sendData: MessageSendData = {
      text: message.trim() || undefined,
      file: selectedFile || undefined,
      caption: selectedFile && message.trim() ? message.trim() : undefined,
      ptt: selectedFile && selectedFile.type.startsWith('audio/') ? isPTT : undefined
    };

    const success = await sendMessage(sendData, selectedJid, instance, instanceId);
    
    if (success) {
      // ?? CALLBACK PARA ATUALIZA��O OTIMISTA
      onMessageSuccess?.(sendData, true);
      
      // Show success feedback
      if (selectedFile) {
        const mediaType = selectedFile.type.startsWith('image/') ? 'Imagem' :
                         selectedFile.type.startsWith('audio/') ? '�udio' :
                         selectedFile.type.startsWith('video/') ? 'V�deo' : 'Arquivo';
        toast.success(`? ${mediaType} enviado com sucesso!`);
      } else {
        toast.success("? Mensagem enviada!");
      }
      
      // Limpar formul�rio
      setMessage("");
      handleRemoveFile();
      onMessageSent?.();
    } else if (error) {
      // Error already handled by useMessageSender hook, just show toast
      toast.error(`? Falha no envio: ${error}`);
      
      // ?? CALLBACK PARA FALHA
      onMessageSuccess?.(sendData, false);
    }
  };

  const handleKeyPress = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  };

  const getFileIcon = (file: File) => {
    const type = file.type.toLowerCase();
    if (type.startsWith('image/')) return <Image className="w-4 h-4" />;
    if (type.startsWith('video/')) return <Video className="w-4 h-4" />;
    if (type.startsWith('audio/')) return <Music className="w-4 h-4" />;
    return <FileText className="w-4 h-4" />;
  };

  return (
    <div className={`message-sender border-t bg-background dark:bg-background p-4 ${className}`}>
      {/* Preview do arquivo selecionado */}
      {selectedFile && (
        <div className="mb-3 p-3 bg-muted/30 dark:bg-muted/20 rounded-lg border">
          <div className="flex items-start gap-3">
            {/* Preview da imagem ou �cone do arquivo */}
            <div className="flex-shrink-0">
              {previewUrl ? (
                <SafeImage
                  src={previewUrl}
                  alt="Preview"
                  className="w-16 h-16 object-cover rounded-lg"
                  whatsappFallback={
                    <div className="w-16 h-16 bg-muted dark:bg-muted/50 rounded-lg flex items-center justify-center">
                      <Image className="w-6 h-6 text-muted-foreground dark:text-muted-foreground/70" />
                    </div>
                  }
                />
              ) : (
                <div className="w-16 h-16 bg-muted dark:bg-muted/50 rounded-lg flex items-center justify-center">
                  {getFileIcon(selectedFile)}
                </div>
              )}
            </div>
            
            {/* Informa��es do arquivo */}
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm truncate">{selectedFile.name}</p>
              <p className="text-xs text-muted-foreground dark:text-muted-foreground/70">
                {Math.round(selectedFile.size / 1024)} KB
              </p>
              <p className="text-xs text-gray-400">
                {selectedFile.type || 'Tipo desconhecido'}
              </p>
              {selectedFile.type.startsWith('audio/') && (
                <div className="flex items-center gap-2 mt-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={isPTT ? 'default' : 'outline'}
                    onClick={() => setIsPTT((v) => !v)}
                    className="h-7 px-2 text-xs"
                    title="Enviar como mensagem de voz (PTT)"
                  >
                    <Mic className="w-3 h-3 mr-1" />
                    {isPTT ? 'PTT Ativo' : 'PTT Inativo'}
                  </Button>
                </div>
              )}
            </div>
            
            {/* Bot�o remover */}
            <Button 
              onClick={handleRemoveFile}
              size="sm" 
              variant="ghost"
              className="flex-shrink-0"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Preview da grava��o (antes de anexar) */}
      {!selectedFile && recordedUrl && (
        <div className="mb-3 p-3 bg-muted/30 dark:bg-muted/20 rounded-lg border">
          <div className="flex items-center gap-3">
            <audio src={recordedUrl} controls className="flex-1" />
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={discardRecording}>Descartar</Button>
              <Button size="sm" onClick={acceptRecording}>Anexar</Button>
            </div>
          </div>
          <div className="flex items-center gap-3 mt-2">
            <Button
              type="button"
              size="sm"
              variant={isPTT ? 'default' : 'outline'}
              onClick={() => setIsPTT((v) => !v)}
              className="h-7 px-2 text-xs"
              title="Enviar como mensagem de voz (PTT)"
            >
              <Mic className="w-3 h-3 mr-1" />
              {isPTT ? 'PTT Ativo' : 'PTT Inativo'}
            </Button>
            <span className="text-xs text-muted-foreground dark:text-muted-foreground/70">{Math.floor(recordingMs/1000)}s</span>
          </div>
        </div>
      )}

      {/* Input de mensagem */}
      <div className="flex items-end gap-2">
        {/* Campo de texto */}
        <div className="flex-1">
          <Input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder={
              selectedFile 
                ? "Adicionar legenda (opcional)..." 
                : "Digite sua mensagem..."
            }
            disabled={isSending || disabled}
            className="resize-none"
          />
        </div>

        {/* Bot�o anexar arquivo */}
        <Button
          onClick={() => fileInputRef.current?.click()}
          variant="outline"
          size="icon"
          disabled={isSending || disabled}
          title="Anexar arquivo"
        >
          <Paperclip className="w-4 h-4" />
        </Button>

        {/* Bot�o gravar �udio (PTT) + controles */}
        {!isRecording && !isPaused ? (
          <Button
            onClick={toggleRecording}
            variant="outline"
            size="icon"
            disabled={isSending || disabled || Boolean(recordedUrl)}
            title="Gravar �udio"
          >
            <Mic className="w-4 h-4" />
          </Button>
        ) : (
          <div className="flex items-center gap-2">
            <Button
              onClick={isPaused ? resumeRecording : pauseRecording}
              variant="outline"
              size="sm"
            >
              {isPaused ? 'Retomar' : 'Pausar'}
            </Button>
            <Button onClick={stopRecording} size="sm" className="bg-red-600 hover:bg-red-700">Parar</Button>
            <div className="flex items-center gap-2 text-xs text-red-600">
              <span className="inline-block w-2 h-2 rounded-full bg-red-600 animate-pulse" />
              {Math.floor(recordingMs / 1000)}s
              <div className="mx-2 h-2 w-16 bg-red-100 rounded overflow-hidden">
                <div className="h-2 bg-red-500" style={{ width: `${Math.max(8, level*100)}%` }} />
              </div>
            </div>
          </div>
        )}

        {/* Bot�o enviar */}
        <Button
          onClick={handleSend}
          disabled={
            (!message.trim() && !selectedFile) || 
            isSending || 
            disabled ||
            !instance ||
            !selectedJid
          }
          className="flex items-center gap-2"
        >
          {isSending ? (
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
          ) : (
            <Send className="w-4 h-4" />
          )}
          {isSending ? 'Enviando...' : 'Enviar'}
        </Button>
      </div>

      {/* Input de arquivo oculto */}
      <input
        ref={fileInputRef}
        type="file"
        onChange={handleFileSelect}
        className="hidden"
        // Sem restrição de accept para permitir todos os tipos de documentos (XLSX, ZIP, etc)
        // O código já detecta image/, video/, audio/ e trata o resto como document
      />

      {/* Input de �udio oculto (atalho) */}
      <input
        ref={audioInputRef}
        type="file"
        onChange={handleAudioSelect}
        className="hidden"
        accept="audio/*"
      />

      {/* Status de grava��o / erros */}
      {isRecording && (
        <div className="mt-2 text-xs text-red-600 flex items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full bg-red-600 animate-pulse" />
          Gravando... {Math.floor(recordingMs / 1000)}s
        </div>
      )}
      {micError && (
        <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-red-600 text-sm">
          ??? {micError}
        </div>
      )}

      {/* Exibir erro se houver */}
      {error && (
        <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-red-600 text-sm">
          ? {error}
        </div>
      )}
      {micError && (
        <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-red-600 text-sm">
          ??? {micError}
        </div>
      )}
    </div>
  );
}

