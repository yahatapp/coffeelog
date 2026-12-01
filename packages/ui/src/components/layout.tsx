import styles from "./layout.module.css";
import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "../lib/cn";

export type PageLayoutProps = HTMLAttributes<HTMLDivElement> & {
  readonly children: ReactNode;
  readonly hasFab?: boolean;
  readonly withoutNavigation?: boolean;
};

export function PageLayout({
  children,
  className,
  hasFab = false,
  withoutNavigation = false,
  ...props
}: PageLayoutProps) {
  return (
    <div
      className={cn(
        styles.root,
        withoutNavigation && styles.withoutNavigation,
        hasFab && styles.hasFab,
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
