"use client"

import { Check } from "lucide-react"
import { Checkbox as CheckboxPrimitive } from "radix-ui"
import { cn } from "@/utils/cn"

// Checked state fills with the warning text colour (warning-700) and shows a white tick.
function Checkbox({ className, ...props }) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        "peer inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded border border-line-strong bg-white outline-none transition-colors focus-visible:ring-2 focus-visible:ring-warning-600/30 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-warning-700 data-[state=checked]:bg-warning-700",
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="flex items-center justify-center text-white"
      >
        <Check className="size-3" strokeWidth={3} />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }
