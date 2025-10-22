
import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CRMKanban } from '../kanban/CRMKanban';
import { FunnelManagement } from './FunnelManagement';
import { CreateFunnelForm } from './CreateFunnelForm';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Plus, Settings } from 'lucide-react';

export const FunnelManagementTabs = () => {
  const [isCreateFunnelOpen, setIsCreateFunnelOpen] = useState(false);

  return (
    <div className="space-y-6">
      <Tabs defaultValue="kanban" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mp-glass-card">
          <TabsTrigger value="kanban" className="mp-glass-button">
            📋 Visualizar Kanban
          </TabsTrigger>
          <TabsTrigger value="manage" className="mp-glass-button">
            ⚙️ Gerenciar Funis
          </TabsTrigger>
        </TabsList>

        <TabsContent value="kanban" className="mt-6">
          <CRMKanban />
        </TabsContent>

        <TabsContent value="manage" className="mt-6">
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold mp-text-gradient">Gerenciar Funis</h2>
                <p className="text-sm mp-text-soft">Crie e configure seus funis de vendas</p>
              </div>
              <Button 
                onClick={() => setIsCreateFunnelOpen(true)}
                className="mp-glass-button"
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
