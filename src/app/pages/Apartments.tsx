import type { Page } from "@/content/pages.ts";
import { familyQuestions } from "@/content/questions.ts";
import { VisitLink } from "@/features/contact/VisitLink.tsx";
import { Cover } from "@/features/cover/Cover.tsx";
import { SceneImage } from "@/features/cover/SceneImage.tsx";
import { Interiors } from "@/features/interiors/Interiors.tsx";
import { Questions } from "@/features/questions/Questions.tsx";
import { Related } from "@/features/related/Related.tsx";
import { FloorStack } from "@/features/units/FloorStack.tsx";
import { UnitSheets } from "@/features/units/UnitSheets.tsx";
import { buttonClass } from "@/shared/ui/button-class.ts";

export function Apartments({ page }: { page: Page }) {
  return (
    <>
      <Cover
        page={page}
        title="Apartamentos en venta"
        accent="en Sincelejo"
        lead={"Tres habitaciones, dos baños y dos balcones en el barrio La Toscana. Escoge entre 99,82 y 115\u00a0m²."}
        note="Recreación 3D ilustrativa, hecha sobre los planos del proyecto."
        picture={<SceneImage scene="apartamentos" />}
      >
        <a href="#planos" className={buttonClass("gold")}>
          Ver los planos
        </a>
        <VisitLink message={page.message} look="onDark" />
      </Cover>
      <UnitSheets
        title="Dos tamaños, tres habitaciones"
        lead="Los dos tienen sala comedor amplia, cocina integral, zona de labores y dos balcones."
        ids={["familiar-115", "familiar-99"]}
        layout="rows"
        ask="Preguntar por este apartamento"
      />
      <FloorStack
        title="Del piso 2 al último nivel"
        text="Del 2 al 5 hay uno de cada tamaño por piso. Más arriba, el de 99,82 m² comparte piso con los apartaestudios y, en el último nivel, con la terraza."
        highlight={["familiar-115", "familiar-99"]}
      />
      <Interiors only="family" />
      <Questions items={familyQuestions} />
      <Related paths={["/apartaestudios/", "/barrio-la-toscana/"]} />
    </>
  );
}
