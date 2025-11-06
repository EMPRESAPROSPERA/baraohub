// @ts-nocheck
/**
 * Aba de Configuração de Acessos
 * Integrada na página de Gestão de Usuários
 */

import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Badge } from "@/core/ui/library/badge";
import { 
  Shield, 
  Package, 
  Plus, 
  Search,
  Filter,
  TrendingUp,
  Settings,
  Users,
  Activity
} from 'lucide-react';
import { AccessLevelCard } from '../components/AccessLevelCard';
import { AccessLevelEditModal } from '../components/AccessLevelEditModal';
import { ModuleAccessCard } from '../components/ModuleAccessCard';
import { ModuleAccessConfigModal } from '../components/ModuleAccessConfigModal';
import { 
  useAccessLevelsWithStats,
  useUpdateAccessLevel,
  useCreateAccessLevel,
  useNextAvailableLevel,
  type AccessLevelWithStats
} from '../hooks/useAccessLevelManagement';
import {
  useModulesList,
  type ModuleInfo
} from '../hooks/useModuleAccessManagement';

export function AccessConfigurationTab() {
  const [activeSubTab, setActiveSubTab] = useState('levels');
  const [searchLevels, setSearchLevels] = useState('');
  const [searchModules, setSearchModules] = useState('');
  const [selectedLevel, setSelectedLevel] = useState<AccessLevelWithStats | null>(null);
  const [selectedModule, setSelectedModule] = useState<ModuleInfo | null>(null);
  const [isLevelModalOpen, setIsLevelModalOpen] = useState(false);
  const [isModuleModalOpen, setIsModuleModalOpen] = useState(false);

  const { data: levels, isLoading: levelsLoading } = useAccessLevelsWithStats();
  const { data: modules, isLoading: modulesLoading } = useModulesList();
  const { data: nextLevel } = useNextAvailableLevel();
  const updateLevel = useUpdateAccessLevel();
  const createLevel = useCreateAccessLevel();

  // Debug: Verificar dados carregados
  console.log('📊 [AccessConfigurationTab] Níveis:', levels?.length || 0, 'Loading:', levelsLoading);
  console.log('📦 [AccessConfigurationTab] Módulos:', modules?.length || 0, 'Loading:', modulesLoading);

  // Filtrar níveis
  const filteredLevels = levels?.filter(level =>
    level.name.toLowerCase().includes(searchLevels.toLowerCase()) ||
    level.description?.toLowerCase().includes(searchLevels.toLowerCase())
  ) || [];

  // Filtrar módulos
  const filteredModules = modules?.filter(module =>
    module.name.toLowerCase().includes(searchModules.toLowerCase()) ||
    module.description?.toLowerCase().includes(searchModules.toLowerCase())
  ) || [];

  // Stats
  const totalLevels = levels?.length || 0;
  const activeLevels = levels?.filter(l => l.is_active).length || 0;
  const customLevels = levels?.filter(l => !l.is_system).length || 0;
  
  const totalModules = modules?.length || 0;
  const modulesWithRules = modules?.filter(m => m.hasRule).length || 0;
  const modulesWithoutRules = totalModules - modulesWithRules;

  const handleEditLevel = (level: AccessLevelWithStats) => {
    setSelectedLevel(level);
    setIsLevelModalOpen(true);
  };

  const handleToggleLevel = async (id: number, isActive: boolean) => {
    await updateLevel.mutateAsync({
      id,
      data: { is_active: isActive }
    });
  };

  const handleCreateLevel = async () => {
    if (!nextLevel) return;
    
    const newLevel = await createLevel.mutateAsync({
      id: nextLevel,
      name: `Nível ${nextLevel}`,
      description: 'Novo nível personalizado',
      color: '#6b7280',
    });
    
    setSelectedLevel(newLevel as AccessLevelWithStats);
    setIsLevelModalOpen(true);
  };

  const handleEditModule = (module: ModuleInfo) => {
    setSelectedModule(module);
    setIsModuleModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header da aba */}
      <div className="flex items-center gap-3">
        <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center">
          <Settings className="h-6 w-6 text-white" />
        </div>
        <div>
          <h2 className="text-2xl font-bold">Configuração de Acessos</h2>
          <p className="text-muted-foreground">Gerencie níveis de acesso e autorização de módulos</p>
        </div>
      </div>

      {/* Cards de estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-blue-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Níveis</CardTitle>
            <Shield className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalLevels}</div>
            <p className="text-xs text-muted-foreground">
              {activeLevels} ativos, {customLevels} personalizados
            </p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-green-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Módulos Configurados</CardTitle>
            <Package className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{modulesWithRules}</div>
            <p className="text-xs text-muted-foreground">
              de {totalModules} módulos totais
            </p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-orange-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Níveis Ativos</CardTitle>
            <Activity className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeLevels}</div>
            <p className="text-xs text-muted-foreground">
              {totalLevels - activeLevels} inativos
            </p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-purple-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Módulos Sem Regras</CardTitle>
            <TrendingUp className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{modulesWithoutRules}</div>
            <p className="text-xs text-muted-foreground">
              precisam de configuração
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs de configuração */}
      <Tabs value={activeSubTab} onValueChange={setActiveSubTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="levels" className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            Níveis de Acesso
          </TabsTrigger>
          <TabsTrigger value="modules" className="flex items-center gap-2">
            <Package className="h-4 w-4" />
            Autorização de Módulos
          </TabsTrigger>
        </TabsList>

        {/* Tab de Níveis de Acesso */}
        <TabsContent value="levels" className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Buscar níveis..."
                  value={searchLevels}
                  onChange={(e) => setSearchLevels(e.target.value)}
                  className="pl-10 w-64"
                />
              </div>
            </div>
            <Button onClick={handleCreateLevel} className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Novo Nível
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {levelsLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <Card key={i} className="animate-pulse">
                  <CardContent className="p-4">
                    <div className="h-4 bg-muted rounded mb-2"></div>
                    <div className="h-3 bg-muted rounded w-2/3"></div>
                  </CardContent>
                </Card>
              ))
            ) : filteredLevels.length > 0 ? (
              filteredLevels.map((level) => (
                <AccessLevelCard
                  key={level.id}
                  level={level}
                  onEdit={handleEditLevel}
                  onToggle={handleToggleLevel}
                />
              ))
            ) : (
              <div className="col-span-full text-center py-12">
                <Shield className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">Nenhum nível de acesso encontrado</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Crie seu primeiro nível de acesso personalizado
                </p>
                <Button onClick={handleCreateLevel}>
                  <Plus className="h-4 w-4 mr-2" />
                  Criar Nível de Acesso
                </Button>
              </div>
            )}
          </div>
        </TabsContent>

        {/* Tab de Autorização de Módulos */}
        <TabsContent value="modules" className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Buscar módulos..."
                  value={searchModules}
                  onChange={(e) => setSearchModules(e.target.value)}
                  className="pl-10 w-64"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {modulesLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <Card key={i} className="animate-pulse">
                  <CardContent className="p-4">
                    <div className="h-4 bg-muted rounded mb-2"></div>
                    <div className="h-3 bg-muted rounded w-2/3"></div>
                  </CardContent>
                </Card>
              ))
            ) : filteredModules.length > 0 ? (
              filteredModules.map((module) => (
                <ModuleAccessCard
                  key={module.id}
                  module={module}
                  onEdit={handleEditModule}
                />
              ))
            ) : (
              <div className="col-span-full text-center py-12">
                <Package className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">Nenhum módulo encontrado</h3>
                <p className="text-sm text-muted-foreground">
                  Os módulos do sistema ainda não possuem regras de acesso configuradas
                </p>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Modais */}
      {selectedLevel && (
        <AccessLevelEditModal
          level={selectedLevel}
          isOpen={isLevelModalOpen}
          onClose={() => {
            setIsLevelModalOpen(false);
            setSelectedLevel(null);
          }}
        />
      )}

      {selectedModule && (
        <ModuleAccessConfigModal
          module={selectedModule}
          isOpen={isModuleModalOpen}
          onClose={() => {
            setIsModuleModalOpen(false);
            setSelectedModule(null);
          }}
        />
      )}
    </div>
  );
}
