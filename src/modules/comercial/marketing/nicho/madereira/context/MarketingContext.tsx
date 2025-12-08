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
  copyTitle: string;
  setCopyTitle: (title: string) => void;
  navigateToCopy: () => void;
  copyTabTrigger: (() => void) | null;
  setCopyTabTrigger: (trigger: (() => void) | null) => void;
  selectedCreative: { imageUrl?: string; caption: string; hashtags: string } | null;
  setSelectedCreative: (creative: { imageUrl?: string; caption: string; hashtags: string } | null) => void;
  navigateToCalendar: () => void;
  calendarTabTrigger: (() => void) | null;
  setCalendarTabTrigger: (trigger: (() => void) | null) => void;
  plannerProductInfo: string;
  setPlannerProductInfo: (info: string) => void;
}

const MarketingContext = createContext<MarketingContextType | undefined>(undefined);

export const MarketingProvider = ({ children }: { children: ReactNode }) => {
  const [selectedCopy, setSelectedCopy] = useState<string>('');
  const [creativesTabTrigger, setCreativesTabTrigger] = useState<(() => void) | null>(null);
  const [miningSearchTerm, setMiningSearchTerm] = useState<string>('');
  const [miningTabTrigger, setMiningTabTrigger] = useState<(() => void) | null>(null);
  const [copyTitle, setCopyTitle] = useState<string>('');
  const [copyTabTrigger, setCopyTabTrigger] = useState<(() => void) | null>(null);
  const [selectedCreative, setSelectedCreative] = useState<{ imageUrl?: string; caption: string; hashtags: string } | null>(null);
  const [calendarTabTrigger, setCalendarTabTrigger] = useState<(() => void) | null>(null);
  const [plannerProductInfo, setPlannerProductInfo] = useState<string>('');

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

  const navigateToCopy = () => {
    if (copyTabTrigger) {
      copyTabTrigger();
    }
  };

  const navigateToCalendar = () => {
    if (calendarTabTrigger) {
      calendarTabTrigger();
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
        copyTitle,
        setCopyTitle,
        navigateToCopy,
        copyTabTrigger,
        setCopyTabTrigger,
        selectedCreative,
        setSelectedCreative,
        navigateToCalendar,
        calendarTabTrigger,
        setCalendarTabTrigger,
        plannerProductInfo,
        setPlannerProductInfo,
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
