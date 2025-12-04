/**
 * AudioRecorder - Gravação de áudio com formato compatível com WhatsApp
 * 
 * Estratégia:
 * 1. Tenta MediaRecorder em OGG/Opus (ideal para WhatsApp)
 * 2. Fallback para conversão WebM → OGG no cliente
 * 3. Suporte para waveform visual
 */

class AudioRecorder {
  constructor() {
    this.mediaRecorder = null;
    this.audioChunks = [];
    this.stream = null;
    this.isRecording = false;
    this.supportedMimeType = null;
    this.needsConversion = false;
    
    // Callbacks
    this.onStart = null;
    this.onStop = null;
    this.onData = null;
    this.onError = null;
    this.onConversionStart = null;
    this.onConversionEnd = null;
  }

  /**
   * Detecta o melhor formato de áudio suportado pelo navegador
   * Prioriza formatos compatíveis com WhatsApp
   */
  detectSupportedFormat() {
    // Ordem de preferência: OGG > MP4 > WAV > WebM (precisa conversão)
    const mimeTypes = [
      { type: 'audio/ogg; codecs=opus', ext: 'ogg', needsConversion: false },
      { type: 'audio/ogg', ext: 'ogg', needsConversion: false },
      { type: 'audio/mp4', ext: 'm4a', needsConversion: false },
      { type: 'audio/wav', ext: 'wav', needsConversion: false },
      { type: 'audio/webm; codecs=opus', ext: 'webm', needsConversion: true },
      { type: 'audio/webm', ext: 'webm', needsConversion: true }
    ];

    for (const format of mimeTypes) {
      if (MediaRecorder.isTypeSupported(format.type)) {
        this.supportedMimeType = format.type;
        this.needsConversion = format.needsConversion;
        console.log(`🎤 Formato detectado: ${format.type} ${format.needsConversion ? '(precisa conversão)' : '(compatível)'}`);
        return format;
      }
    }

    throw new Error('Nenhum formato de áudio suportado pelo navegador');
  }

  /**
   * Inicia a gravação de áudio
   */
  async startRecording() {
    try {
      if (this.isRecording) {
        throw new Error('Gravação já está em andamento');
      }

      // Detecta formato suportado
      const format = this.detectSupportedFormat();
      
      // Solicita acesso ao microfone
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 48000, // Boa qualidade para voz
        }
      });

      // Configura MediaRecorder
      this.mediaRecorder = new MediaRecorder(this.stream, {
        mimeType: this.supportedMimeType,
        audioBitsPerSecond: 32000 // 32kbps é suficiente para voz
      });

      this.audioChunks = [];

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.audioChunks.push(event.data);
        }
      };

      this.mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(this.audioChunks, { 
          type: this.supportedMimeType 
        });

        try {
          let finalBlob = audioBlob;
          let finalMimeType = this.supportedMimeType;

          // Backend já faz conversão automática, enviamos formato original
          console.log('📤 Enviando áudio original para backend (conversão automática)');

          // Gera nome do arquivo
          const ext = finalMimeType.includes('ogg') ? 'ogg' : 
                     finalMimeType.includes('mp4') ? 'm4a' : 
                     finalMimeType.includes('wav') ? 'wav' : 'audio';
          
          const fileName = `voice-${new Date().toISOString().replace(/[:.]/g, '-')}.${ext}`;

          if (this.onData) {
            this.onData({
              blob: finalBlob,
              mimeType: finalMimeType,
              fileName: fileName,
              size: finalBlob.size,
              duration: this.getRecordingDuration()
            });
          }

        } catch (error) {
          console.error('Erro no processamento do áudio:', error);
          if (this.onError) this.onError(error);
        }

        this.cleanup();
      };

      this.mediaRecorder.onerror = (error) => {
        console.error('Erro no MediaRecorder:', error);
        if (this.onError) this.onError(error);
        this.cleanup();
      };

      // Inicia gravação
      this.mediaRecorder.start();
      this.isRecording = true;
      this.recordingStartTime = Date.now();

      if (this.onStart) this.onStart(format);

      console.log(`🎙️ Gravação iniciada em ${format.type}`);

    } catch (error) {
      console.error('Erro ao iniciar gravação:', error);
      if (this.onError) this.onError(error);
      this.cleanup();
    }
  }

  /**
   * Para a gravação
   */
  stopRecording() {
    if (!this.isRecording || !this.mediaRecorder) {
      console.warn('Nenhuma gravação ativa para parar');
      return;
    }

    this.mediaRecorder.stop();
    this.isRecording = false;

    if (this.onStop) this.onStop();
    console.log('⏹️ Gravação parada');
  }


  /**
   * Calcula duração da gravação
   */
  getRecordingDuration() {
    return this.recordingStartTime ? Date.now() - this.recordingStartTime : 0;
  }

  /**
   * Limpa recursos
   */
  cleanup() {
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
    
    this.mediaRecorder = null;
    this.audioChunks = [];
    this.isRecording = false;
    this.recordingStartTime = null;
  }

  /**
   * Verifica se o navegador suporta gravação de áudio
   */
  static isSupported() {
    return !!(navigator.mediaDevices && 
              navigator.mediaDevices.getUserMedia && 
              window.MediaRecorder &&
              MediaRecorder.isTypeSupported);
  }

  /**
   * Lista formatos suportados pelo navegador (para debug)
   */
  static getSupportedFormats() {
    const formats = [
      'audio/ogg; codecs=opus',
      'audio/ogg',
      'audio/mp4',
      'audio/wav',
      'audio/webm; codecs=opus',
      'audio/webm'
    ];

    return formats.filter(format => MediaRecorder.isTypeSupported(format));
  }
}

export default AudioRecorder;
