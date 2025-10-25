/**
 * ThemeToggle - Botão para alternar entre temas
 */

import { Moon, Sun, Monitor } from "lucide-react";
import { Button } from "@/core/ui/library/button";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

export function ThemeToggle() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Evita hidratação incorreta
  useEffect(() => {
    setMounted(true);
  }, []);

  const toggleTheme = () => {
    if (theme === 'light') setTheme('dark');
    else if (theme === 'dark') setTheme('system');
    else setTheme('light');
  };

  const getIcon = () => {
    if (!mounted) return <Sun className="h-4 w-4" />;
    
    if (theme === 'system') return <Monitor className="h-4 w-4" />;
    if (theme === 'dark' || resolvedTheme === 'dark') return <Sun className="h-4 w-4" />;
    return <Moon className="h-4 w-4" />;
  };

  if (!mounted) {
    return (
      <Button
        variant="outline"
        size="icon"
        className="mp-glass-button"
        aria-label="Alternar tema"
        disabled
      >
        <Sun className="h-4 w-4" />
      </Button>
    );
  }

  return (
    <Button
      variant="outline"
      size="icon"
      onClick={toggleTheme}
      className="mp-glass-button"
      aria-label="Alternar tema"
    >
      {getIcon()}
      <span className="sr-only">
        Tema atual: {theme === 'system' ? 'sistema' : theme}
      </span>
    </Button>
  );
}

export default ThemeToggle;

