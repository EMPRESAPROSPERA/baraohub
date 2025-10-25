/**
 * Componente de imagem com alt text contextual automático
 * Garante acessibilidade e conformidade WCAG
 */

import React from 'react';
import { cn } from "@/core/ui/utils";

export interface ImageWithContextProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  context?: 'avatar' | 'logo' | 'product' | 'preview' | 'chart' | 'decorative';
  entityName?: string;
  description?: string;
  fallbackSrc?: string;
}

const generateContextualAltText = (
  context: string, 
  entityName?: string, 
  description?: string
): string => {
  if (context === 'decorative') return '';
  
  const contextMap: Record<string, string> = {
    avatar: entityName ? `Foto de perfil de ${entityName}` : 'Foto de perfil',
    logo: entityName ? `Logo da ${entityName}` : 'Logo da empresa',
    product: entityName ? `Imagem do produto ${entityName}` : 'Imagem do produto',
    preview: description || 'Visualização da imagem',
    chart: description || 'Gráfico com dados estatísticos',
  };

  const baseAlt = contextMap[context] || description || 'Imagem';
  return description ? `${baseAlt}: ${description}` : baseAlt;
};

export const ImageWithContext: React.FC<ImageWithContextProps> = ({
  src,
  context = 'preview',
  entityName,
  description,
  alt,
  fallbackSrc = '/placeholder.svg',
  className,
  onError,
  ...props
}) => {
  const [imgSrc, setImgSrc] = React.useState(src);
  const [hasError, setHasError] = React.useState(false);

  // Gerar alt text automaticamente se não fornecido
  const altText = alt || generateContextualAltText(context, entityName, description);

  const handleError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    if (!hasError) {
      setHasError(true);
      setImgSrc(fallbackSrc);
    }
    onError?.(e);
  };

  React.useEffect(() => {
    setImgSrc(src);
    setHasError(false);
  }, [src]);

  return (
    <img
      {...props}
      src={imgSrc}
      alt={altText}
      className={cn(className)}
      onError={handleError}
      loading="lazy"
    />
  );
};