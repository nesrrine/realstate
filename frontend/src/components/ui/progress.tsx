"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

const Progress = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { value?: number }
>(({ className, value, ...props }, ref) => (
  <div
    ref={ref}
    role="progressbar"
    aria-valuenow={value}
    aria-valuemin={0}
    aria-valuemax={100}
    className={cn(
      "flex h-4 w-full overflow-hidden rounded-full border bg-primary/20",
      className,
    )}
    {...props}
  >
    <div
      className="flex-1 bg-primary transition-all duration-300"
      style={{ transform: `scaleX(${value ?? 0 / 100})` }}
    />
  </div>
));
Progress.displayName = "Progress";

export { Progress };
