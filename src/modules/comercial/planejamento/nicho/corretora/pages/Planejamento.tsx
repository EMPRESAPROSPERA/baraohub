/**
 * Página principal de Planejamento - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { GoalBoard } from '../components/planning/GoalBoard';
import { MilestonesPanel } from '../components/planning/MilestonesPanel';
import { ProgressReport } from '../components/planning/ProgressReport';
import { StrategicRoadmap } from '../components/planning/StrategicRoadmap';
import { Target, Calendar, TrendingUp, Map } from 'lucide-react';

const Planejamento = () => {
  const [activeTab, setActiveTab] = useState('goals');

  return (
    <div className="h-[calc(100vh-6rem)] bg-[--color-background] mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-[--color-border]">
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-[--color-border] bg-[--color-card]">
        <div>
          <h1 className="text-lg font-bold text-[--color-foreground]">
            Planejamento Estratégico
          </h1>
          <p className="text-sm text-[--color-muted-foreground]">
            Defina e acompanhe suas metas estratégicas
          </p>
        </div>
      </div>
      
      {/* Content */}
      <div className="flex-1 min-h-0 bg-[--color-background] p-4">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
          <TabsList className="grid w-full grid-cols-4 bg-[--color-muted] border border-[--color-border] shadow-sm flex-shrink-0 mb-3 h-9 rounded-xl">
            <TabsTrigger 
              value="goals" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-[--color-primary] data-[state=active]:text-white rounded-lg font-medium transition-all duration-200"
            >
              <Target className="h-3 w-3" />
              Metas
            </TabsTrigger>
            <TabsTrigger 
              value="milestones" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-[--color-primary] data-[state=active]:text-white rounded-lg font-medium transition-all duration-200"
            >
              <Calendar className="h-3 w-3" />
              Marcos
            </TabsTrigger>
            <TabsTrigger 
              value="progress" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-[--color-primary] data-[state=active]:text-white rounded-lg font-medium transition-all duration-200"
            >
              <TrendingUp className="h-3 w-3" />
              Progresso
            </TabsTrigger>
            <TabsTrigger 
              value="roadmap" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-[--color-primary] data-[state=active]:text-white rounded-lg font-medium transition-all duration-200"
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

