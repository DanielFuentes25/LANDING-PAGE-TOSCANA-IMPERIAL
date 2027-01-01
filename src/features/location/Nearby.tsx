import { MEASURED_ON, nearby, walkingDistance } from "@/content/neighborhood.ts";
import { GoogleMap } from "./GoogleMap.tsx";
import { MapLinks } from "./MapLinks.tsx";
import styles from "./Nearby.module.css";

export function Nearby() {
  return (
    <section id="cerca" className={styles.section} aria-labelledby="titulo-cerca">
      <div className={styles.content}>
        <header className={styles.head}>
          <h2 id="titulo-cerca">Qué queda cerca, a pie</h2>
          <p>La distancia es la de la ruta caminando desde el edificio, no en línea recta.</p>
        </header>
        <ol className={styles.places}>
          {nearby.map(({ name, kind, meters }) => (
            <li key={name}>
              <span className={styles.distance}>{walkingDistance(meters)}</span>
              <span>
                <span className={styles.name}>{name}</span>
                <span className={styles.kind}>{kind}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className={styles.source}>Distancias aproximadas según Google Maps, consultadas el {MEASURED_ON}.</p>
      </div>
    </section>
  );
}

export function NeighborhoodMap() {
  return (
    <section id="mapa" className={styles.mapSection} aria-labelledby="titulo-mapa">
      <div className={styles.mapContent}>
        <div>
          <h2 id="titulo-mapa">Un barrio con nombre italiano</h2>
          <p className={styles.mapText}>
            La Toscana lleva el nombre de la región de Italia, y a unas cuadras están los barrios Florencia y Venecia.
            El edificio queda junto a la Calle 23D, cerca del Parque Rojo.
          </p>
          <MapLinks className={styles.mapLinks} look="onDark" />
        </div>
        <GoogleMap className={styles.map} />
      </div>
    </section>
  );
}
