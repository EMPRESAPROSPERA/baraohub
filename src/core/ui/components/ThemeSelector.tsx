/**
 * ThemeSelector - Seletor de tema com opções: Claro, Escuro e Sistema
 * 
 * @example
 * ```tsx
 * <ThemeSelector />
 * ```
 */

import { Moon, Sun, Monitor } from "lucide-react";
import { Button } from "@/core/ui/library/button";
import { useTheme } from "@/core/ui/context/ThemeProvider";
import { useEffect, useState } from "react";

export function ThemeSelector() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Evita hidratação incorreta
  useEffect(() => {
    setMounted(true);
  }, []);

  const cycleTheme = () => {
    if (theme === 'light') setTheme('dark');
    else if (theme === 'dark') setTheme('system');
    else setTheme('light');
  };

  const getIcon = () => {
    if (!mounted) return <Sun className="h-4 w-4" />;
    
    if (theme === 'system') return <Monitor className="h-4 w-4" />;
    if (theme === 'dark') return <Moon className="h-4 w-4" />;
    return <Sun className="h-4 w-4" />;
  };

  const getLabel = () => {
    if (!mounted) return 'Tema';
    
    if (theme === 'system') return 'Sistema';
    if (theme === 'dark') return 'Escuro';
    return 'Claro';
  };

  if (!mounted) {
    return (
      <Button
        variant="ghost"
        size="sm"
        className="bg-neutral-100 text-neutral-800 border-neutral-200 border"
        disabled
      >
        <Sun className="h-4 w-4 mr-2" />
        <span className="hidden sm:inline">Tema</span>
      </Button>
    );
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={cycleTheme}
      className="bg-white dark:bg-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-600 text-neutral-800 dark:text-white border border-neutral-200 dark:border-neutral-600 transition-all duration-200 backdrop-blur-sm shadow-sm"
      aria-label={`Alterar tema (Atual: ${getLabel()})`}
    >
      {getIcon()}
      <span className="hidden sm:inline ml-2">{getLabel()}</span>
    </Button>
  );
}

export default ThemeSelector;

