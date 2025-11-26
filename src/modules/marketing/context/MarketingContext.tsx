import { createContext, useContext, useState, ReactNode } from 'react';

interface MarketingContextType {
  selectedCopy: string;
  setSelectedCopy: (copy: string) => void;
  navigateToCreatives: () => void;
  creativesTabTrigger: (() => void) | null;
  setCreativesTabTrigger: (trigger: (() => void) | null) => void;
  miningSearchTerm: string;
  setMiningSearchTerm: (term: string) => void;
  navigateToMining: () => void;
  miningTabTrigger: (() => void) | null;
  setMiningTabTrigger: (trigger: (() => void) | null) => void;
}

const MarketingContext = createContext<MarketingContextType | undefined>(undefined);

export const MarketingProvider = ({ children }: { children: ReactNode }) => {
  const [selectedCopy, setSelectedCopy] = useState<string>('');
  const [creativesTabTrigger, setCreativesTabTrigger] = useState<(() => void) | null>(null);
  const [miningSearchTerm, setMiningSearchTerm] = useState<string>('');
  const [miningTabTrigger, setMiningTabTrigger] = useState<(() => void) | null>(null);

  const navigateToCreatives = () => {
    if (creativesTabTrigger) {
      creativesTabTrigger();
    }
  };

  const navigateToMining = () => {
    if (miningTabTrigger) {
      miningTabTrigger();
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
        miningSearchTerm,
        setMiningSearchTerm,
        navigateToMining,
        miningTabTrigger,
        setMiningTabTrigger,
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
