import { contact, project, REFERENCE_NOTE } from "@/content/project.ts";
import { whatsappLink } from "@/shared/lib/links.ts";
import { buttonClass } from "@/shared/ui/button-class.ts";
import { Picture } from "@/shared/ui/Picture.tsx";
import { CallButton } from "./CallButton.tsx";
import styles from "./Contact.module.css";

export function Contact() {
  return (
    <section id="contacto" className={styles.section} aria-labelledby="titulo-contacto">
      <div className={styles.content}>
        <div className={styles.text}>
          <h2 id="titulo-contacto">
            {project.slogan.lead} <span>{project.slogan.close}</span>
          </h2>
          <dl className={styles.lines}>
            {contact.lines.map(({ label, e164 }) => (
              <div key={e164}>
                <dt>WhatsApp</dt>
                <dd>
                  <a href={whatsappLink(e164, contact.greeting)} target="_blank" rel="noopener noreferrer">
                    {label}
                  </a>
                </dd>
              </div>
            ))}
          </dl>
          <div className={styles.actions}>
            <a
              className={buttonClass("gold")}
              href={whatsappLink(contact.whatsappE164, contact.greeting)}
              target="_blank"
              rel="noopener noreferrer"
            >
              Agenda tu visita
            </a>
            <CallButton className={buttonClass("onDark")} />
          </div>
        </div>
        <figure className={styles.figure}>
          <Picture
            image="fachada-recorte"
            alt={`Fachada de ${project.name}`}
            sizes="(max-width: 60rem) 80vw, 34rem"
            className={styles.building}
          />
          <figcaption>{REFERENCE_NOTE}</figcaption>
        </figure>
      </div>
    </section>
  );
}
