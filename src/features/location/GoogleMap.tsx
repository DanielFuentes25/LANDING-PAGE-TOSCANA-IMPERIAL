import { map, project } from "@/content/project.ts";
import { mapEmbedLink } from "@/shared/lib/links.ts";

export function GoogleMap({ className }: { className?: string | undefined }) {
  return (
    <iframe
      className={className}
      src={mapEmbedLink(map.latitude, map.longitude)}
      title={`Mapa de Google con la ubicación de ${project.name}`}
      loading="lazy"
      sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      referrerPolicy="strict-origin-when-cross-origin"
      allowFullScreen
    />
  );
}
