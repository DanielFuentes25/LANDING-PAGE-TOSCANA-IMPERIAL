import { contact, project } from "@/content/project.ts";
import { whatsappLink } from "@/shared/lib/links.ts";
import { buttonClass } from "@/shared/ui/button-class.ts";
import { Icon } from "@/shared/ui/Icon.tsx";
import styles from "./Hero.module.css";

export function Hero({ onStart }: { onStart: () => void }) {
  const { totals, place } = project;
  return (
    <section id="inicio" data-stop className={styles.hero} aria-labelledby="titulo-inicio">
      <div className={styles.text} data-copy>
        <h1 id="titulo-inicio" className={styles.title}>
          Vive La Toscana <span>desde lo alto</span>
        </h1>
        <p className={styles.lead}>
          {totals.units} unidades en el barrio {place.neighborhood}, {place.city}: apartamentos familiares y
          apartaestudios para vivir o invertir.
        </p>
        <div className={styles.actions}>
          <a
            href="#lobby"
            className={buttonClass("gold")}
            onClick={(event) => {
              event.preventDefault();
              onStart();
            }}
          >
            Recorre los pisos
            <Icon name="down" size={20} />
          </a>
          <a
            href={whatsappLink(contact.whatsappE164, contact.greeting)}
            className={buttonClass("onDark")}
            target="_blank"
            rel="noopener noreferrer"
          >
            Agenda tu visita
          </a>
        </div>
        <p className={styles.note}>Recreación 3D ilustrativa, hecha sobre los planos del proyecto.</p>
      </div>
    </section>
  );
}
