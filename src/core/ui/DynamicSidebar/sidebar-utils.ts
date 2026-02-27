
import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

// --- Sidebar Design System (The "Core") ---
export const SIDEBAR_THEME = {
  variants: {
    root: {
      height: 'min-h-[40px]',
      padding: 'px-3 py-2.5',
      fontSize: 'text-xs',
      fontWeight: 'font-semibold',
      iconSize: 'h-3 w-3',
      badgeSize: 'text-[10px] px-1.5 py-0.5',
      gap: 'gap-2.5',
      container: 'rounded-lg ml-auto mr-1 w-[92%]',
      border: 'border border-transparent hover:border-border/50',
      shadow: 'hover:shadow-sm'
    },
    nested: {
      height: 'min-h-[40px]',
      padding: 'px-3 py-2.5',
      fontSize: 'text-xs',
      fontWeight: 'font-semibold',
      iconSize: 'h-3 w-3',
      badgeSize: 'text-[9px] px-1.5 py-0.5',
      gap: 'gap-2.5',
      container: 'rounded-lg ml-auto mr-1 w-[92%]',
      border: 'border border-transparent hover:border-border/50',
      shadow: 'hover:shadow-sm'
    },
    system: {
      height: 'min-h-[40px]',
      padding: 'px-4 py-2.5',
      fontSize: 'text-sm',
      fontWeight: 'font-semibold',
      iconSize: 'h-4 w-4',
      container: 'rounded-md',
    }
  },
  animations: 'transition-all duration-300 ease-out',
  effects: {
    glass: 'backdrop-blur-sm',
    activeGlow: 'shadow-inner ring-1 ring-primary/20',
  },
  decorations: {
    indicatorLine: 'w-0.5 rounded-full',
    indicatorDot: {
      nested: 'w-1.5 h-1.5 rounded-full',
      sub: 'w-1 h-1 rounded-full'
    },
    groupHeader: 'px-2 py-0.5 mb-1 text-xs uppercase tracking-wider font-bold text-muted-foreground/50',
    iconContainer: 'p-0.5 rounded',
    indicatorSpacing: {
      nested: 'pl-3',
      sub: 'pl-3'
    }
  }
};

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Returns the standardized class string for sidebar items (Menu Items, Nested Items, Area Headers).
 * Ensures consistent "Hover = Active" background behavior and dynamic system color inheritance.
 */
export const getSidebarItemClassName = ({
  isActive,
  systemStyle,
  className,
}: {
  isActive: boolean;
  systemStyle: unknown; // Using any for flexibility with the systemMapping type
  className?: string; // Additional custom classes
}) => {
  return cn(
    // Base layout and transition
    "group/item w-full justify-start cursor-pointer transition-all duration-300",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-1",
    "backdrop-blur-sm",

    // Interactive States
    "hover:translate-x-1 hover:shadow-sm",

    // Conditional Styling
    isActive
      ? cn(
          systemStyle.bgColor,
          systemStyle.textColor,
          "font-semibold shadow-sm border-current/20"
        )
      : cn(
          // Idle State
          "bg-muted/30 dark:bg-transparent text-muted-foreground",
          // Hover State (Matches Active + System Primary Text + System Border)
          "hover:!text-[var(--sys-primary)] dark:hover:!text-[var(--sys-primary)] group-hover/item:text-[var(--sys-primary)]",
          "hover:border-[var(--sys-primary)]/30 dark:hover:border-[var(--sys-primary)]/30",
          systemStyle.hoverBg
        ),

    // Any overrides
    className
  );
};
