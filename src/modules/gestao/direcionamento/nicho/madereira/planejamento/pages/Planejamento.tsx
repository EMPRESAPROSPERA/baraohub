
import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { GoalBoard } from '../components/planning/GoalBoard';
import { MilestonesPanel } from '../components/planning/MilestonesPanel';
import { ProgressReport } from '../components/planning/ProgressReport';
import { StrategicRoadmap } from '../components/planning/StrategicRoadmap';
import { Calendar, Map, Target, TrendingUp } from 'lucide-react';

const Planejamento = () => {
  const [activeTab, setActiveTab] = useState('goals');

  return (
    <div className="h-[calc(100vh-6rem)] bg-gradient-to-br from-muted/30 dark:from-muted/20 via-background dark:via-background to-muted/30 dark:to-muted/20 mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-border/60 dark:border-border/40">
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-border/60 dark:border-border/40 bg-gradient-to-r from-accent/20 dark:from-accent/10 via-background dark:via-background to-accent/20 dark:to-accent/10">
        <div>
          <h1 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Planejamento Estratégico
          </h1>
          <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
            Defina e acompanhe suas metas estratégicas
          </p>
        </div>
      </div>
      
      {/* Content */}
      <div className="flex-1 min-h-0 bg-card/50 dark:bg-card/30 p-4">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
          <TabsList className="grid w-full grid-cols-4 bg-gradient-to-r from-slate-100 to-slate-200 border border-slate-300/60 shadow-sm flex-shrink-0 mb-3 h-9 rounded-xl">
            <TabsTrigger 
              value="goals" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
            >
              <Target className="h-3 w-3" />
              Metas
            </TabsTrigger>
            <TabsTrigger 
              value="milestones" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
            >
              <Calendar className="h-3 w-3" />
              Marcos
            </TabsTrigger>
            <TabsTrigger 
              value="progress" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
            >
              <TrendingUp className="h-3 w-3" />
              Progresso
            </TabsTrigger>
            <TabsTrigger 
              value="roadmap" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
            >
              <Map className="h-3 w-3" />
              Roadmap
            </TabsTrigger>
          </TabsList>

          <TabsContent value="goals" className="mt-0 flex-1 min-h-0 overflow-auto">
            <GoalBoard />
          </TabsContent>

          <TabsContent value="milestones" className="mt-0 flex-1 min-h-0 overflow-auto">
            <MilestonesPanel />
          </TabsContent>

          <TabsContent value="progress" className="mt-0 flex-1 min-h-0 overflow-auto">
            <ProgressReport />
          </TabsContent>

          <TabsContent value="roadmap" className="mt-0 flex-1 min-h-0 overflow-auto">
            <StrategicRoadmap />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Planejamento;
