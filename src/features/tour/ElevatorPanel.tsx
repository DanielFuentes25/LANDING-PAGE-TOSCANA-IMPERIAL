import { Icon } from "@/shared/ui/Icon.tsx";
import styles from "./ElevatorPanel.module.css";
import { elevatorButtons, stops } from "./itinerary.ts";
import { selectLevel, useTour } from "./tour-store.ts";

export function ElevatorPanel({ onSelect }: { onSelect: (stop: number) => void }) {
  const level = useTour(selectLevel);
  const shown = useTour((s) => s.active && s.stop > 0 && s.stop < stops.length - 1);
  const direction = useTour((s) => s.direction);
  const current = elevatorButtons.find((button) => button.level === level);

  return (
    <nav className={styles.panel} data-panel data-shown={shown} inert={!shown} aria-label="Pisos del edificio">
      <p className={styles.display} aria-hidden="true">
        <Icon name={direction > 0 ? "up" : "down"} size={16} />
        <span key={level}>{current?.label}</span>
      </p>
      <ul className={styles.buttons}>
        {elevatorButtons.map((button) => (
          <li key={button.level}>
            <button
              type="button"
              className={styles.button}
              aria-label={button.name}
              aria-current={button.level === level ? "true" : undefined}
              onClick={() => onSelect(button.stop)}
            >
              {button.label}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
