import { Suspense, lazy, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Button } from "@/core/ui/library/button";
import { AreaChart, ArrowLeft, BarChart3, CalendarClock, Compass, ImagePlus, Megaphone, PenLine, Radar, SearchCheck } from "lucide-react";
import { FormLoadingSkeleton, ListLoadingSkeleton, MarketingLoadingSkeleton } from "@/modules/comercial/marketing/nicho/madereira/components/LoadingFallback";
import { MarketingProvider, useMarketing } from "@/modules/comercial/marketing/nicho/madereira/context/MarketingContext";

// Lazy loading dos componentes
const MarketingDashboard = lazy(() => import("@/modules/comercial/marketing/nicho/madereira/components/MarketingDashboard"));
const MktPlanner = lazy(() => import("@/modules/comercial/marketing/nicho/madereira/components/MktPlanner"));
const ContentMiningAI = lazy(() => import("@/modules/comercial/marketing/nicho/madereira/components/ContentMiningAI"));
const AICopywriter = lazy(() => import("@/modules/comercial/marketing/nicho/madereira/components/AICopywriter"));
const AICreatives = lazy(() => import("@/modules/comercial/marketing/nicho/madereira/components/AICreatives"));
const PostCalendar = lazy(() => import("@/modules/comercial/marketing/nicho/madereira/components/PostCalendar"));
const LiveCampaigns = lazy(() => import("@/modules/comercial/marketing/nicho/madereira/components/LiveCampaigns"));
const MarketingKPIs = lazy(() => import("@/modules/comercial/marketing/nicho/madereira/components/MarketingKPIs"));
const TrackingSettings = lazy(() => import("@/modules/comercial/marketing/nicho/madereira/components/TrackingSettings"));

const Marketing = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("dashboard");

  return (
    <MarketingProvider>
      <MarketingContent activeTab={activeTab} setActiveTab={setActiveTab} navigate={navigate} />
    </MarketingProvider>
  );
};

const MarketingContent = ({ activeTab, setActiveTab, navigate }: unknown) => {
  const { setCreativesTabTrigger, setMiningTabTrigger, setCopyTabTrigger, setCalendarTabTrigger } = useMarketing();

  useEffect(() => {
    setCreativesTabTrigger(() => () => setActiveTab("criativos"));
    setMiningTabTrigger(() => () => setActiveTab("garimpo"));
    setCopyTabTrigger(() => () => setActiveTab("copy"));
    setCalendarTabTrigger(() => () => setActiveTab("calendario"));
  }, [setActiveTab, setCreativesTabTrigger, setMiningTabTrigger, setCopyTabTrigger, setCalendarTabTrigger]);

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => navigate('/home')}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Voltar
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Marketing & Campanhas</h1>
          <p className="text-muted-foreground">Execute, acompanhe e otimize seu marketing com IA</p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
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
          <Suspense fallback={<MarketingLoadingSkeleton />}>
            <MarketingDashboard />
          </Suspense>
        </TabsContent>

        <TabsContent value="planejamento">
          <Suspense fallback={<FormLoadingSkeleton />}>
            <MktPlanner />
          </Suspense>
        </TabsContent>

        <TabsContent value="garimpo">
          <Suspense fallback={<FormLoadingSkeleton />}>
            <ContentMiningAI />
          </Suspense>
        </TabsContent>

        <TabsContent value="copy">
          <Suspense fallback={<FormLoadingSkeleton />}>
            <AICopywriter />
          </Suspense>
        </TabsContent>

        <TabsContent value="criativos">
          <Suspense fallback={<FormLoadingSkeleton />}>
            <AICreatives />
          </Suspense>
        </TabsContent>

        <TabsContent value="calendario">
          <Suspense fallback={<ListLoadingSkeleton />}>
            <PostCalendar />
          </Suspense>
        </TabsContent>

        <TabsContent value="campanhas">
          <Suspense fallback={<ListLoadingSkeleton />}>
            <LiveCampaigns />
          </Suspense>
        </TabsContent>

        <TabsContent value="metricas">
          <Suspense fallback={<MarketingLoadingSkeleton />}>
            <MarketingKPIs />
          </Suspense>
        </TabsContent>

        <TabsContent value="rastreamento">
          <Suspense fallback={<FormLoadingSkeleton />}>
            <TrackingSettings />
          </Suspense>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Marketing;
