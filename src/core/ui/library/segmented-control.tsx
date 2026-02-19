import * as React from "react";
import { cn } from "@/core/ui/utils";

interface SegmentedControlOption {
  value: string;
  label?: string;
  icon?: React.ElementType;
  title?: string;
}

interface SegmentedControlProps {
  options: SegmentedControlOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
  activeClassName?: string;
}

export function SegmentedControl({
  options,
  value,
  onChange,
  className,
  activeClassName,
}: SegmentedControlProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [indicatorStyle, setIndicatorStyle] = React.useState<React.CSSProperties>({});

  React.useEffect(() => {
    const activeElement = containerRef.current?.querySelector(
      `[data-state="active"]`
    ) as HTMLElement;

    if (activeElement) {
      setIndicatorStyle({
        width: activeElement.offsetWidth,
        transform: `translateX(${activeElement.offsetLeft}px)`,
        opacity: 1,
      });
    }
  }, [value, options]);

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative flex items-center p-0.5 bg-muted/60 rounded-lg border border-border/40 h-7 gap-0 shadow-inner overflow-hidden",
        className
      )}
    >
      {/* Sliding Indicator */}
      <div
        className={cn(
          "absolute top-1 bottom-1 left-0 transition-all duration-300 ease-out bg-background rounded-md shadow-sm pointer-events-none",
          activeClassName
        )}
        style={{
          ...indicatorStyle,
          zIndex: 0,
        }}
      />

      {options.map((option) => {
        const isActive = value === option.value;
        const Icon = option.icon;

        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            data-state={isActive ? "active" : "inactive"}
            className={cn(
              "relative flex items-center justify-center min-w-[36px] px-3 py-1 rounded-md transition-colors duration-200 z-10",
              isActive 
                ? "text-primary scale-[1.05]" 
                : "text-muted-foreground/60 hover:text-muted-foreground hover:bg-transparent"
            )}
            title={option.title || option.label}
          >
            {Icon && (
              <Icon 
                className={cn(
                  "h-3.5 w-3.5 transition-all flex-shrink-0",
                  isActive ? "stroke-[2.5px]" : "stroke-[2px]",
                  option.label && "mr-1.5"
                )} 
              />
            )}
            {option.label && (
              <span className={cn(
                "text-[10px] font-bold uppercase tracking-tight flex items-center justify-center whitespace-nowrap"
              )}>
                {option.label}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
