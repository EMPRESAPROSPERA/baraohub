
import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/core/ui/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-2xl text-sm font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 relative overflow-hidden",
  {
    variants: {
      variant: {
        default: "bg-gradient-to-r from-primary to-primary-gradient dark:from-primary dark:to-primary-gradient text-white hover:from-primary/90 hover:to-primary-gradient/90 dark:hover:from-primary/90 dark:hover:to-primary-gradient/90 shadow-md hover:shadow-lg",
        destructive: "bg-gradient-to-r from-red-600 to-red-500 dark:from-red-700 dark:to-red-600 text-white hover:from-red-700 hover:to-red-600 dark:hover:from-red-600 dark:hover:to-red-500 shadow-md hover:shadow-lg",
        outline: "border-2 border-border/60 dark:border-border/50 bg-background/50 dark:bg-background/30 hover:bg-accent dark:hover:bg-accent/80 text-foreground dark:text-foreground",
        secondary: "bg-gradient-to-r from-secondary to-secondary-gradient dark:from-secondary dark:to-secondary-gradient text-secondary-foreground hover:from-secondary/90 hover:to-secondary-gradient/90 shadow-md hover:shadow-lg",
        ghost: "hover:bg-accent/50 dark:hover:bg-accent/30 text-foreground dark:text-foreground",
        link: "text-primary underline-offset-4 hover:underline transition-colors",
      },
      size: {
        default: "h-12 px-6 py-3",
        sm: "h-9 rounded-xl px-4 text-xs",
        lg: "h-14 rounded-2xl px-8 text-base",
        icon: "h-12 w-12 rounded-xl",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, children, ...props }, ref) => {
    if (asChild) {
      return (
        <Slot
          className={cn(buttonVariants({ variant, size, className }))}
          ref={ref}
          {...props}
        >
          {children}
        </Slot>
      )
    }
    
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      >
        {children}
        {variant === "default" && (
          <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-background dark:via-background/20 to-white/0 translate-x-[-100%] hover:translate-x-[100%] transition-transform duration-700 ease-out" />
        )}
      </button>
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
