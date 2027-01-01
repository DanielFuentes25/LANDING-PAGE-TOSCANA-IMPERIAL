import { interiors } from "@/content/project.ts";
import { ArrowLink } from "@/shared/ui/ArrowLink.tsx";
import { Figure } from "@/shared/ui/Figure.tsx";
import styles from "./Interiors.module.css";

const WIDE = "(max-width: 48rem) 92vw, (max-width: 80rem) 54vw, 44rem";
const NARROW = "(max-width: 48rem) 92vw, (max-width: 80rem) 38vw, 31rem";
const SMALL = "(max-width: 48rem) 80vw, 20rem";

function FamilyPhotos({ linked }: { linked: boolean }) {
  return (
    <div className={styles.wall}>
      <div className={styles.intro}>
        <h2 id="titulo-por-dentro">Así se ve por dentro</h2>
        <p>
          Cocina abierta con isla, ventanales de piso a techo y balcones para mirar la ciudad. Estos son los ambientes
          que presenta el portafolio.
        </p>
        {linked && <ArrowLink href="/apartamentos/">Ver los apartamentos y sus planos</ArrowLink>}
      </div>
      {interiors.family.map((photo, i) => (
        <Figure key={photo.image} photo={photo} sizes={i === 2 || i === 3 ? NARROW : WIDE} className={styles.photo} />
      ))}
    </div>
  );
}

function StudioPhotos({ alone }: { alone: boolean }) {
  return (
    <div className={styles.studios} data-alone={alone}>
      <div>
        {alone ? <h2 id="titulo-por-dentro">Así se ven por dentro</h2> : <h3>Los apartaestudios</h3>}
        <p>Un ambiente propio, con todo a la mano.</p>
        {!alone && <ArrowLink href="/apartaestudios/">Comparar los tres tipos</ArrowLink>}
      </div>
      <ul>
        {interiors.studios.map((photo) => (
          <li key={photo.image}>
            <Figure photo={photo} sizes={SMALL} />
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Interiors({ only }: { only?: "family" | "studios" }) {
  return (
    <section id="por-dentro" className={styles.section} aria-labelledby="titulo-por-dentro">
      <div className={styles.content}>
        {only !== "studios" && <FamilyPhotos linked={!only} />}
        {only !== "family" && <StudioPhotos alone={only === "studios"} />}
      </div>
    </section>
  );
}
