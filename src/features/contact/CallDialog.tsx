import { useRef } from "react";
import { contact } from "@/content/project.ts";
import { phoneLink } from "@/shared/lib/links.ts";
import { useCloseOutside } from "@/shared/lib/use-close-outside.ts";
import { Icon } from "@/shared/ui/Icon.tsx";
import { CALL_DIALOG_ID } from "./call-dialog.ts";
import styles from "./CallDialog.module.css";

export function CallDialog() {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = (): void => dialog.current?.close();
  useCloseOutside(dialog);

  return (
    <dialog ref={dialog} id={CALL_DIALOG_ID} className={styles.dialog} aria-labelledby="titulo-llamar">
      <div className={styles.sheet}>
        <h2 id="titulo-llamar">¿A qué número quieres llamar?</h2>
        <ul className={styles.numbers}>
          {contact.lines.map(({ label, e164 }) => (
            <li key={e164}>
              <a href={phoneLink(e164)} onClick={close}>
                <Icon name="phone" size={24} />
                {label}
              </a>
            </li>
          ))}
        </ul>
        <button type="button" className={styles.close} aria-label="Cerrar" onClick={close}>
          <Icon name="close" />
        </button>
      </div>
    </dialog>
  );
}
