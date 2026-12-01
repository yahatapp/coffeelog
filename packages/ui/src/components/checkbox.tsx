import styles from "./checkbox.module.css";
import * as React from "react";
import { cn } from "../lib/cn";
import { Icon } from "./icons";

export const Checkbox = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type = "checkbox", ...props }, ref) => (
  <span className={styles.target}>
    <input ref={ref} type={type} className={cn(styles.root, className)} {...props} />
    <span className={styles.indicator} aria-hidden="true">
      <Icon name="check" size="xs" className={styles.check} />
    </span>
  </span>
));
Checkbox.displayName = "Checkbox";
