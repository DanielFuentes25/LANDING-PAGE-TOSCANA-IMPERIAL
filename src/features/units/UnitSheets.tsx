import { contact, REFERENCE_NOTE, units } from "@/content/project.ts";
import type { Rooms, UnitId } from "@/content/types.ts";
import { whatsappLink } from "@/shared/lib/links.ts";
import { ArrowLink } from "@/shared/ui/ArrowLink.tsx";
import { buttonClass } from "@/shared/ui/button-class.ts";
import { Picture } from "@/shared/ui/Picture.tsx";
import { floorsOf, tourLink } from "./floors.ts";
import styles from "./UnitSheets.module.css";

function balconies({ balconies: amount, balconyPlace }: Rooms): string {
  if (amount === 0) return "No tiene";
  return balconyPlace ? `${amount}: ${balconyPlace}` : String(amount);
}

interface UnitSheetsProps {
  title: string;
  lead: string;
  ids: readonly UnitId[];
  layout: "rows" | "columns";
  ask: string;
}

export function UnitSheets({ title, lead, ids, layout, ask }: UnitSheetsProps) {
  const sizes = layout === "rows" ? "(max-width: 60rem) 92vw, 44rem" : "(max-width: 60rem) 92vw, 30rem";
  return (
    <section id="planos" className={styles.section} aria-labelledby="titulo-planos">
      <div className={styles.content}>
        <header className={styles.head}>
          <h2 id="titulo-planos">{title}</h2>
          <p>{lead}</p>
        </header>
        <div className={styles[layout]}>
          {ids.map((id) => {
            const unit = units[id];
            const { area, rooms } = unit;
            if (!area || !rooms) return null;
            return (
              <article key={id} className={styles.unit} aria-labelledby={`titulo-${id}`}>
                <h3 id={`titulo-${id}`} className={styles.title}>
                  <span className={styles.name}>{unit.name}</span>{" "}
                  <span className={styles.area}>
                    {area} <small>m²</small>
                  </span>
                </h3>
                <figure className={styles.plan} data-unit={id}>
                  <Picture image={unit.plan.image} alt={unit.plan.alt} sizes={sizes} />
                  <figcaption>{REFERENCE_NOTE}</figcaption>
                </figure>
                <dl className={styles.specs}>
                  <div>
                    <dt>Habitaciones</dt>
                    <dd>{rooms.bedrooms}</dd>
                  </div>
                  <div>
                    <dt>Baños</dt>
                    <dd>{rooms.baths}</dd>
                  </div>
                  <div>
                    <dt>Balcones</dt>
                    <dd>{balconies(rooms)}</dd>
                  </div>
                  <div>
                    <dt>Pisos</dt>
                    <dd>{floorsOf(id)}</dd>
                  </div>
                  {unit.note && (
                    <div>
                      <dt>Parqueadero</dt>
                      <dd>No incluye</dd>
                    </div>
                  )}
                </dl>
                <div className={styles.actions}>
                  <a
                    className={buttonClass("gold")}
                    href={whatsappLink(contact.whatsappE164, unit.inquiry)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {ask}
                  </a>
                  <ArrowLink href={tourLink(id)}>Verlo en 3D</ArrowLink>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
