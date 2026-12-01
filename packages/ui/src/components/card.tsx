import styles from "./card.module.css";
import * as React from "react";
import { cn } from "../lib/cn";

export type CardVariant = "outlined" | "filled" | "elevated";

export type CardProps = React.HTMLAttributes<HTMLDivElement> & {
  selected?: boolean;
  variant?: CardVariant;
};

const variantClasses: Record<CardVariant, string> = {
  outlined: styles.outlined,
  filled: styles.filled,
  elevated: styles.elevated,
};

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, selected = false, variant = "outlined", ...props }, ref) => (
    <div
      ref={ref}
      className={cn(styles.root, variantClasses[variant], selected && styles.selected, className)}
      {...props}
    />
  ),
);
Card.displayName = "Card";

type CardHeaderProps = React.HTMLAttributes<HTMLDivElement> & {
  spacing?: "default" | "compact";
};

export const CardHeader = React.forwardRef<HTMLDivElement, CardHeaderProps>(
  ({ className, spacing = "default", ...props }, ref) => (
    <div
      ref={ref}
      className={cn(styles.header, spacing === "compact" && styles.compactHeader, className)}
      {...props}
    />
  ),
);
CardHeader.displayName = "CardHeader";

export const CardTitle = React.forwardRef<
  HTMLHeadingElement,
  React.HTMLAttributes<HTMLHeadingElement> & { as?: "h2" | "h3"; tone?: "primary" | "text" }
>(({ as: Heading = "h3", tone = "primary", className, ...props }, ref) => (
  <Heading
    ref={ref}
    className={cn(styles.title, tone === "text" && styles.titleText, className)}
    {...props}
  />
));
CardTitle.displayName = "CardTitle";

export const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn(styles.content, className)} {...props} />
  ),
);
CardContent.displayName = "CardContent";

export const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn(styles.footer, className)} {...props} />
  ),
);
CardFooter.displayName = "CardFooter";
