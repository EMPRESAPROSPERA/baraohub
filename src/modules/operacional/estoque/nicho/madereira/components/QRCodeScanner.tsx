import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Camera, X } from 'lucide-react';
import { Alert, AlertDescription } from "@/core/ui/library/alert";

interface QRCodeScannerProps {
  onScanSuccess: (decodedText: string) => void;
  onClose: () => void;
}

const QRCodeScanner = ({ onScanSuccess, onClose }: QRCodeScannerProps) => {
  const [error, setError] = useState<string>('');
  const [scanning, setScanning] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const isInitializedRef = useRef(false);

  useEffect(() => {
    if (isInitializedRef.current) return;
    isInitializedRef.current = true;

    const scanner = new Html5Qrcode('qr-reader');
    scannerRef.current = scanner;

    return () => {
      if (scannerRef.current?.isScanning) {
        scannerRef.current.stop().catch(console.error);
      }
    };
  }, []);

  const startScanning = async () => {
    try {
      setError('');
      setScanning(true);

      await scannerRef.current?.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 }
        },
        (decodedText) => {
          onScanSuccess(decodedText);
          stopScanning();
        },
        () => {
          // Silenciar erros de não leitura
        }
      );
    } catch (err: unknown) {
      setError('Erro ao acessar a câmera. Verifique as permissões.');
      setScanning(false);
    }
  };

  const stopScanning = async () => {
    try {
      if (scannerRef.current?.isScanning) {
        await scannerRef.current.stop();
      }
      setScanning(false);
    } catch (err) {
      console.error('Erro ao parar scanner:', err);
    }
  };

  const handleClose = async () => {
    await stopScanning();
    onClose();
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>Escanear QR Code</CardTitle>
            <CardDescription>
              Posicione o QR Code do produto na área de leitura
            </CardDescription>
          </div>
          <Button variant="ghost" size="icon" onClick={handleClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div 
          id="qr-reader" 
          className="w-full rounded-lg overflow-hidden border"
          style={{ minHeight: '300px' }}
        />

        {!scanning ? (
          <Button onClick={startScanning} className="w-full">
            <Camera className="h-4 w-4 mr-2" />
            Iniciar Scanner
          </Button>
        ) : (
          <Button onClick={stopScanning} variant="outline" className="w-full">
            Parar Scanner
          </Button>
        )}
      </CardContent>
    </Card>
  );
};

export default QRCodeScanner;
