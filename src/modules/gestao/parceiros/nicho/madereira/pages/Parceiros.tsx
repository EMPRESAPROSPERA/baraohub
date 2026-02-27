
import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { PartnerCommissionDashboard } from '../components/partners/PartnerCommissionDashboard';
import { PartnerCRM } from '../components/partners/PartnerCRM';
import { PartnerDocuments } from '../components/partners/PartnerDocuments';
import { BarChart3, FileText, Handshake } from 'lucide-react';

const Parceiros = () => {
  const [activeTab, setActiveTab] = useState('dashboard');

  return (
    <div className="h-[calc(100vh-6rem)] bg-gradient-to-br from-muted/30 dark:from-muted/20 via-background dark:via-background to-muted/30 dark:to-muted/20 mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-border/60 dark:border-border/40">
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-border/60 dark:border-border/40 bg-gradient-to-r from-accent/20 dark:from-accent/10 via-background dark:via-background to-accent/20 dark:to-accent/10">
        <div>
          <h1 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Parceiros
          </h1>
          <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
            Portal do parceiro - Dashboard e CRM
          </p>
        </div>
      </div>
      
      {/* Content */}
      <div className="flex-1 min-h-0 bg-card/50 dark:bg-card/30 p-4">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
          <TabsList className="grid w-full grid-cols-3 bg-gradient-to-r from-slate-100 to-slate-200 border border-slate-300/60 shadow-sm flex-shrink-0 mb-3 h-9 rounded-xl">
            <TabsTrigger 
              value="dashboard" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
            >
              <BarChart3 className="h-3 w-3" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger 
              value="crm" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
            >
              <Handshake className="h-3 w-3" />
              CRM
            </TabsTrigger>
            <TabsTrigger 
              value="documents" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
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
            <PartnerDocuments />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Parceiros;
