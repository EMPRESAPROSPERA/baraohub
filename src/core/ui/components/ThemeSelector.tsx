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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/core/ui/library/dropdown-menu";
import { useTheme } from "@/core/ui/context/ThemeProvider";
import { useEffect, useState } from "react";

export function ThemeSelector() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Evita hidratação incorreta
  useEffect(() => {
    setMounted(true);
  }, []);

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
        variant="outline"
        size="sm"
        className="glass-button"
        aria-label="Selecionar tema"
        disabled
      >
        <Sun className="h-4 w-4 mr-2" />
        <span className="hidden sm:inline">Tema</span>
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="glass-button hover:bg-primary/10 hover:border-primary/50 transition-all duration-200"
          aria-label="Selecionar tema"
        >
          {getIcon()}
          <span className="hidden sm:inline ml-2">{getLabel()}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuItem
          onClick={() => setTheme('light')}
          className="flex items-center gap-2 cursor-pointer"
        >
          <Sun className="h-4 w-4" />
          <span>Claro</span>
          {theme === 'light' && <span className="ml-auto text-primary">✓</span>}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => setTheme('dark')}
          className="flex items-center gap-2 cursor-pointer"
        >
          <Moon className="h-4 w-4" />
          <span>Escuro</span>
          {theme === 'dark' && <span className="ml-auto text-primary">✓</span>}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => setTheme('system')}
          className="flex items-center gap-2 cursor-pointer"
        >
          <Monitor className="h-4 w-4" />
          <span>Sistema</span>
          {theme === 'system' && <span className="ml-auto text-primary">✓</span>}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default ThemeSelector;

