import { map } from "@/content/project.ts";
import { directionsLink } from "@/shared/lib/links.ts";
import { type ButtonLook, buttonClass } from "@/shared/ui/button-class.ts";
import { Icon } from "@/shared/ui/Icon.tsx";

export function MapLinks({ className, look }: { className?: string | undefined; look: ButtonLook }) {
  return (
    <div className={className}>
      <a
        className={buttonClass("gold")}
        href={directionsLink(map.latitude, map.longitude)}
        target="_blank"
        rel="noopener noreferrer"
      >
        <Icon name="route" size={20} />
        Cómo llegar
      </a>
      <a className={buttonClass(look)} href={map.link} target="_blank" rel="noopener noreferrer">
        <Icon name="pin" size={20} />
        Abrir en Google Maps
      </a>
    </div>
  );
}
