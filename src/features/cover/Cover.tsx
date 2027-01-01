import type { ReactNode } from "react";
import { type Page, pages } from "@/content/pages.ts";
import styles from "./Cover.module.css";

interface CoverProps {
  page: Page;
  title: string;
  accent: string;
  lead: string;
  note: string;
  picture: ReactNode;
  children: ReactNode;
}

export function Cover({ page, title, accent, lead, note, picture, children }: CoverProps) {
  const home = pages[0]!;
  return (
    <section id="inicio" className={styles.cover} aria-labelledby="titulo-inicio">
      <div className={styles.picture}>{picture}</div>
      <div className={styles.text}>
        <nav aria-label="Ruta">
          <ol className={styles.trail}>
            <li>
              <a href={home.path}>{home.name}</a>
            </li>
            <li aria-current="page">{page.name}</li>
          </ol>
        </nav>
        <h1 id="titulo-inicio" className={styles.title}>
          {title} <span>{accent}</span>
        </h1>
        <p className={styles.lead}>{lead}</p>
        <div className={styles.actions}>{children}</div>
        <p className={styles.note}>{note}</p>
      </div>
    </section>
  );
}
