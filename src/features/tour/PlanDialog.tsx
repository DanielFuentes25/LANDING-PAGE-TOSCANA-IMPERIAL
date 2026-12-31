import { useEffect, useRef } from "react";
import { REFERENCE_NOTE } from "@/content/project.ts";
import type { Unit } from "@/content/types.ts";
import { useCloseOutside } from "@/shared/lib/use-close-outside.ts";
import { Icon } from "@/shared/ui/Icon.tsx";
import { Picture } from "@/shared/ui/Picture.tsx";
import styles from "./PlanDialog.module.css";

export function PlanDialog({ unit, onClose }: { unit: Unit; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useCloseOutside(dialog);

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  return (
    <dialog ref={dialog} className={styles.dialog} aria-label={`Plano: ${unit.plan.caption}`} onClose={onClose}>
      <div className={styles.sheet}>
        <header className={styles.head}>
          <div>
            <h3>{unit.plan.caption}</h3>
            <p>{unit.summary}</p>
          </div>
          <button
            type="button"
            className={styles.close}
            aria-label="Cerrar plano"
            onClick={() => dialog.current?.close()}
          >
            <Icon name="close" />
          </button>
        </header>
        <Picture
          image={unit.plan.image}
          alt={unit.plan.alt}
          sizes="(max-width: 48rem) 92vw, 44rem"
          className={styles.plan}
        />
        <p className={styles.note}>
          {REFERENCE_NOTE}. Plano del portafolio del proyecto{unit.note ? `. ${unit.note}` : ""}.
        </p>
      </div>
    </dialog>
  );
}
