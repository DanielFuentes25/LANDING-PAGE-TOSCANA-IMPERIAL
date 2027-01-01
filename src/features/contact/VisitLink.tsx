import { contact } from "@/content/project.ts";
import { whatsappLink } from "@/shared/lib/links.ts";
import { type ButtonLook, buttonClass } from "@/shared/ui/button-class.ts";

interface VisitLinkProps {
  message: string;
  look: ButtonLook;
  compact?: boolean;
  className?: string | undefined;
}

export function VisitLink({ message, look, compact = false, className = "" }: VisitLinkProps) {
  return (
    <a
      className={`${buttonClass(look, compact)} ${className}`.trim()}
      href={whatsappLink(contact.whatsappE164, message)}
      target="_blank"
      rel="noopener noreferrer"
    >
      Agenda tu visita
    </a>
  );
}
