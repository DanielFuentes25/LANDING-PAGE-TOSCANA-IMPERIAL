import { location, map, project, REFERENCE_NOTE } from "@/content/project.ts";
import { directionsLink, mapEmbedLink } from "@/shared/lib/links.ts";
import { buttonClass } from "@/shared/ui/button-class.ts";
import { Icon } from "@/shared/ui/Icon.tsx";
import { Picture } from "@/shared/ui/Picture.tsx";
import styles from "./Location.module.css";

export function Location() {
  return (
    <section id="ubicacion" className={styles.section} aria-labelledby="titulo-ubicacion">
      <div className={styles.content}>
        <div className={styles.text}>
          <h2 id="titulo-ubicacion">{location.title}</h2>
          <p className={styles.lead}>{location.intro}</p>
          <div className={styles.actions}>
            <a
              className={buttonClass("gold")}
              href={directionsLink(map.latitude, map.longitude)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Icon name="route" size={20} />
              Cómo llegar
            </a>
            <a className={buttonClass("onLight")} href={map.link} target="_blank" rel="noopener noreferrer">
              <Icon name="pin" size={20} />
              Abrir en Google Maps
            </a>
          </div>
        </div>
        <iframe
          className={styles.map}
          src={mapEmbedLink(map.latitude, map.longitude)}
          title={`Mapa de Google con la ubicación de ${project.name}`}
          loading="lazy"
          sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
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
        <ul className={styles.highlights}>
          {location.highlights.map(({ title, text }) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
