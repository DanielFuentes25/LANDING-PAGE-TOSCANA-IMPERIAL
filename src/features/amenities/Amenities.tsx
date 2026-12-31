import { amenities, REFERENCE_NOTE } from "@/content/project.ts";
import { Icon, type IconName } from "@/shared/ui/Icon.tsx";
import { Picture } from "@/shared/ui/Picture.tsx";
import styles from "./Amenities.module.css";

const SIZES = ["58vw", "42vw", "42vw", "34vw", "34vw", "34vw"];
const ICONS: Record<string, IconName> = { "Salón social": "social", "Iluminación y ventilación natural": "light" };

export function Amenities() {
  return (
    <section id="zonas" className={styles.section} aria-labelledby="titulo-zonas">
      <div className={styles.content}>
        <h2 id="titulo-zonas">Del lobby a la terraza</h2>
        <p className={styles.lead}>Zonas y servicios del Edificio Toscana Imperial.</p>
        <ul className={styles.grid}>
          {amenities.map(({ name, detail, photo }, i) => (
            <li key={name} className={photo ? styles.photo : styles.text}>
              {photo ? (
                <>
                  <Picture
                    image={photo.image}
                    alt={photo.alt}
                    sizes={`(max-width: 48rem) 92vw, (max-width: 80rem) ${SIZES[i]}, 45rem`}
                    className={styles.image}
                  />
                  <div className={styles.label}>
                    <h3>{name}</h3>
                    {detail && <p>{detail}</p>}
                    <small>{REFERENCE_NOTE}</small>
                  </div>
                </>
              ) : (
                <>
                  <span className={styles.icon}>
                    <Icon name={ICONS[name] ?? "light"} size={34} />
                  </span>
                  <div>
                    <h3>{name}</h3>
                    {detail && <p>{detail}</p>}
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
