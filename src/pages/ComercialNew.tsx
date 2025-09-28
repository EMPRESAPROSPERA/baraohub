import React, { useState } from 'react';
import { PageLayout } from '@/components/layout/PageLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { 
  BarChart3, 
  MessageSquare, 
  Users, 
  Target, 
  Send,
  Settings
} from 'lucide-react';
import LiveChatInterface from '@/components/comercial/LiveChatInterface';
import CRMKanban from '@/components/comercial/CRMKanban';
import CommercialIndicators from '@/components/comercial/CommercialIndicators';
import QuotationModule from '@/components/comercial/QuotationModule';
import { CompanyProvider } from '@/contexts/CompanyContext';

const ComercialNew: React.FC = () => {
  const [activeTab, setActiveTab] = useState('indicators');
  const navigate = useNavigate();

  return (
    <CompanyProvider>
      <PageLayout title="Comercial">
        <div className="h-full">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
            <div className="border-b border-border bg-card px-6 py-4">
              <div className="flex items-center justify-between">
                <TabsList className="grid w-fit grid-cols-5">
                  <TabsTrigger value="indicators" className="flex items-center gap-2">
                    <BarChart3 className="h-4 w-4" />
                    Indicadores
                  </TabsTrigger>
                  <TabsTrigger value="crm" className="flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    Vendas (CRM)
                  </TabsTrigger>
                  <TabsTrigger value="quotations" className="flex items-center gap-2">
                    <Target className="h-4 w-4" />
                    Orçamentos
                  </TabsTrigger>
                  <TabsTrigger value="bulk-send" className="flex items-center gap-2">
                    <Send className="h-4 w-4" />
                    Disparo em Massa
                  </TabsTrigger>
                  <TabsTrigger value="live-chat" className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4" />
                    Atendimento Live
                  </TabsTrigger>
                </TabsList>
              
              <div className="flex items-center gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => navigate('/comercial/configuracoes')}
                >
                  <Settings className="h-4 w-4 mr-2" />
                  Configurações
                </Button>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-hidden">
            <TabsContent value="indicators" className="h-full m-0">
              <CommercialIndicators />
            </TabsContent>

            <TabsContent value="crm" className="h-full m-0">
              <CRMKanban />
            </TabsContent>

            <TabsContent value="quotations" className="h-full m-0">
              <QuotationModule />
            </TabsContent>

            <TabsContent value="bulk-send" className="h-full m-0 p-6">
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <Send className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-xl font-semibold mb-2">Disparo em Massa</h3>
                  <p className="text-muted-foreground mb-6">
                    Funcionalidade em desenvolvimento. Em breve você poderá enviar mensagens em massa para seus leads.
                  </p>
                  <Button disabled>
                    Em Breve
                  </Button>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="live-chat" className="h-full m-0">
              <LiveChatInterface />
            </TabsContent>
          </div>
        </Tabs>
        </div>
      </PageLayout>
    </CompanyProvider>
  );
};

export default ComercialNew;