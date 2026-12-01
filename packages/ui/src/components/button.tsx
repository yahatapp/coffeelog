import styles from "./button.module.css";
import * as React from "react";
import { Slot, Slottable } from "@radix-ui/react-slot";
import { cn } from "../lib/cn";
import { Spinner } from "./status";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  variant?: keyof typeof variants;
  size?: "xs" | "sm" | "md" | "lg" | "icon" | "icon-lg";
}

const variants = {
  primary: styles.primary,
  "primary-container": styles.primaryContainer,
  danger: styles.danger,
  secondary: styles.secondary,
  outline: styles.outline,
  "outline-variant": styles.outlineVariant,
  ghost: styles.ghost,
} as const;
const sizes = {
  xs: styles.extraSmall,
  sm: styles.small,
  md: styles.medium,
  lg: styles.large,
  icon: styles.icon,
  "icon-lg": styles.largeIcon,
} as const;

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      asChild = false,
      loading = false,
      fullWidth = false,
      disabled,
      children,
      ...props
    },
    ref,
  ) => {
    const Comp = asChild ? Slot : "button";

    return (
      <Comp
        className={cn(
          styles.root,
          variants[variant],
          sizes[size],
          fullWidth && styles.fullWidth,
          className,
        )}
        aria-busy={loading || undefined}
        aria-disabled={disabled || loading || undefined}
        disabled={asChild ? undefined : disabled || loading}
        ref={ref}
        {...props}
        onClick={(event) => {
          if (disabled || loading) {
            event.preventDefault();
            return;
          }
          props.onClick?.(event);
        }}
      >
        {loading && <Spinner size="sm" />}
        <Slottable>{children}</Slottable>
      </Comp>
    );
  },
);
Button.displayName = "Button";

export { cn };
