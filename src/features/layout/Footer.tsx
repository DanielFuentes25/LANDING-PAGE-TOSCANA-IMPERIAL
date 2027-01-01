import logo from "@/assets/imagenes/logo-vertical.webp?url";
import type { Page } from "@/content/pages.ts";
import { contact, map, NO_PARKING_NOTE, project } from "@/content/project.ts";
import { CallButton } from "@/features/contact/CallButton.tsx";
import { chapters, floorRange } from "@/features/tour/itinerary.ts";
import { directionsLink, whatsappLink } from "@/shared/lib/links.ts";
import { Icon } from "@/shared/ui/Icon.tsx";
import styles from "./Footer.module.css";
import { footerLinks, homeSection } from "./links.ts";

const directory = chapters.toReversed();

export function Footer({ page }: { page: Page }) {
  const { name, motto, place } = project;
  return (
    <footer className={styles.footer}>
      <div className={styles.content}>
        <div>
          <img src={logo} alt={name} width={640} height={518} loading="lazy" className={styles.logo} />
          <p className={styles.motto}>{motto.join(" · ")}</p>
        </div>

        <section aria-labelledby="pie-contacto">
          <h2 id="pie-contacto">Contacto</h2>
          <address className={styles.contact}>
            {contact.lines.map(({ label, e164 }) => (
              <a key={e164} href={whatsappLink(e164, contact.greeting)} target="_blank" rel="noopener noreferrer">
                <Icon name="chat" size={20} />
                WhatsApp: {label}
              </a>
            ))}
            <CallButton />
            <a href={map.link} target="_blank" rel="noopener noreferrer">
              <Icon name="pin" size={20} />
              <span>
                Barrio {place.neighborhood}, {place.city}, {place.department}, {place.country}
              </span>
            </a>
            <a href={directionsLink(map.latitude, map.longitude)} target="_blank" rel="noopener noreferrer">
              <Icon name="route" size={20} />
              Cómo llegar
            </a>
          </address>
        </section>

        <nav aria-labelledby="pie-pisos">
          <h2 id="pie-pisos">Piso por piso</h2>
          <ul className={styles.directory}>
            {directory.map((chapter) => (
              <li key={chapter.id}>
                <a href={homeSection(page, chapter.id)}>
                  <span className={styles.floor} aria-hidden="true">
                    {floorRange(chapter)}
                  </span>
                  <span>
                    <span className="solo-lectores">{chapter.floors}: </span>
                    {chapter.title}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-labelledby="pie-secciones">
          <h2 id="pie-secciones">Explora</h2>
          <ul className={styles.explore}>
            {footerLinks(page).map(({ href, label }) => (
              <li key={href}>
                <a href={href} aria-current={href === page.path ? "page" : undefined}>
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className={styles.base}>
        <p>© {name}</p>
        <p className={styles.legal}>
          Imágenes de referencia. El modelo 3D es una recreación ilustrativa hecha sobre los planos del proyecto, y su
          entorno también es ilustrativo. {NO_PARKING_NOTE}
        </p>
        <a href="#inicio" className={styles.top}>
          Volver arriba
          <Icon name="up" size={18} />
        </a>
      </div>
    </footer>
  );
}
