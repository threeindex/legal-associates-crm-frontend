import { cva } from "class-variance-authority"
import { cn } from "@/utils/cn"
import { Slot } from "radix-ui"

// Variants and sizes carry the existing Beacon-style design of the CRM, so every
// call site keeps its look while the component itself is the shadcn primitive.
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center rounded-full font-semibold whitespace-nowrap transition-colors duration-150 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed",
  {
    variants: {
      variant: {
        primary:
          "bg-brand text-white hover:bg-brand-700 shadow-sm disabled:bg-brand-200 disabled:text-white",
        secondary:
          "bg-white text-ink border border-line-strong hover:bg-slate-50 disabled:text-ink-faint disabled:bg-white",
        subtle: "bg-brand-50 text-brand-700 hover:bg-brand-100 disabled:text-ink-faint disabled:bg-slate-50",
        ghost: "text-ink-soft hover:bg-slate-100 disabled:text-ink-faint disabled:hover:bg-transparent",
        danger: "bg-danger-600 text-white hover:bg-danger-700 shadow-sm disabled:bg-danger-100",
        dangerSubtle: "bg-danger-50 text-danger-700 hover:bg-danger-100 disabled:text-ink-faint",
        dark: "bg-navy text-white hover:bg-navy-700 disabled:bg-slate-300",
      },
      size: {
        xs: "h-7 gap-1 px-2.5 text-xs",
        sm: "h-8 gap-1.5 px-3 text-xs sm:text-[13px]",
        md: "h-9 gap-1.5 px-3.5 text-[13px] sm:h-10 sm:gap-2 sm:px-4 sm:text-sm",
        lg: "h-10 gap-2 px-4 text-sm sm:h-11 sm:px-5 sm:text-[15px]",
        "icon-sm": "h-8 w-8",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
)

function Button({ className, variant = "primary", size = "md", asChild = false, ...props }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
}

export { Button, buttonVariants }
