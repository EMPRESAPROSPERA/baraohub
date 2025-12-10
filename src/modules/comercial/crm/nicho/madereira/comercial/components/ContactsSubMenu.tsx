/**
 * ContactsSubMenu - Submenu para filtrar entre Contatos, Leads e Clientes
 */

import React, { useMemo } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Contact, UserCog, UserPlus } from 'lucide-react';
import WhatsAppContactsList from '@/modules/plataforma/atendimento/_base/components/WhatsAppContactsList';
import LeadsList from '@/modules/plataforma/atendimento/_base/components/LeadsList';
import CustomerManager from '@/modules/comercial/crm/nicho/madereira/components/CustomerManager';

type ContactSubType = 'contacts' | 'leads' | 'customers';

export const ContactsSubMenu: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  
  // Determinar sub-tab ativa baseada na URL ou query params
  const activeSubTab = useMemo<ContactSubType>(() => {
    // Primeiro, verificar query params
    const tabParam = searchParams.get('tab');
    if (tabParam === 'leads' || tabParam === 'customers' || tabParam === 'contacts') {
      return tabParam as ContactSubType;
    }
    
    // Depois, verificar path (compatibilidade com rotas antigas)
    const pathParts = location.pathname.split('/').filter(Boolean);
    const lastPart = pathParts[pathParts.length - 1];
    
    if (lastPart === 'leads') {
      return 'leads';
    } else if (lastPart === 'clientes') {
      return 'customers';
    }
    // Default: contatos
    return 'contacts';
  }, [location.pathname, searchParams]);
  
  const handleSubTabChange = (value: string) => {
    const subType = value as ContactSubType;
    // Atualizar query params para manter estado na URL
    const newSearchParams = new URLSearchParams(searchParams);
    if (subType === 'contacts') {
      newSearchParams.delete('tab');
    } else {
      newSearchParams.set('tab', subType);
    }
    navigate(`/comercial/contatos?${newSearchParams.toString()}`, { replace: true });
  };

  return (
    <div className="h-full flex flex-col">
      <Tabs value={activeSubTab} onValueChange={handleSubTabChange} className="h-full flex flex-col">
        <div className="border-b border-border bg-card px-6 py-3">
          <TabsList className="inline-flex h-auto w-auto">
            <TabsTrigger 
              value="contacts" 
              className="flex items-center gap-2 whitespace-nowrap min-w-fit px-4"
            >
              <Contact className="h-4 w-4 flex-shrink-0" />
              <span>Contatos WhatsApp</span>
            </TabsTrigger>
            <TabsTrigger 
              value="leads" 
              className="flex items-center gap-2 whitespace-nowrap min-w-fit px-4"
            >
              <UserCog className="h-4 w-4 flex-shrink-0" />
              <span>Leads</span>
            </TabsTrigger>
            <TabsTrigger 
              value="customers" 
              className="flex items-center gap-2 whitespace-nowrap min-w-fit px-4"
            >
              <UserPlus className="h-4 w-4 flex-shrink-0" />
              <span>Clientes</span>
            </TabsTrigger>
          </TabsList>
        </div>

        <div className="flex-1 overflow-hidden">
          <TabsContent value="contacts" className="h-full m-0 mt-0">
            <div className="h-full">
              <WhatsAppContactsList />
            </div>
          </TabsContent>

          <TabsContent value="leads" className="h-full m-0 mt-0">
            <div className="h-full">
              <LeadsList />
            </div>
          </TabsContent>

          <TabsContent value="customers" className="h-full m-0 mt-0">
            <div className="h-full">
              <CustomerManager />
            </div>
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
};

