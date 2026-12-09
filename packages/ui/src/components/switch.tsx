import type { ComponentPropsWithRef } from "react";
import styles from "./switch.module.css";

type SwitchProps = Omit<ComponentPropsWithRef<"input">, "type" | "role" | "className">;

const nativeSwitch = { switch: "" };

export function Switch(props: SwitchProps) {
  return (
    <span className={styles.target}>
      <input {...props} {...nativeSwitch} type="checkbox" role="switch" className={styles.input} />
      <span className={styles.track} aria-hidden="true">
        <span className={styles.thumb} />
      </span>
    </span>
  );
}
