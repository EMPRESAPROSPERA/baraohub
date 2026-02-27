import React from 'react';
import { Button } from "@/core/ui/library/button";
import { BarChart3, FileText, Settings, Users } from 'lucide-react';
import { Sidebar, SidebarContainer, SimpleSidebar, useSidebar } from '../index';

/**
 * Exemplo b�sico de Sidebar simples
 */
export const BasicSidebarExample: React.FC = () => {
  const { isOpen, open, close } = useSidebar();

  return (
    <div className="p-6">
      <h2 className="text-xl font-bold mb-4">Exemplo B�sico de Sidebar</h2>
      
      <Button onClick={open}>
        Abrir Sidebar B�sico
      </Button>

      <Sidebar
        isOpen={isOpen}
        onClose={close}
        title="Sidebar B�sico"
        description="Este � um exemplo simples de sidebar"
        side="right"
        size="md"
      >
        <div className="space-y-4">
          <div className="bg-slate-800 p-4 rounded-lg">
            <h3 className="text-slate-200 font-medium mb-2">Conte�do do Sidebar</h3>
            <p className="text-slate-400 text-sm">
              Aqui voc� pode colocar qualquer conte�do que desejar.
            </p>
          </div>
          
          <div className="space-y-2">
            <Button variant="outline" className="w-full justify-start">
              <FileText className="h-4 w-4 mr-2" />
              Documentos
            </Button>
            <Button variant="outline" className="w-full justify-start">
              <Users className="h-4 w-4 mr-2" />
              Usu�rios
            </Button>
            <Button variant="outline" className="w-full justify-start">
              <BarChart3 className="h-4 w-4 mr-2" />
              Relat�rios
            </Button>
          </div>
        </div>
      </Sidebar>
    </div>
  );
};

/**
 * Exemplo usando SidebarContainer com trigger personalizado
 */
export const SidebarWithTriggerExample: React.FC = () => {
  return (
    <div className="p-6">
      <h2 className="text-xl font-bold mb-4">Sidebar com Trigger</h2>
      
      <SidebarContainer
        trigger={({ open, isOpen }) => (
          <Button 
            onClick={open}
            variant={isOpen ? "default" : "outline"}
          >
            <Settings className="h-4 w-4 mr-2" />
            {isOpen ? 'Sidebar Aberto' : 'Abrir Configura��es'}
          </Button>
        )}
        title="?? Configura��es"
        description="Gerencie as configura��es do sistema"
        side="right"
        size="lg"
        headerActions={
          <Button size="sm" variant="outline">
            Salvar
          </Button>
        }
      >
        <div className="space-y-6">
          <div className="bg-slate-800 p-4 rounded-lg">
            <h3 className="text-slate-200 font-medium mb-3">Configura��es Gerais</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-slate-300 text-sm">Notifica��es</span>
                <input type="checkbox" className="rounded" />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-300 text-sm">Modo Escuro</span>
                <input type="checkbox" className="rounded" defaultChecked />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-300 text-sm">Auto-save</span>
                <input type="checkbox" className="rounded" defaultChecked />
              </div>
            </div>
          </div>

          <div className="bg-slate-800 p-4 rounded-lg">
            <h3 className="text-slate-200 font-medium mb-3">Configura��es Avan�adas</h3>
            <div className="space-y-3">
              <div>
                <label className="text-slate-300 text-sm block mb-1">
                  Timeout (segundos)
                </label>
                <input 
                  type="number" 
                  defaultValue="30"
                  className="w-full bg-slate-700 border border-slate-600 rounded px-3 py-2 text-slate-200"
                />
              </div>
              <div>
                <label className="text-slate-300 text-sm block mb-1">
                  Max Items
                </label>
                <input 
                  type="number" 
                  defaultValue="100"
                  className="w-full bg-slate-700 border border-slate-600 rounded px-3 py-2 text-slate-200"
                />
              </div>
            </div>
          </div>
        </div>
      </SidebarContainer>
    </div>
  );
};

/**
 * Exemplo usando SimpleSidebar (controlado externamente)
 */
