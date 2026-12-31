import { type KeyboardEvent, useId, useRef, useState } from "react";
import { contact, units } from "@/content/project.ts";
import type { UnitId } from "@/content/types.ts";
import { whatsappLink } from "@/shared/lib/links.ts";
import { buttonClass } from "@/shared/ui/button-class.ts";
import { Icon } from "@/shared/ui/Icon.tsx";
import styles from "./FloorCard.module.css";
import { type Chapter, stops } from "./itinerary.ts";
import { PlanDialog } from "./PlanDialog.tsx";
import { selectUnit, useTour } from "./tour-store.ts";

const STEP: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

export function FloorCard({ chapter }: { chapter: Chapter }) {
  const first = stops.indexOf(chapter.stops[0]!);
  const last = first + chapter.stops.length - 1;
  const level = useTour((s) => stops[Math.min(last, Math.max(first, s.stop))]!.level);
  const picked = useTour((s) => (s.stop >= first && s.stop <= last ? selectUnit(s) : null));
  const choose = useTour((s) => s.choose);
  const active = picked && chapter.units.includes(picked) ? picked : (chapter.units[0] ?? null);
  const [plan, setPlan] = useState<UnitId | null>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const base = useId();

  const onKeyDown = (event: KeyboardEvent): void => {
    const step = STEP[event.key];
    if (!step || !active) return;
    event.preventDefault();
    const next = (chapter.units.indexOf(active) + step + chapter.units.length) % chapter.units.length;
    choose(chapter.units[next]!);
    tabs.current?.querySelectorAll("button")[next]?.focus();
  };

  return (
    <div className={styles.card} data-solid data-copy data-brief={active === null}>
      <div className={styles.head}>
        <p className={styles.number} aria-hidden="true">
          <span key={level}>{level === 1 ? "L" : level}</span>
        </p>
        <div>
          <p className={styles.floors}>{chapter.floors}</p>
          <h3 id={`titulo-${chapter.id}`}>{chapter.title}</h3>
        </div>
      </div>
      <p className={styles.text}>{chapter.text}</p>

      {active && (
        <>
          <div
            className={styles.tabs}
            role="tablist"
            aria-label={`Unidades en ${chapter.floors.toLowerCase()}`}
            ref={tabs}
          >
            {chapter.units.map((id) => (
              <button
                key={id}
                type="button"
                role="tab"
                id={`${base}-${id}`}
                aria-selected={id === active}
                aria-controls={`${base}-${id}-ficha`}
                tabIndex={id === active ? 0 : -1}
                className={styles.tab}
                onClick={() => choose(id)}
                onKeyDown={onKeyDown}
              >
                {units[id].label}
              </button>
            ))}
          </div>
          {chapter.units.map((id) => {
            const unit = units[id];
            return (
              <div
                key={id}
                role="tabpanel"
                id={`${base}-${id}-ficha`}
                aria-labelledby={`${base}-${id}`}
                hidden={id !== active}
                className={styles.unit}
              >
                <div className={styles.figures}>
                  {unit.area ? (
                    <p className={styles.area}>
                      {unit.area} <span>m²</span>
                    </p>
                  ) : (
                    <p className={styles.place}>{unit.name}</p>
                  )}
                  <p className={styles.summary}>{unit.summary}</p>
                </div>
                {unit.features.length > 0 && <p className={styles.features}>{unit.features.join(", ")}.</p>}
                {unit.note && <p className={styles.warning}>{unit.note}.</p>}
                <div className={styles.actions}>
                  <button type="button" className={buttonClass("gold", true)} onClick={() => setPlan(id)}>
                    <Icon name="plan" size={19} />
                    Ver plano
                  </button>
                  <a
                    className={`${buttonClass("onDark", true)} ${styles.ask}`}
                    href={whatsappLink(contact.whatsappE164, unit.inquiry)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {unit.kind === "zona-comun" ? "Preguntar" : "Preguntar por esta unidad"}
                  </a>
                </div>
              </div>
            );
          })}
        </>
      )}
      {plan && <PlanDialog unit={units[plan]} onClose={() => setPlan(null)} />}
    </div>
  );
}
