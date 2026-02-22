import React from 'react';
import { cn } from "@/core/ui/utils";
import { Label } from "@/core/ui/library/label";
import { LABEL_VARIANTS } from "@/core/ui/design-tokens";

export interface FormFieldProps {
  label: React.ReactNode;
  required?: boolean;
  description?: React.ReactNode;
  error?: React.ReactNode;
  prefix?: React.ReactNode;
  suffix?: React.ReactNode;
  /** Keep horizontal prop simple, mostly flex-row layout */
  horizontal?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function FormField({
  label,
  required,
  description,
  error,
  prefix,
  suffix,
  horizontal = false,
  children,
  className
}: FormFieldProps) {
  return (
    <div className={cn("space-y-1.5", horizontal && "flex flex-row items-center gap-4 space-y-0", className)}>
      <Label className={cn(LABEL_VARIANTS.base, horizontal && "w-1/3 shrink-0")}>
        {label}
        {required && <span className="text-destructive font-bold">*</span>}
      </Label>
      <div className={cn("flex-1 w-full relative", horizontal && "w-2/3")}>
        {(prefix || suffix) ? (
          <div className="relative w-full flex items-center">
            {prefix && <span className="absolute left-3 text-muted-foreground text-sm pointer-events-none z-10 flex items-center justify-center">{prefix}</span>}
            <div className={cn("w-full", prefix && "[&>*]:pl-8", suffix && "[&>*]:pr-8")}>
              {children}
            </div>
            {suffix && <span className="absolute right-3 text-muted-foreground text-sm pointer-events-none z-10 flex items-center justify-center">{suffix}</span>}
          </div>
        ) : (
          children
        )}
        {description && <p className="text-[10px] text-muted-foreground mt-1.5 leading-relaxed">{description}</p>}
        {error && <p className="text-xs text-destructive mt-1.5 font-medium">{error}</p>}
      </div>
    </div>
  );
}
