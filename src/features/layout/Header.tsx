import { useRef, useState } from "react";
import logo from "@/assets/imagenes/logo-horizontal.webp?url";
import type { Page } from "@/content/pages.ts";
import { project } from "@/content/project.ts";
import { CallButton } from "@/features/contact/CallButton.tsx";
import { VisitLink } from "@/features/contact/VisitLink.tsx";
import { useTour } from "@/features/tour/tour-store.ts";
import { buttonClass } from "@/shared/ui/button-class.ts";
import { Icon } from "@/shared/ui/Icon.tsx";
import styles from "./Header.module.css";
import { menuLinks } from "./links.ts";

export function Header({ page }: { page: Page }) {
  const atHome = page.path === "/";
  const overStage = useTour((s) => atHome && s.active);
  const links = menuLinks(page).map(
    (link) => ({ ...link, current: link.href === page.path ? "page" : undefined }) as const,
  );
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDialogElement>(null);

  const show = (): void => {
    menu.current?.showModal();
    setOpen(true);
  };
  const hide = (): void => menu.current?.close();

  return (
    <header className={styles.header} data-over-stage={overStage}>
      <a href={atHome ? "#inicio" : "/"} className={styles.logo}>
        <img src={logo} alt={`${project.name}, ir al inicio`} width={560} height={123} />
      </a>
      <nav className={styles.nav} aria-label="Principal">
        <ul>
          {links.map(({ href, label, current }) => (
            <li key={href}>
              <a href={href} aria-current={current}>
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <VisitLink message={page.message} look="gold" compact className={styles.cta} />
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
        <nav aria-label="Principal">
          <ul>
            {links.map(({ href, label, current }) => (
              <li key={href}>
                <a href={href} aria-current={current} onClick={hide}>
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className={styles.menuContact}>
          <VisitLink message={page.message} look="gold" />
          <CallButton className={buttonClass("onDark")} />
        </div>
      </dialog>
    </header>
  );
}
