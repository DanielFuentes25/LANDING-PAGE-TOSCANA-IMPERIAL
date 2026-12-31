import { useRef, useState } from "react";
import logo from "@/assets/imagenes/logo-horizontal.webp?url";
import { contact, project } from "@/content/project.ts";
import { CallButton } from "@/features/contact/CallButton.tsx";
import { useTour } from "@/features/tour/tour-store.ts";
import { whatsappLink } from "@/shared/lib/links.ts";
import { buttonClass } from "@/shared/ui/button-class.ts";
import { Icon } from "@/shared/ui/Icon.tsx";
import styles from "./Header.module.css";
import { NAV_LINKS } from "./links.ts";

export function Header() {
  const overStage = useTour((s) => s.active);
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDialogElement>(null);

  const show = (): void => {
    menu.current?.showModal();
    setOpen(true);
  };
  const hide = (): void => menu.current?.close();

  return (
    <header className={styles.header} data-over-stage={overStage}>
      <a href="#inicio" className={styles.logo}>
        <img src={logo} alt={`${project.name}, ir al inicio`} width={560} height={123} />
      </a>
      <nav className={styles.nav} aria-label="Secciones">
        <ul>
          {NAV_LINKS.map(({ href, label }) => (
            <li key={href}>
              <a href={href}>{label}</a>
            </li>
          ))}
        </ul>
      </nav>
      <a
        className={`${buttonClass("gold", true)} ${styles.cta}`}
        href={whatsappLink(contact.whatsappE164, contact.greeting)}
        target="_blank"
        rel="noopener noreferrer"
      >
        Agenda tu visita
      </a>
      <button
        type="button"
        className={styles.toggle}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="Abrir menú"
        onClick={show}
      >
        <Icon name="menu" size={26} />
      </button>

      <dialog ref={menu} className={styles.menu} aria-label="Menú" onClose={() => setOpen(false)}>
        <button type="button" className={styles.close} aria-label="Cerrar menú" onClick={hide}>
          <Icon name="close" size={26} />
        </button>
        <nav aria-label="Secciones">
          <ul>
            {NAV_LINKS.map(({ href, label }) => (
              <li key={href}>
                <a href={href} onClick={hide}>
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className={styles.menuContact}>
          <a
            className={buttonClass("gold")}
            href={whatsappLink(contact.whatsappE164, contact.greeting)}
            target="_blank"
            rel="noopener noreferrer"
          >
            Agenda tu visita
          </a>
          <CallButton className={buttonClass("onDark")} />
        </div>
      </dialog>
    </header>
  );
}
