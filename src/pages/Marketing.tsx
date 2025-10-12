import { useNavigate } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { ArrowLeft, BarChart3, Compass, SearchCheck, PenLine, ImagePlus, CalendarClock, Megaphone, AreaChart, Radar } from "lucide-react";
import MarketingDashboard from "@/components/marketing/MarketingDashboard";
import MktPlanner from "@/components/marketing/MktPlanner";
import ContentMiningAI from "@/components/marketing/ContentMiningAI";
import AICopywriter from "@/components/marketing/AICopywriter";
import AICreatives from "@/components/marketing/AICreatives";
import PostCalendar from "@/components/marketing/PostCalendar";
import LiveCampaigns from "@/components/marketing/LiveCampaigns";
import MarketingKPIs from "@/components/marketing/MarketingKPIs";
import TrackingSettings from "@/components/marketing/TrackingSettings";

const Marketing = () => {
  const navigate = useNavigate();

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard')}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Voltar
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Marketing & Campanhas</h1>
          <p className="text-muted-foreground">Execute, acompanhe e otimize seu marketing com IA</p>
        </div>
      </div>

      <Tabs defaultValue="dashboard" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3 lg:grid-cols-9 gap-1">
          <TabsTrigger value="dashboard" className="text-xs">
            <BarChart3 className="h-4 w-4 mr-1" />
            <span className="hidden sm:inline">Dashboard</span>
          </TabsTrigger>
          <TabsTrigger value="planejamento" className="text-xs">
            <Compass className="h-4 w-4 mr-1" />
            <span className="hidden sm:inline">Planejar</span>
          </TabsTrigger>
          <TabsTrigger value="garimpo" className="text-xs">
            <SearchCheck className="h-4 w-4 mr-1" />
            <span className="hidden sm:inline">Garimpo</span>
          </TabsTrigger>
          <TabsTrigger value="copy" className="text-xs">
            <PenLine className="h-4 w-4 mr-1" />
            <span className="hidden sm:inline">Copy</span>
          </TabsTrigger>
          <TabsTrigger value="criativos" className="text-xs">
            <ImagePlus className="h-4 w-4 mr-1" />
            <span className="hidden sm:inline">Criativos</span>
          </TabsTrigger>
          <TabsTrigger value="calendario" className="text-xs">
            <CalendarClock className="h-4 w-4 mr-1" />
            <span className="hidden sm:inline">Calendário</span>
          </TabsTrigger>
          <TabsTrigger value="campanhas" className="text-xs">
            <Megaphone className="h-4 w-4 mr-1" />
            <span className="hidden sm:inline">Campanhas</span>
          </TabsTrigger>
          <TabsTrigger value="metricas" className="text-xs">
            <AreaChart className="h-4 w-4 mr-1" />
            <span className="hidden sm:inline">Métricas</span>
          </TabsTrigger>
          <TabsTrigger value="rastreamento" className="text-xs">
            <Radar className="h-4 w-4 mr-1" />
            <span className="hidden sm:inline">Tracking</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard">
          <MarketingDashboard />
        </TabsContent>

        <TabsContent value="planejamento">
          <MktPlanner />
        </TabsContent>

        <TabsContent value="garimpo">
          <ContentMiningAI />
        </TabsContent>

        <TabsContent value="copy">
          <AICopywriter />
        </TabsContent>

        <TabsContent value="criativos">
          <AICreatives />
        </TabsContent>

        <TabsContent value="calendario">
          <PostCalendar />
        </TabsContent>

        <TabsContent value="campanhas">
          <LiveCampaigns />
        </TabsContent>

        <TabsContent value="metricas">
          <MarketingKPIs />
        </TabsContent>

        <TabsContent value="rastreamento">
          <TrackingSettings />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Marketing;
