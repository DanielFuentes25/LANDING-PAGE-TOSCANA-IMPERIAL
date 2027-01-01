import type { Page } from "@/content/pages.ts";
import { location, REFERENCE_NOTE } from "@/content/project.ts";
import { VisitLink } from "@/features/contact/VisitLink.tsx";
import { Cover } from "@/features/cover/Cover.tsx";
import { Nearby, NeighborhoodMap } from "@/features/location/Nearby.tsx";
import { Related } from "@/features/related/Related.tsx";
import { buttonClass } from "@/shared/ui/button-class.ts";
import { Picture } from "@/shared/ui/Picture.tsx";

export function Neighborhood({ page }: { page: Page }) {
  const { image, alt, caption } = location.aerial;
  return (
    <>
      <Cover
        page={page}
        title="Vivir en el barrio"
        accent="La Toscana, Sincelejo"
        lead="Colegios, centros comerciales y parques a los que puedes llegar caminando desde Toscana Imperial."
        note={`${caption}. ${REFERENCE_NOTE}.`}
        picture={<Picture image={image} alt={alt} sizes="(max-width: 66rem) 110vw, 68vw" priority />}
      >
        <a href="#cerca" className={buttonClass("gold")}>
          Ver qué queda cerca
        </a>
        <VisitLink message={page.message} look="onDark" />
      </Cover>
      <Nearby />
      <NeighborhoodMap />
      <Related paths={["/apartamentos/", "/apartaestudios/"]} />
    </>
  );
}
