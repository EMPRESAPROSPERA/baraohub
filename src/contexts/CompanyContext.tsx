import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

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

export const CompanyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [company, setCompany] = useState<Company | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCompanyData = async () => {
      try {
        setLoading(true);
        
        // Buscar dados do usuário e empresa
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select(`
            company_id,
            companies (
              id,
              name,
              code
            )
          `)
          .eq('user_id', (await supabase.auth.getUser()).data.user?.id)
          .single();

        if (profileError) {
          throw profileError;
        }

        if (profileData?.companies) {
          setCompany(profileData.companies as Company);
        }
      } catch (error) {
        console.error('Erro ao carregar dados da empresa:', error);
        setError('Erro ao carregar dados da empresa');
      } finally {
        setLoading(false);
      }
    };

    fetchCompanyData();
  }, []);

  // Aplicar tema da empresa em tempo real
  useEffect(() => {
    if (company?.code) {
      document.documentElement.setAttribute('data-company', company.code);
    } else {
      document.documentElement.removeAttribute('data-company');
    }
  }, [company]);

  return (
    <CompanyContext.Provider value={{ company, loading, error }}>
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