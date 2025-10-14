import React, { createContext, useContext } from 'react';

interface Company {
  id: string;
  name: string;
  code: string;
}

interface CompanyContextType {
  company: Company | null;
  loading: boolean;
  error: string | null;
}

const CompanyContext = createContext<CompanyContextType | undefined>(undefined);

// Este contexto foi simplificado - agora usamos useCompanyScope globalmente
export const CompanyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <CompanyContext.Provider value={{ company: null, loading: false, error: null }}>
      {children}
    </CompanyContext.Provider>
  );
};

export const useCompany = () => {
  const context = useContext(CompanyContext);
  if (context === undefined) {
    throw new Error('useCompany deve ser usado dentro de um CompanyProvider');
  }
  return context;
};