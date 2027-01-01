import type { ReactNode } from "react";
import { pageAt, type PagePath } from "@/content/pages.ts";
import { location, units } from "@/content/project.ts";
import { scenes } from "@/features/cover/scenes.ts";
import { Icon } from "@/shared/ui/Icon.tsx";
import { Picture } from "@/shared/ui/Picture.tsx";
import styles from "./Related.module.css";

type InnerPath = Exclude<PagePath, "/">;

const scene = (id: keyof typeof scenes) => (
  <img src={scenes[id].small} alt="" width={900} height={675} loading="lazy" decoding="async" />
);

const CARDS: Record<InnerPath, { text: string; image: ReactNode }> = {
  "/apartamentos/": {
    text: `Tres habitaciones, de ${units["familiar-99"].label} y ${units["familiar-115"].label}.`,
    image: scene("apartamentos"),
  },
  "/apartaestudios/": {
    text: "Tres tipos, de 28,86 a 39,76\u00a0m², en los pisos 6\u00a0y\u00a07.",
    image: scene("apartaestudios"),
  },
  "/barrio-la-toscana/": {
    text: "Qué queda cerca y cómo llegar.",
    image: (
      <Picture image={location.aerial.image} alt="" sizes="(max-width: 40rem) 92vw, (max-width: 80rem) 46vw, 38rem" />
    ),
  },
};

export function Related({ paths }: { paths: readonly InnerPath[] }) {
  return (
    <section className={styles.section} aria-labelledby="titulo-relacionadas">
      <div className={styles.content}>
        <h2 id="titulo-relacionadas">Mira también</h2>
        <ul className={styles.cards}>
          {paths.map((path) => (
            <li key={path}>
              <a href={path} className={styles.card}>
                <div className={styles.frame}>{CARDS[path].image}</div>
                <h3>
                  {pageAt(path).name}
                  <Icon name="arrow" size={26} />
                </h3>
                <p>{CARDS[path].text}</p>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