export const ControlledSidebarExample: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = React.useState(false);

  return (
    <div className="p-6">
      <h2 className="text-xl font-bold mb-4">Sidebar Controlado</h2>
      
      <div className="space-x-2">
        <Button onClick={() => setSidebarOpen(true)}>
          Abrir Sidebar
        </Button>
        <Button 
          variant="outline" 
          onClick={() => setSidebarOpen(false)}
          disabled={!sidebarOpen}
        >
          Fechar Sidebar
        </Button>
      </div>

      <SimpleSidebar
        open={sidebarOpen}
        onOpenChange={setSidebarOpen}
        title="?? Dashboard"
        description="Visualize suas m�tricas e dados"
        side="left" // Abre do lado esquerdo
        size="lg"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-800 p-4 rounded-lg text-center">
              <div className="text-2xl font-bold text-blue-400">142</div>
              <div className="text-slate-400 text-sm">Vendas</div>
            </div>
            <div className="bg-slate-800 p-4 rounded-lg text-center">
              <div className="text-2xl font-bold text-green-400">89%</div>
              <div className="text-slate-400 text-sm">Convers�o</div>
            </div>
          </div>
          
          <div className="bg-slate-800 p-4 rounded-lg">
            <h3 className="text-slate-200 font-medium mb-3">Atividade Recente</h3>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-300">Nova venda realizada</span>
                <span className="text-muted-foreground dark:text-muted-foreground/70">2min atr�s</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-300">Lead qualificado</span>
                <span className="text-muted-foreground dark:text-muted-foreground/70">5min atr�s</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-300">Reuni�o agendada</span>
                <span className="text-muted-foreground dark:text-muted-foreground/70">10min atr�s</span>
              </div>
            </div>
          </div>
        </div>
      </SimpleSidebar>
    </div>
  );
};

/**
 * Exemplo de diferentes tamanhos de sidebar
 */
export const SidebarSizesExample: React.FC = () => {
  return (
    <div className="p-6">
      <h2 className="text-xl font-bold mb-4">Diferentes Tamanhos de Sidebar</h2>
      
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {(['sm', 'md', 'lg', 'xl', 'full'] as const).map((size) => (
          <SidebarContainer
            key={size}
            trigger={({ open }) => (
              <Button onClick={open} variant="outline" className="w-full">
                {size.toUpperCase()}
              </Button>
            )}
            title={`Sidebar ${size.toUpperCase()}`}
            description={`Exemplo de sidebar tamanho ${size}`}
            size={size}
          >
            <div className="bg-slate-800 p-4 rounded-lg">
              <h3 className="text-slate-200 font-medium mb-2">
                Tamanho: {size}
              </h3>
              <p className="text-slate-400 text-sm">
                Este sidebar est� configurado com tamanho "{size}".
              </p>
              
              <div className="mt-4 space-y-2">
                <div className="text-xs text-muted-foreground dark:text-muted-foreground/70">
                  Classes aplicadas:
                </div>
                <code className="text-xs bg-slate-700 p-2 rounded block text-slate-300">
                  {size === 'sm' && 'w-80 max-w-80'}
                  {size === 'md' && 'w-96 max-w-96'}
                  {size === 'lg' && 'w-full max-w-2xl'}
                  {size === 'xl' && 'w-full max-w-4xl'}
                  {size === 'full' && 'w-full max-w-none'}
                </code>
              </div>
            </div>
          </SidebarContainer>
        ))}
      </div>
    </div>
  );
};

/**
 * Exemplo completo que demonstra todos os recursos
 */
export const CompleteSidebarExample: React.FC = () => {
  return (
    <div className="space-y-8">
      <div className="bg-muted/30 dark:bg-muted/20 dark:bg-gray-900 p-6 rounded-lg">
        <h1 className="text-2xl font-bold mb-6">??? Sistema de Sidebar - Exemplos</h1>
        
        <div className="grid gap-8">
          <BasicSidebarExample />
          <SidebarWithTriggerExample />
          <ControlledSidebarExample />
          <SidebarSizesExample />
        </div>
      </div>
    </div>
  );
};




