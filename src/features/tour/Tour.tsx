import { useRef } from "react";
import { project } from "@/content/project.ts";
import { Closing } from "./Closing.tsx";
import { ElevatorPanel } from "./ElevatorPanel.tsx";
import { FloorCard } from "./FloorCard.tsx";
import { Hero } from "./Hero.tsx";
import { chapters, stopAnchor } from "./itinerary.ts";
import { Stage } from "./Stage.tsx";
import styles from "./Tour.module.css";
import { useTourScroll } from "./use-tour-scroll.ts";

export function Tour() {
  const root = useRef<HTMLDivElement>(null);
  const goTo = useTourScroll(root);
  return (
    <div className={styles.tour} ref={root}>
      <Stage />
      <div className={styles.panel}>
        <ElevatorPanel onSelect={goTo} />
      </div>
      <div className={styles.content}>
        <Hero onStart={() => goTo(1)} />
        <section id="pisos" aria-labelledby="titulo-pisos">
          <h2 id="titulo-pisos" className="solo-lectores">
            Recorre los pisos de {project.shortName}
          </h2>
          {chapters.map((chapter) => (
            <article
              key={chapter.id}
              id={chapter.id}
              className={styles.chapter}
              aria-labelledby={`titulo-${chapter.id}`}
            >
              <div className={styles.steps} aria-hidden="true">
                {chapter.stops.map((stop, i) => (
                  <div key={i} id={stopAnchor(stop)} data-stop className={styles[stop.length]} />
                ))}
              </div>
              <div className={styles.sticky}>
                <FloorCard chapter={chapter} />
              </div>
            </article>
          ))}
        </section>
        <Closing />
      </div>
    </div>
  );
}
