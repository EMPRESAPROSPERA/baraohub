/**
 * Página principal de Parceiros - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { PartnerCommissionDashboard } from '../components/partners/PartnerCommissionDashboard';
import { PartnerCRM } from '../components/partners/PartnerCRM';
import { BarChart3, FileText, Handshake } from 'lucide-react';

const Parceiros = () => {
  const [activeTab, setActiveTab] = useState('dashboard');

  return (
    <div className="h-[calc(100vh-6rem)] bg-[--color-background] mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-[--color-border]">
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-[--color-border] bg-[--color-card]">
        <div>
          <h1 className="text-lg font-bold text-[--color-foreground]">
            Parceiros
          </h1>
          <p className="text-sm text-[--color-muted-foreground]">
            Portal do parceiro - Dashboard e CRM
          </p>
        </div>
      </div>
      
      {/* Content */}
      <div className="flex-1 min-h-0 bg-[--color-background] p-4">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
          <TabsList className="grid w-full grid-cols-3 bg-[--color-muted] border border-[--color-border] shadow-sm flex-shrink-0 mb-3 h-9 rounded-xl">
            <TabsTrigger 
              value="dashboard" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-[--color-primary] data-[state=active]:text-white rounded-lg font-medium transition-all duration-200"
            >
              <BarChart3 className="h-3 w-3" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger 
              value="crm" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-[--color-primary] data-[state=active]:text-white rounded-lg font-medium transition-all duration-200"
            >
              <Handshake className="h-3 w-3" />
              CRM
            </TabsTrigger>
            <TabsTrigger 
              value="documents" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-[--color-primary] data-[state=active]:text-white rounded-lg font-medium transition-all duration-200"
            >
              <FileText className="h-3 w-3" />
              Documentos
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="mt-0 flex-1 min-h-0 overflow-auto">
            <PartnerCommissionDashboard />
          </TabsContent>

          <TabsContent value="crm" className="mt-0 flex-1 min-h-0 overflow-auto">
            <PartnerCRM />
          </TabsContent>

          <TabsContent value="documents" className="mt-0 flex-1 min-h-0 overflow-auto">
            <div className="text-center py-12 text-[--color-muted-foreground]">
              Gestão de documentos será implementada aqui
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Parceiros;

