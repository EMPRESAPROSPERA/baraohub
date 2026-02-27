/**
 * Hook privado para gerenciar modal de mídia
 */
import { useCallback, useState } from 'react';

export interface MediaModalState {
  isOpen: boolean;
  mediaUrl: string;
  mediaType: 'image' | 'video' | 'audio' | 'document';
  fileName?: string;
}

export const useMediaModal = () => {
  const [mediaModal, setMediaModal] = useState<MediaModalState>({
    isOpen: false,
    mediaUrl: '',
    mediaType: 'image',
  });

  const handleOpenMedia = useCallback((url: string, type: string, fileName?: string) => {
    setMediaModal({
      isOpen: true,
      mediaUrl: url,
      mediaType: type as MediaModalState['mediaType'],
      fileName,
    });
  }, []);

  const handleCloseMedia = useCallback(() => {
    setMediaModal({
      isOpen: false,
      mediaUrl: '',
      mediaType: 'image',
    });
  }, []);

  return {
    mediaModal,
    handleOpenMedia,
    handleCloseMedia,
  };
};

