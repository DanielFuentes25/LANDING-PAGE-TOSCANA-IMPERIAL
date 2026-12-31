import styles from "./Button.module.css";

export type ButtonLook = "gold" | "onDark" | "onLight";

export const buttonClass = (look: ButtonLook, compact = false): string =>
  [styles.button, look === "gold" ? styles.gold : `${styles.line} ${styles[look]}`, compact ? styles.compact : ""]
    .filter(Boolean)
    .join(" ");
