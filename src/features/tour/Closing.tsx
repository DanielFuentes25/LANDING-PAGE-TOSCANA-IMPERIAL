import { project } from "@/content/project.ts";
import styles from "./Closing.module.css";

export function Closing() {
  const { totals } = project;
  return (
    <section data-stop className={styles.closing} aria-labelledby="titulo-edificio">
      <div className={styles.text} data-copy>
        <h2 id="titulo-edificio">
          {totals.units} unidades. <span>Un solo edificio.</span>
        </h2>
        <dl className={styles.totals}>
          <div>
            <dd>{totals.family}</dd>
            <dt>apartamentos familiares</dt>
          </div>
          <div>
            <dd>{totals.studios}</dd>
            <dt>apartaestudios</dt>
          </div>
        </dl>
        <p>{project.description}</p>
      </div>
    </section>
  );
}
