import { contact, units } from "@/content/project.ts";
import { selectUnit, useTour } from "@/features/tour/tour-store.ts";
import { whatsappLink } from "@/shared/lib/links.ts";
import { WhatsappMark } from "@/shared/ui/WhatsappMark.tsx";
import styles from "./WhatsappButton.module.css";

export function WhatsappButton() {
  const unit = useTour((s) => (s.active ? selectUnit(s) : null));
  const message = unit ? units[unit].inquiry : contact.greeting;
  return (
    <a
      className={styles.button}
      href={whatsappLink(contact.whatsappE164, message)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escríbenos por WhatsApp"
    >
      <WhatsappMark size={34} />
    </a>
  );
}
