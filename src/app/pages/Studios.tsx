import type { Page } from "@/content/pages.ts";
import { studioQuestions } from "@/content/questions.ts";
import { VisitLink } from "@/features/contact/VisitLink.tsx";
import { Cover } from "@/features/cover/Cover.tsx";
import { SceneImage } from "@/features/cover/SceneImage.tsx";
import { Interiors } from "@/features/interiors/Interiors.tsx";
import { Questions } from "@/features/questions/Questions.tsx";
import { Related } from "@/features/related/Related.tsx";
import { FloorStack } from "@/features/units/FloorStack.tsx";
import { UnitSheets } from "@/features/units/UnitSheets.tsx";
import { buttonClass } from "@/shared/ui/button-class.ts";

export function Studios({ page }: { page: Page }) {
  return (
    <>
      <Cover
        page={page}
        title="Apartaestudios en venta"
        accent="en Sincelejo"
        lead="Tu espacio propio en el barrio La Toscana, de 28,86 a 39,76 m². No incluyen parqueadero."
        note="Recreación 3D ilustrativa, hecha sobre los planos del proyecto."
        picture={<SceneImage scene="apartaestudios" />}
      >
        <a href="#planos" className={buttonClass("gold")}>
          Comparar los tres tipos
        </a>
        <VisitLink message={page.message} look="onDark" />
      </Cover>
      <UnitSheets
        title="Sin balcón, con uno o con dos"
        lead="Los tres tipos tienen una habitación, un baño, sala, cocina, clóset y zona de labores."
        ids={["estudio-1", "estudio-2", "estudio-3"]}
        layout="columns"
        ask="Preguntar por este tipo"
      />
      <FloorStack
        title="Solo en los pisos 6 y 7"
        text="En cada uno hay un apartaestudio de cada tipo y un apartamento familiar. La terraza BBQ y el jacuzzi quedan justo arriba."
        highlight={["estudio-1", "estudio-2", "estudio-3"]}
      />
      <Interiors only="studios" />
      <Questions items={studioQuestions} />
      <Related paths={["/apartamentos/", "/barrio-la-toscana/"]} />
    </>
  );
}
