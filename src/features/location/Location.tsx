import { location, REFERENCE_NOTE } from "@/content/project.ts";
import { ArrowLink } from "@/shared/ui/ArrowLink.tsx";
import { Picture } from "@/shared/ui/Picture.tsx";
import { GoogleMap } from "./GoogleMap.tsx";
import styles from "./Location.module.css";
import { MapLinks } from "./MapLinks.tsx";

export function Location() {
  return (
    <section id="ubicacion" className={styles.section} aria-labelledby="titulo-ubicacion">
      <div className={styles.content}>
        <div className={styles.text}>
          <h2 id="titulo-ubicacion">{location.title}</h2>
          <p className={styles.lead}>{location.intro}</p>
          <MapLinks className={styles.actions} look="onLight" />
        </div>
        <GoogleMap className={styles.map} />
        <figure className={styles.aerial}>
          <Picture
            image={location.aerial.image}
            alt={location.aerial.alt}
            sizes="(max-width: 48rem) 92vw, (max-width: 80rem) 46vw, 36rem"
            className={styles.image}
          />
          <figcaption>
            {location.aerial.caption}. {REFERENCE_NOTE}.
          </figcaption>
        </figure>
        <div className={styles.highlights}>
          <ul>
            {location.highlights.map(({ title, text }) => (
              <li key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ul>
          <ArrowLink href="/barrio-la-toscana/">Ver qué queda cerca, a pie</ArrowLink>
        </div>
      </div>
    </section>
  );
}
