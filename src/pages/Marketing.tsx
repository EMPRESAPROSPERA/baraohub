import { lazy, Suspense } from "react";
import { useNavigate } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { ArrowLeft, BarChart3, Compass, SearchCheck, PenLine, ImagePlus, CalendarClock, Megaphone, AreaChart, Radar } from "lucide-react";
import { MarketingLoadingSkeleton, FormLoadingSkeleton, ListLoadingSkeleton } from "@/components/marketing/LoadingFallback";

// Lazy loading dos componentes
const MarketingDashboard = lazy(() => import("@/components/marketing/MarketingDashboard"));
const MktPlanner = lazy(() => import("@/components/marketing/MktPlanner"));
const ContentMiningAI = lazy(() => import("@/components/marketing/ContentMiningAI"));
const AICopywriter = lazy(() => import("@/components/marketing/AICopywriter"));
const AICreatives = lazy(() => import("@/components/marketing/AICreatives"));
const PostCalendar = lazy(() => import("@/components/marketing/PostCalendar"));
const LiveCampaigns = lazy(() => import("@/components/marketing/LiveCampaigns"));
const MarketingKPIs = lazy(() => import("@/components/marketing/MarketingKPIs"));
const TrackingSettings = lazy(() => import("@/components/marketing/TrackingSettings"));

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
