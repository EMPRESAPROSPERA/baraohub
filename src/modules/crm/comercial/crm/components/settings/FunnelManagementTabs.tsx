
import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { CRMKanban } from '../kanban/CRMKanban';
import { FunnelManagement } from './FunnelManagement';
import { CreateFunnelForm } from './CreateFunnelForm';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Plus, Settings } from 'lucide-react';

export const FunnelManagementTabs = () => {
  const [isCreateFunnelOpen, setIsCreateFunnelOpen] = useState(false);

  return (
    <div className="h-full flex flex-col min-h-0 p-4">
      <Tabs defaultValue="kanban" className="w-full h-full flex flex-col min-h-0">
        <TabsList className="grid w-full grid-cols-2 bg-gradient-to-r from-slate-100 to-slate-200 border border-slate-300/60 shadow-sm flex-shrink-0 mb-3 h-9 rounded-xl">
          <TabsTrigger 
            value="kanban" 
            className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200 text-xs"
          >
            ?? Visualizar Kanban
          </TabsTrigger>
          <TabsTrigger 
            value="manage" 
            className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200 text-xs"
          >
            ?? Gerenciar Funis
          </TabsTrigger>
        </TabsList>

        <TabsContent value="kanban" className="mt-0 flex-1 min-h-0 h-full overflow-hidden px-0">
          <div className="h-full overflow-hidden bg-gradient-to-br from-muted/30 dark:from-muted/20/50 to-white rounded-xl border border-border/60 dark:border-border/40 shadow-sm">
            <CRMKanban />
          </div>
        </TabsContent>

        <TabsContent value="manage" className="mt-0 flex-1 min-h-0 overflow-y-auto px-0">
          <div className="space-y-6 bg-gradient-to-br from-muted/30 dark:from-muted/20/50 to-white rounded-xl border border-border/60 dark:border-border/40 shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  Gerenciar Funis
                </h2>
                <p className="text-sm text-muted-foreground dark:text-muted-foreground/80 mt-1">
                  Crie e configure seus funis de vendas
                </p>
              </div>
              <Button 
                onClick={() => setIsCreateFunnelOpen(true)}
                className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white shadow-md hover:shadow-lg transition-all duration-200 h-10 px-6 rounded-xl"
              >
                <Plus className="h-4 w-4 mr-2" />
                Novo Funil
              </Button>
            </div>
            
            <FunnelManagement />
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={isCreateFunnelOpen} onOpenChange={setIsCreateFunnelOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Criar Novo Funil</DialogTitle>
          </DialogHeader>
          <CreateFunnelForm onSuccess={() => setIsCreateFunnelOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
};
