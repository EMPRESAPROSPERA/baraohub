
import { ReactNode } from 'react';
import { Loader } from 'lucide-react';
import { Button } from "@/core/ui/library/button";

interface LoadingButtonProps {
  loading?: boolean;
  children: ReactNode;
  className?: string;
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  onClick?: () => void;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
  'aria-label'?: string;
}

const LoadingButton = ({ 
  loading = false, 
  children, 
  className,
  variant = 'default',
  size = 'default',
  onClick,
  disabled,
  type = 'button',
  'aria-label': ariaLabel,
  ...props 
}: LoadingButtonProps) => {
  return (
    <Button
      type={type}
      variant={variant}
      size={size}
      className={`relative overflow-hidden transition-all duration-300 ${className}`}
      onClick={onClick}
      disabled={disabled || loading}
      aria-label={ariaLabel}
      {...props}
    >
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-r from-mp-lavender to-mp-pastel-blue">
          <Loader className="h-4 w-4 animate-spin text-white" aria-hidden="true" />
        </div>
      )}
      <span className={`transition-opacity duration-300 ${loading ? 'opacity-0' : 'opacity-100'}`}>
        {children}
      </span>
    </Button>
  );
};

export default LoadingButton;


