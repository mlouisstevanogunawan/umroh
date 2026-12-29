import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center justify-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold whitespace-nowrap transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground",
        secondary: "border-transparent bg-secondary text-secondary-foreground",
        outline: "border-border text-foreground bg-card",
        gold: "border-[#e8cf86] bg-gold-soft text-[#7d5b08] dark:border-[#6b5418] dark:text-[#f0c75e]",
        success: "border-[#b7e4cc] bg-[#eaf8f0] text-[#0f6848] dark:border-[#1e523d] dark:bg-[#103023] dark:text-[#5ad19f]",
        warning: "border-[#f3d49b] bg-[#fff7e6] text-[#9c6106] dark:border-[#664b19] dark:bg-[#2b210d] dark:text-[#f5c062]",
        danger: "border-[#f0c2be] bg-[#fdf1f0] text-[#b43225] dark:border-[#5e241f] dark:bg-[#2b1311] dark:text-[#f2857a]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
