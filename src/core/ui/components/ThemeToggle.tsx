/**
 * ThemeToggle - Botão para alternar entre temas
 */

import { Monitor, Moon, Sun } from "lucide-react";
import { Button } from "@/core/ui/library/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/core/ui/library/tooltip";
import { useTheme } from "@/core/ui/context/ThemeProvider";
import { useEffect, useState } from "react";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>('light');

  // Evita hidratação incorreta e calcula resolvedTheme
  useEffect(() => {
    setMounted(true);
    
    // Calcular resolvedTheme baseado no tema atual
    if (theme === 'system') {
      const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      setResolvedTheme(systemTheme);
      
      // Escutar mudanças na preferência do sistema
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const handleChange = (e: MediaQueryListEvent) => {
        setResolvedTheme(e.matches ? 'dark' : 'light');
      };
      
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    } else {
      setResolvedTheme(theme);
    }
  }, [theme]);

  const toggleTheme = () => {
    if (theme === 'light') {
      setTheme('dark');
    } else if (theme === 'dark') {
      setTheme('system');
    } else {
      setTheme('light');
    }
  };

  const getIcon = () => {
    if (!mounted) return <Sun className="h-3 w-3 md:h-4 md:w-4" />;
    
    // Mostra o ícone ATUAL
    if (theme === 'system') return <Monitor className="h-3 w-3 md:h-4 md:w-4" />;
    if (theme === 'dark' || resolvedTheme === 'dark') return <Moon className="h-3 w-3 md:h-4 md:w-4" />;
    return <Sun className="h-3 w-3 md:h-4 md:w-4" />;
  };

  const getTooltipText = () => {
    if (!mounted) return 'Carregando...';
    
    if (theme === 'system') return 'Tema do Sistema - Clique para Modo Claro';
    if (theme === 'dark' || resolvedTheme === 'dark') return 'Modo Escuro - Clique para Tema do Sistema';
    return 'Modo Claro - Clique para Modo Escuro';
  };

  if (!mounted) {
    return (
      <Button
        variant="outline"
        size="icon"
        className="mp-glass-button h-7 w-7 md:h-9 md:w-9"
        aria-label="Alternar tema"
        disabled
      >
        <Sun className="h-3 w-3 md:h-4 md:w-4" />
      </Button>
    );
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            onClick={toggleTheme}
            className="mp-glass-button h-7 w-7 md:h-9 md:w-9 hover:bg-gradient-to-r hover:from-primary hover:to-primary-gradient hover:text-white hover:border-transparent hover:shadow-md transition-all duration-200"
            aria-label="Alternar tema"
          >
            {getIcon()}
            <span className="sr-only">
              Tema atual: {theme === 'system' ? 'sistema' : theme}
            </span>
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="bg-card dark:bg-card border-border dark:border-border/60">
          <p className="text-xs font-medium text-foreground dark:text-foreground">{getTooltipText()}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export default ThemeToggle;

