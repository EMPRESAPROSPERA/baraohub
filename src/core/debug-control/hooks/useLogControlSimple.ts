import { useState } from 'react';

// Versão simplificada para debug do problema useState
export const useLogControlSimple = () => {
  const [isActive, setIsActive] = useState(false);
  
  return {
    isActive,
    toggle: () => setIsActive(!isActive)
  };
};
