import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

// DESIGN.md pills: every pill is 20px with 13px text and no border. A chip
// (secondary) is a quiet fact; a badge is a tinted signal in its own hue.
const badgeVariants = cva(
  "inline-flex h-5 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2 text-[0.8125rem] leading-5 font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default: "bg-info-tint text-info",
        secondary: "bg-secondary text-muted-foreground",
        destructive: "bg-destructive-tint text-destructive",
        warning: "bg-warning-tint text-warning",
        success: "bg-success-tint text-success",
        outline: "bg-secondary text-foreground",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
