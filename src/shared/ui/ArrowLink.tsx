import type { ReactNode } from "react";
import styles from "./ArrowLink.module.css";
import { Icon } from "./Icon.tsx";

export function ArrowLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className={styles.link}>
      <span>{children}</span>
      <Icon name="arrow" size={20} />
    </a>
  );
}
