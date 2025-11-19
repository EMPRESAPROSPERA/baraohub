import { createContext, useContext, useState, ReactNode } from 'react';

interface MarketingContextType {
  selectedCopy: string;
  setSelectedCopy: (copy: string) => void;
  navigateToCreatives: () => void;
  creativesTabTrigger: (() => void) | null;
  setCreativesTabTrigger: (trigger: (() => void) | null) => void;
}

const MarketingContext = createContext<MarketingContextType | undefined>(undefined);

export const MarketingProvider = ({ children }: { children: ReactNode }) => {
  const [selectedCopy, setSelectedCopy] = useState<string>('');
  const [creativesTabTrigger, setCreativesTabTrigger] = useState<(() => void) | null>(null);

  const navigateToCreatives = () => {
    if (creativesTabTrigger) {
      creativesTabTrigger();
    }
  };

  return (
    <MarketingContext.Provider
      value={{
        selectedCopy,
        setSelectedCopy,
        navigateToCreatives,
        creativesTabTrigger,
        setCreativesTabTrigger,
      }}
    >
      {children}
    </MarketingContext.Provider>
  );
};

export const useMarketing = () => {
  const context = useContext(MarketingContext);
  if (!context) {
    throw new Error('useMarketing must be used within MarketingProvider');
  }
  return context;
};
