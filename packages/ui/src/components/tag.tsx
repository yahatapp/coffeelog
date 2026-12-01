import type { ComponentProps } from "react";
import { cn } from "../lib/cn";
import styles from "./tag.module.css";

export type TagTone = "neutral" | "tonal" | "tertiary" | "warning" | "hot" | "iced" | "error";

export type TagProps = ComponentProps<"span"> & {
  tone?: TagTone;
};

const tones: Record<TagTone, string> = {
  neutral: styles.neutral,
  tonal: styles.tonal,
  tertiary: styles.tertiary,
  warning: styles.warning,
  hot: styles.hot,
  iced: styles.iced,
  error: styles.error,
};

export function Tag({ tone = "neutral", className, ...props }: TagProps) {
  return <span className={cn(styles.root, tones[tone], className)} {...props} />;
}
