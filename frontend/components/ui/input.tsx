import * as React from "react";
import { cn } from "@/lib/utils";

const controlBase =
  "h-9 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:cursor-not-allowed disabled:bg-subtle disabled:opacity-60";

/**
 * Standard form text input aligned with the platform light-theme design tokens.
 */
export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input ref={ref} className={cn(controlBase, className)} {...props} />
));
Input.displayName = "Input";

/**
 * Standard form select input aligned with the platform light-theme design tokens.
 */
export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, ...props }, ref) => (
  <select ref={ref} className={cn(controlBase, className)} {...props} />
));
Select.displayName = "Select";
