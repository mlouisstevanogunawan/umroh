import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const alertVariants = cva(
  "relative flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-sm",
  {
    variants: {
      variant: {
        default: "border-border bg-card text-foreground",
        gold: "border-[#ead48f] bg-[#fdf6e1] text-[#6d5109] dark:border-[#634f1a] dark:bg-[#2a220e] dark:text-[#f2d06b]",
        success: "border-[#b7e4cc] bg-[#eaf8f0] text-[#0f5e41] dark:border-[#1e523d] dark:bg-[#103023] dark:text-[#6fd9ac]",
        danger: "border-[#f0c2be] bg-[#fdf1f0] text-[#a32c20] dark:border-[#5e241f] dark:bg-[#2b1311] dark:text-[#f28c82]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

function Alert({
  className,
  variant,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof alertVariants>) {
  return <div role="alert" data-slot="alert" className={cn(alertVariants({ variant }), className)} {...props} />;
}

export { Alert };
