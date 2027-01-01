import { units } from "@/content/project.ts";
import type { UnitId } from "@/content/types.ts";
import { ArrowLink } from "@/shared/ui/ArrowLink.tsx";
import { buildingFloors } from "./floors.ts";
import styles from "./FloorStack.module.css";

interface FloorStackProps {
  title: string;
  text: string;
  highlight: readonly UnitId[];
}

function Cells({ ids, highlight }: { ids: readonly UnitId[]; highlight: readonly UnitId[] }) {
  return (
    <span className={styles.cells}>
      {ids.map((id) => (
        <span key={id} className={styles.unit} data-on={highlight.includes(id)}>
          {units[id].label}
        </span>
      ))}
    </span>
  );
}

export function FloorStack({ title, text, highlight }: FloorStackProps) {
  return (
    <section className={styles.section} aria-labelledby="titulo-por-piso">
      <div className={styles.content}>
        <div className={styles.text}>
          <h2 id="titulo-por-piso">{title}</h2>
          <p>{text}</p>
          <ArrowLink href="/#pisos">Recorrer el edificio en 3D</ArrowLink>
        </div>
        <ul className={styles.stack}>
          {buildingFloors.map(({ level, units: own }) => (
            <li key={level} className={styles.floor}>
              <span className={styles.level}>
                <span className="solo-lectores">{level === 1 ? "Lobby:" : "Piso"} </span>
                <span aria-hidden={level === 1}>{level === 1 ? "L" : level}</span>
              </span>
              {own.length === 0 ? (
                <span className={styles.unit}>Lobby y recepción</span>
              ) : (
                <span className={styles.units}>
                  <Cells ids={own.slice(0, 1)} highlight={highlight} />
                  <Cells ids={own.slice(1)} highlight={highlight} />
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
